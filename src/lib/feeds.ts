import { XMLParser } from "fast-xml-parser";
import type { Topic } from "./topics";

export interface NewsItem {
  title: string;
  url: string;
  /** Publisher name. */
  source: string;
  /** The excerpt the publisher put in its feed, as plain text. May be empty. */
  snippet: string;
  /** The full article text, when the feed carries it. */
  body?: string;
  publishedAt: Date;
}

const WINDOW_HOURS = 24;
/** Feeds are fetched a little before delivery, so allow some slack. */
const WINDOW_SLACK_HOURS = 2;
const FETCH_TIMEOUT_MS = 12_000;
const MAX_ITEMS = 36;
const MAX_PER_SOURCE = 8;
const SNIPPET_LENGTH = 480;
/** Feed content at least this long is treated as the article itself. */
const MIN_BODY_LENGTH = 1200;
const MAX_BODY_LENGTH = 7000;
const ARTICLE_TIMEOUT_MS = 8_000;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  trimValues: true,
  processEntities: true,
  htmlEntities: true,
});

type Xml = Record<string, unknown>;

function asArray<T>(value: T | T[] | undefined | null): T[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function text(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) return text(value[0]);
  if (typeof value === "object") return text((value as Xml)["#text"]);
  return "";
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  ndash: "–",
  mdash: "—",
  hellip: "…",
};

function decodeEntities(input: string): string {
  return input.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
    if (body[0] === "#") {
      const code = body[1].toLowerCase() === "x" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

/** Turns feed HTML into a single line of plain text. */
export function toPlainText(html: string): string {
  return decodeEntities(
    html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(input: string, max: number): string {
  if (input.length <= max) return input;
  const cut = input.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd() + "…";
}

function atomLink(entry: Xml): string {
  const links = asArray(entry.link as Xml | Xml[] | string);
  for (const link of links) {
    if (typeof link === "string") return link;
    const rel = text(link["@_rel"]);
    if (!rel || rel === "alternate") return text(link["@_href"]);
  }
  const first = links[0];
  return typeof first === "object" && first ? text(first["@_href"]) : "";
}

interface RawItem {
  title: string;
  url: string;
  snippet: string;
  /** The longest text the feed carries for the item. */
  fullText: string;
  publishedAt: Date | null;
  /** Publisher named by the item itself (Google News). */
  itemSource: string;
}

/** Parses RSS 2.0, RSS 1.0 (RDF) and Atom into a common shape. */
export function parseFeed(xml: string): RawItem[] {
  let doc: Xml;
  try {
    doc = parser.parse(xml) as Xml;
  } catch {
    return [];
  }

  const rss = doc.rss as Xml | undefined;
  const rdf = doc["rdf:RDF"] as Xml | undefined;
  const atom = doc.feed as Xml | undefined;

  const rssItems = asArray<Xml>(
    ((rss?.channel as Xml | undefined)?.item ?? rdf?.item) as Xml | Xml[] | undefined
  );
  const atomEntries = asArray<Xml>(atom?.entry as Xml | Xml[] | undefined);

  const out: RawItem[] = [];

  for (const item of rssItems) {
    const dateText = text(item.pubDate) || text(item["dc:date"]) || text(item.date);
    const date = dateText ? new Date(dateText) : null;
    const body = text(item.description) || text(item["content:encoded"]);
    out.push({
      title: toPlainText(text(item.title)),
      url: text(item.link) || text((item.guid as Xml)?.["#text"] ?? item.guid),
      snippet: toPlainText(body),
      fullText: toPlainText(text(item["content:encoded"])),
      publishedAt: date && !Number.isNaN(date.getTime()) ? date : null,
      itemSource: toPlainText(text(item.source)),
    });
  }

  for (const entry of atomEntries) {
    const dateText = text(entry.published) || text(entry.updated);
    const date = dateText ? new Date(dateText) : null;
    out.push({
      title: toPlainText(text(entry.title)),
      url: atomLink(entry),
      snippet: toPlainText(text(entry.summary) || text(entry.content)),
      fullText: toPlainText(text(entry.content)),
      publishedAt: date && !Number.isNaN(date.getTime()) ? date : null,
      itemSource: "",
    });
  }

  return out.filter((item) => item.title && /^https?:\/\//i.test(item.url));
}

async function fetchXml(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; OneDigestBot/1.0; daily news brief)",
        accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, */*",
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      redirect: "follow",
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

/** Pulls the readable paragraphs out of an article page. */
export function extractArticleText(html: string): string {
  const cleaned = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|nav|header|footer|aside|form|figure|svg|iframe)\b[\s\S]*?<\/\1>/gi, " ");
  const article = cleaned.match(/<article\b[\s\S]*<\/article>/i)?.[0] ?? cleaned;
  const paragraphs: string[] = [];
  for (const match of article.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
    const paragraph = toPlainText(match[1]);
    // Short paragraphs are mostly bylines, captions and buttons.
    if (paragraph.length >= 60) paragraphs.push(paragraph);
  }
  return truncate(paragraphs.join("\n\n"), MAX_BODY_LENGTH);
}

/**
 * Returns the text of an article, or an empty string when it cannot be read
 * (paywalls, blocked requests, or Google News links, which only redirect).
 */
export async function fetchArticleText(item: NewsItem): Promise<string> {
  if (item.body) return item.body;
  let host: string;
  try {
    host = new URL(item.url).hostname;
  } catch {
    return "";
  }
  if (host.endsWith("news.google.com")) return "";
  try {
    const res = await fetch(item.url, {
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; OneDigestBot/1.0; daily news brief)",
        accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(ARTICLE_TIMEOUT_MS),
      redirect: "follow",
      cache: "no-store",
    });
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) return "";
    const articleText = extractArticleText(await res.text());
    return articleText.length >= 400 ? articleText : "";
  } catch {
    return "";
  }
}

export function googleNewsUrl(query: string): string {
  const q = encodeURIComponent(`${query} when:1d`);
  return `https://news.google.com/rss/search?q=${q}&hl=en-US&gl=US&ceid=US:en`;
}

function dedupeKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 70);
}

/**
 * Collects what was published about a topic in the last 24 hours: the topic's
 * own publisher feeds first, then a Google News search to widen coverage.
 */
export async function gatherTopicItems(topic: Topic, now: Date): Promise<NewsItem[]> {
  const cutoff = now.getTime() - (WINDOW_HOURS + WINDOW_SLACK_HOURS) * 3600 * 1000;
  const fresh = (item: RawItem) =>
    item.publishedAt !== null &&
    item.publishedAt.getTime() >= cutoff &&
    item.publishedAt.getTime() <= now.getTime() + 3600 * 1000;

  const [feedResults, searchXml] = await Promise.all([
    Promise.all(
      topic.feeds.map(async (feed) => {
        const xml = await fetchXml(feed.url);
        if (!xml) return [];
        return parseFeed(xml)
          .filter(fresh)
          .map<NewsItem>((item) => ({
            title: item.title,
            url: item.url,
            source: feed.name,
            snippet: truncate(item.snippet, SNIPPET_LENGTH),
            body: item.fullText.length >= MIN_BODY_LENGTH ? truncate(item.fullText, MAX_BODY_LENGTH) : undefined,
            publishedAt: item.publishedAt!,
          }));
      })
    ),
    fetchXml(googleNewsUrl(topic.query)),
  ]);

  const searchItems: NewsItem[] = searchXml
    ? parseFeed(searchXml)
        .filter(fresh)
        .map((item) => {
          const source = item.itemSource || "Google News";
          // Google News titles end in " - Publisher".
          const suffix = ` - ${source}`;
          const title = item.title.endsWith(suffix) ? item.title.slice(0, -suffix.length) : item.title;
          // Its descriptions only repeat the headline, so there is no excerpt.
          return { title, url: item.url, source, snippet: "", publishedAt: item.publishedAt! };
        })
    : [];

  const byNewest = (a: NewsItem, b: NewsItem) => b.publishedAt.getTime() - a.publishedAt.getTime();
  const ordered = [...feedResults.flat().sort(byNewest), ...searchItems.sort(byNewest)];

  const seen = new Set<string>();
  const perSource = new Map<string, number>();
  const out: NewsItem[] = [];
  for (const item of ordered) {
    const key = dedupeKey(item.title);
    if (!key || seen.has(key)) continue;
    const count = perSource.get(item.source) ?? 0;
    if (count >= MAX_PER_SOURCE) continue;
    seen.add(key);
    perSource.set(item.source, count + 1);
    out.push(item);
    if (out.length >= MAX_ITEMS) break;
  }
  return out;
}
