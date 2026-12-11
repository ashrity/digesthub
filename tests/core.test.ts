import { test } from "node:test";
import assert from "node:assert/strict";
import { dateKeyFor, deliveryTimeFor, firstDeliveryDateKey, longDate } from "../src/lib/time";
import { extractArticleText, parseFeed, toPlainText } from "../src/lib/feeds";
import { customTopicKey, normalizeTopicKeys, relatedTopics, resolveTopic, TOPICS, MAX_TOPICS } from "../src/lib/topics";
import { renderDigestEmail, storyAnchor } from "../src/lib/email";
import { briefFromFeeds } from "../src/lib/summarize";
import { normalizeEmail } from "../src/lib/subscribers";

test("7:00 AM Eastern is 12:00 UTC in winter and 11:00 UTC in summer", () => {
  assert.equal(deliveryTimeFor("2026-12-11").toISOString(), "2026-12-11T12:00:00.000Z");
  assert.equal(deliveryTimeFor("2026-07-04").toISOString(), "2026-07-04T11:00:00.000Z");
});

test("7:00 AM is correct on the days the clocks change", () => {
  assert.equal(deliveryTimeFor("2026-03-08").toISOString(), "2026-03-08T11:00:00.000Z");
  assert.equal(deliveryTimeFor("2026-11-01").toISOString(), "2026-11-01T12:00:00.000Z");
});

test("the date key follows the Eastern calendar, not UTC", () => {
  assert.equal(dateKeyFor(new Date("2026-12-11T03:00:00Z")), "2026-12-10");
  assert.equal(dateKeyFor(new Date("2026-12-11T10:30:00Z")), "2026-12-11");
  assert.equal(longDate("2026-12-11"), "Friday, December 11, 2026");
});

test("a sign-up after the morning run gets its first brief the next day", () => {
  assert.equal(firstDeliveryDateKey(new Date("2026-12-11T15:00:00Z")), "2026-12-12");
  assert.equal(firstDeliveryDateKey(new Date("2026-12-12T02:00:00Z")), "2026-12-12");
  assert.equal(firstDeliveryDateKey(new Date("2026-12-11T08:00:00Z")), "2026-12-11");
  assert.equal(firstDeliveryDateKey(new Date("2026-12-31T20:00:00Z")), "2027-01-01");
});

test("parses RSS, including Google News source names", () => {
  const items = parseFeed(`<?xml version="1.0"?><rss><channel>
    <item><title>New coupe &amp; wagon revealed - Example Motors</title><link>https://example.com/a</link>
      <pubDate>Fri, 11 Dec 2026 06:00:00 GMT</pubDate>
      <description>&lt;p&gt;A &lt;b&gt;bold&lt;/b&gt; claim.&lt;/p&gt;</description>
      <source url="https://example.com">Example Motors</source></item>
    <item><title>No link</title></item>
  </channel></rss>`);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "New coupe & wagon revealed - Example Motors");
  assert.equal(items[0].itemSource, "Example Motors");
  assert.equal(items[0].snippet, "A bold claim.");
  assert.equal(items[0].publishedAt?.toISOString(), "2026-12-11T06:00:00.000Z");
});

test("parses Atom and ignores unsafe links", () => {
  const items = parseFeed(`<feed xmlns="http://www.w3.org/2005/Atom">
    <entry><title>Hello</title><link rel="alternate" href="https://example.com/b"/><updated>2026-12-11T05:00:00Z</updated><summary>Hi</summary></entry>
    <entry><title>Bad</title><link href="javascript:alert(1)"/><updated>2026-12-11T05:00:00Z</updated></entry>
  </feed>`);
  assert.deepEqual(items.map((i) => i.url), ["https://example.com/b"]);
  assert.deepEqual(parseFeed("not xml at all <<<"), []);
});

test("feed HTML becomes plain text", () => {
  assert.equal(toPlainText("<p>It&#8217;s <a href='x'>here</a>&nbsp;now</p><script>x()</script>"), "It’s here now");
});

test("every related topic and feed is well formed", () => {
  const ids = new Set(TOPICS.map((t) => t.id));
  assert.equal(ids.size, TOPICS.length, "topic ids are unique");
  for (const topic of TOPICS) {
    for (const rel of topic.related) assert.ok(ids.has(rel), `${topic.id} -> ${rel}`);
    for (const feed of topic.feeds) assert.match(feed.url, /^https:\/\//);
  }
  assert.ok(relatedTopics("finance", []).some((t) => t.id === "crypto"));
  assert.ok(!relatedTopics("finance", ["crypto"]).some((t) => t.id === "crypto"));
});

test("topic keys are validated, de-duplicated and capped", () => {
  assert.deepEqual(normalizeTopicKeys(["automotive", "automotive", "nope", 5, "custom:  Porsche 911 "]), [
    "automotive",
    "custom:Porsche 911",
  ]);
  assert.equal(normalizeTopicKeys(TOPICS.map((t) => t.id)).length, MAX_TOPICS);
  assert.equal(customTopicKey("<script>"), "custom:script");
  assert.equal(customTopicKey("!"), null);
  assert.equal(resolveTopic("custom:Nvidia")?.query, '"Nvidia"');
});

test("the email escapes content and links every source", () => {
  const email = renderDigestEmail({
    briefs: [
      {
        topicKey: "automotive",
        label: "Cars & Automotive",
        overview: "",
        stories: [
          {
            title: "A <b>title</b>",
            summary: "Summary & more",
            sources: [
              { name: "Outlet", url: "https://example.com/x?a=1&b=2" },
              { name: "Evil", url: "javascript:alert(1)" },
            ],
          },
        ],
        writtenBy: "claude",
        itemCount: 3,
      },
      { topicKey: "f1", label: "Formula 1", overview: "", stories: [], writtenBy: "feeds", itemCount: 0 },
    ],
    dateLabel: "Friday, December 11, 2026",
    manageLink: "https://example.com/manage/abc",
  });
  assert.equal(email.storyCount, 1);
  assert.ok(email.html.includes("A &lt;b&gt;title&lt;/b&gt;"));
  assert.ok(email.html.includes('href="https://example.com/x?a=1&amp;b=2"'));
  assert.ok(!email.html.includes("javascript:"));
  assert.ok(email.html.includes("Nothing new in the last 24 hours for: Formula 1"));
  assert.ok(email.text.includes("Outlet: https://example.com/x?a=1&b=2"));
  assert.ok(email.html.includes("https://example.com/manage/abc"));
});

test("without Claude, the brief uses publisher excerpts and keeps sources", () => {
  const topic = resolveTopic("automotive")!;
  const brief = briefFromFeeds(topic, [
    { title: "Headline only", url: "https://example.com/1", source: "A", snippet: "", publishedAt: new Date() },
    { title: "With excerpt", url: "https://example.com/2", source: "B", snippet: "Details.", publishedAt: new Date() },
  ]);
  assert.equal(brief.stories[0].title, "With excerpt");
  assert.deepEqual(brief.stories[0].sources, [{ name: "B", url: "https://example.com/2" }]);
});

test("emails are normalized and validated", () => {
  assert.equal(normalizeEmail("  Me@Example.COM "), "me@example.com");
  assert.equal(normalizeEmail("nope"), null);
  assert.equal(normalizeEmail(42), null);
});

test("article text keeps real paragraphs and drops page chrome", () => {
  const long = "This paragraph is long enough to count as part of the article body text. ".repeat(4).trim();
  const html = `<html><body><nav><p>${long} NAVIGATION</p></nav><article><p>Share</p><p>${long}</p><script>var p = "<p>${long} SCRIPT</p>";</script><p>${long} Second.</p></article><footer><p>${long} FOOTER</p></footer></body></html>`;
  const text = extractArticleText(html);
  assert.ok(text.includes("Second."));
  assert.ok(!/NAVIGATION|SCRIPT|FOOTER|Share/.test(text));
  assert.equal(text.split("\n\n").length, 2);
});

test("stories with an in-depth version link to it on the web brief", () => {
  const story = { title: "T", summary: "S", sources: [{ name: "Outlet", url: "https://example.com/a" }] };
  const brief = {
    topicKey: "custom:Porsche 911",
    label: "Porsche 911",
    overview: "",
    stories: [story, { ...story, detail: "More.\n\nEven more." }],
    writtenBy: "claude" as const,
    itemCount: 2,
  };
  assert.equal(storyAnchor(brief.topicKey, 1), "custom-porsche-911-2");
  const email = renderDigestEmail({
    briefs: [brief],
    dateLabel: "Friday, December 11, 2026",
    manageLink: "https://example.com/manage/abc",
    briefLink: "https://example.com/brief/abc?d=2026-12-11",
  });
  assert.equal(email.html.split("Read the in-depth version").length - 1, 1);
  assert.ok(email.html.includes("https://example.com/brief/abc?d=2026-12-11#custom-porsche-911-2"));
  assert.ok(email.text.includes("In-depth version: https://example.com/brief/abc?d=2026-12-11#custom-porsche-911-2"));
  const without = renderDigestEmail({ briefs: [brief], dateLabel: "x", manageLink: "https://example.com/m" });
  assert.ok(!without.html.includes("Read the in-depth version"));
});
