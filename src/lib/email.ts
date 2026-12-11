import type { TopicBriefData } from "./summarize";

const DEFAULT_FROM = "OneDigest <onboarding@resend.dev>";

/** Public address of the site, without a trailing slash. */
export function appUrl(): string {
  const explicit = process.env.APP_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export function manageUrl(token: string): string {
  return `${appUrl()}/manage/${token}`;
}

/** The web version of a subscriber's brief for one date. */
export function briefUrl(token: string, dateKey: string): string {
  return `${appUrl()}/brief/${token}?d=${dateKey}`;
}

/** Stable id for a story, used to link from the email to the web version. */
export function storyAnchor(topicKey: string, index: number): string {
  const slug = topicKey.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${slug}-${index + 1}`;
}

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Deliver at this time instead of now. */
  scheduledAt?: Date;
  /** Link placed in the List-Unsubscribe header. */
  unsubscribeUrl?: string;
}

export interface SendResult {
  /** Provider message id, or null when no provider is configured. */
  id: string | null;
  delivered: boolean;
}

export class EmailError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
    this.name = "EmailError";
  }
}

/** Sends through Resend. Without an API key the email is only logged. */
export async function sendEmail(email: OutgoingEmail): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log(
      `[email] RESEND_API_KEY is not set, so nothing was sent. To: ${email.to} | Subject: ${email.subject}` +
        (email.scheduledAt ? ` | Scheduled for ${email.scheduledAt.toISOString()}` : "")
    );
    return { id: null, delivered: false };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || DEFAULT_FROM,
      to: [email.to],
      subject: email.subject,
      html: email.html,
      text: email.text,
      ...(email.scheduledAt ? { scheduled_at: email.scheduledAt.toISOString() } : {}),
      ...(email.unsubscribeUrl ? { headers: { "List-Unsubscribe": `<${email.unsubscribeUrl}>` } } : {}),
    }),
    signal: AbortSignal.timeout(20_000),
  });

  const body = (await res.json().catch(() => null)) as { id?: string; message?: string } | null;
  if (!res.ok) {
    throw new EmailError(body?.message || `Resend responded with HTTP ${res.status}`, res.status);
  }
  return { id: body?.id ?? null, delivered: true };
}

// ── Rendering ───────────────────────────────────────────────────────────

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Only http(s) links are ever placed in an email. */
function safeUrl(url: string): string {
  return /^https?:\/\//i.test(url) ? escapeHtml(url) : "#";
}

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const SERIF = "Georgia,'Times New Roman',serif";
const INK = "#16181d";
const MUTED = "#6b7080";
const ACCENT = "#e8501a";
const RULE = "#e7e3dc";
const PAPER = "#f6f3ee";

function shell(preheader: string, inner: string, footer: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>OneDigest</title>
</head>
<body style="margin:0;padding:0;background:${PAPER};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER};">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;border:1px solid ${RULE};border-radius:14px;">
${inner}
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;">
<tr><td style="padding:20px 12px 8px;font:13px/1.6 ${FONT};color:${MUTED};text-align:center;">${footer}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
  storyCount: number;
}

export function renderDigestEmail(opts: {
  briefs: TopicBriefData[];
  dateLabel: string;
  manageLink: string;
  /** Web version of this brief, where each story's longer write-up can be expanded. */
  briefLink?: string;
}): RenderedEmail {
  const { dateLabel, manageLink, briefLink } = opts;
  const withNews = opts.briefs.filter((b) => b.stories.length > 0);
  const quiet = opts.briefs.filter((b) => b.stories.length === 0);
  const storyCount = withNews.reduce((n, b) => n + b.stories.length, 0);

  const sections = withNews
    .map((brief) => {
      const stories = brief.stories
        .map((story, index) => {
          // Mail apps such as Gmail cannot show collapsible text, so the longer
          // write-up opens on the web version, already expanded.
          const more =
            story.detail && briefLink
              ? `<p style="margin:8px 0 0;font:600 14px/1.5 ${FONT};"><a href="${safeUrl(
                  `${briefLink}#${storyAnchor(brief.topicKey, index)}`
                )}" style="color:${INK};text-decoration:none;border-bottom:1px solid ${ACCENT};">&#9662; Read the in-depth version</a></p>`
              : "";
          const sources = story.sources
            .map(
              (s) =>
                `<a href="${safeUrl(s.url)}" style="color:${ACCENT};text-decoration:underline;">${escapeHtml(s.name)}</a>`
            )
            .join(", ");
          const summary = story.summary
            ? `<p style="margin:6px 0 0;font:15px/1.6 ${FONT};color:#33363f;">${escapeHtml(story.summary)}</p>`
            : "";
          return `<tr><td style="padding:16px 0 0;">
<p style="margin:0;font:600 17px/1.35 ${FONT};color:${INK};">${escapeHtml(story.title)}</p>
${summary}
${more}
<p style="margin:8px 0 0;font:13px/1.5 ${FONT};color:${MUTED};">${story.sources.length > 1 ? "Sources" : "Source"}: ${sources}</p>
</td></tr>`;
        })
        .join("\n");
      const overview = brief.overview
        ? `<tr><td style="padding:10px 0 0;"><p style="margin:0;font:italic 15px/1.6 ${SERIF};color:#4a4e5a;">${escapeHtml(brief.overview)}</p></td></tr>`
        : "";
      return `<tr><td style="padding:28px 32px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="border-top:2px solid ${INK};padding-top:12px;">
<p style="margin:0;font:700 12px/1.4 ${FONT};letter-spacing:0.08em;text-transform:uppercase;color:${ACCENT};">${escapeHtml(brief.label)}</p>
</td></tr>
${overview}
${stories}
</table>
</td></tr>`;
    })
    .join("\n");

  const quietNote =
    quiet.length > 0
      ? `<tr><td style="padding:24px 32px 0;"><p style="margin:0;font:14px/1.6 ${FONT};color:${MUTED};">Nothing new in the last 24 hours for: ${escapeHtml(
          quiet.map((b) => b.label).join(", ")
        )}.</p></td></tr>`
      : "";

  const empty =
    withNews.length === 0
      ? `<tr><td style="padding:24px 32px 0;"><p style="margin:0;font:16px/1.6 ${FONT};color:#33363f;">A quiet day: none of your topics had new stories in the last 24 hours.</p></td></tr>`
      : "";

  const inner = `<tr><td style="padding:32px 32px 0;">
<p style="margin:0;font:700 12px/1.4 ${FONT};letter-spacing:0.08em;text-transform:uppercase;color:${MUTED};">OneDigest</p>
<h1 style="margin:8px 0 0;font:400 32px/1.15 ${SERIF};color:${INK};">Your morning brief</h1>
<p style="margin:8px 0 0;font:15px/1.5 ${FONT};color:${MUTED};">${escapeHtml(dateLabel)} &middot; the last 24 hours in ${
    opts.briefs.length === 1 ? "your topic" : `your ${opts.briefs.length} topics`
  }</p>
</td></tr>
${empty}
${sections}
${quietNote}
<tr><td style="padding:32px;"></td></tr>`;

  const footer = `You get this every morning at 7:00 AM Eastern because you signed up at OneDigest.<br>
<a href="${safeUrl(manageLink)}" style="color:${MUTED};text-decoration:underline;">Change topics or unsubscribe</a>`;

  const preheader =
    withNews.length > 0
      ? withNews
          .flatMap((b) => b.stories.slice(0, 1).map((s) => s.title))
          .slice(0, 3)
          .join(" · ")
      : "A quiet day across your topics.";

  const textLines: string[] = [`YOUR MORNING BRIEF — ${dateLabel}`, ""];
  for (const brief of withNews) {
    textLines.push(brief.label.toUpperCase(), "");
    if (brief.overview) textLines.push(brief.overview, "");
    for (const [index, story] of brief.stories.entries()) {
      textLines.push(story.title);
      if (story.summary) textLines.push(story.summary);
      if (story.detail && briefLink) {
        textLines.push(`  In-depth version: ${briefLink}#${storyAnchor(brief.topicKey, index)}`);
      }
      for (const s of story.sources) textLines.push(`  ${s.name}: ${s.url}`);
      textLines.push("");
    }
  }
  if (quiet.length > 0) textLines.push(`Nothing new for: ${quiet.map((b) => b.label).join(", ")}.`, "");
  if (withNews.length === 0) textLines.push("A quiet day: none of your topics had new stories.", "");
  textLines.push(`Change topics or unsubscribe: ${manageLink}`);

  return {
    subject: `Your morning brief — ${dateLabel}`,
    html: shell(preheader, inner, footer),
    text: textLines.join("\n"),
    storyCount,
  };
}

export function renderWelcomeEmail(opts: {
  topicLabels: string[];
  firstDeliveryLabel: string;
  manageLink: string;
}): RenderedEmail {
  const topics = opts.topicLabels
    .map(
      (label) =>
        `<span style="display:inline-block;margin:0 6px 8px 0;padding:6px 12px;border:1px solid ${RULE};border-radius:999px;font:14px/1.3 ${FONT};color:${INK};">${escapeHtml(label)}</span>`
    )
    .join("");

  const inner = `<tr><td style="padding:32px;">
<p style="margin:0;font:700 12px/1.4 ${FONT};letter-spacing:0.08em;text-transform:uppercase;color:${MUTED};">OneDigest</p>
<h1 style="margin:8px 0 0;font:400 32px/1.15 ${SERIF};color:${INK};">You're in.</h1>
<p style="margin:14px 0 0;font:16px/1.6 ${FONT};color:#33363f;">Your first brief arrives <strong>${escapeHtml(
    opts.firstDeliveryLabel
  )} at 7:00 AM Eastern</strong>, and every morning after that. Each one covers what was published in the previous 24 hours, summarized and linked to its sources.</p>
<p style="margin:22px 0 10px;font:700 12px/1.4 ${FONT};letter-spacing:0.08em;text-transform:uppercase;color:${ACCENT};">Your topics</p>
<div>${topics}</div>
<p style="margin:18px 0 0;"><a href="${safeUrl(opts.manageLink)}" style="display:inline-block;padding:12px 20px;background:${INK};border-radius:10px;font:600 15px/1 ${FONT};color:#ffffff;text-decoration:none;">Change topics</a></p>
<p style="margin:16px 0 0;font:14px/1.6 ${FONT};color:${MUTED};">Keep this email: the button above is your private link for changing topics or unsubscribing.</p>
</td></tr>`;

  const footer = `You signed up for OneDigest with this address. Not you? <a href="${safeUrl(
    opts.manageLink
  )}" style="color:${MUTED};text-decoration:underline;">Unsubscribe here</a>.`;

  return {
    subject: "You're in: your morning brief starts " + opts.firstDeliveryLabel,
    html: shell(`Your first brief arrives ${opts.firstDeliveryLabel} at 7:00 AM Eastern.`, inner, footer),
    text: [
      "You're in.",
      "",
      `Your first brief arrives ${opts.firstDeliveryLabel} at 7:00 AM Eastern, and every morning after that.`,
      "",
      `Your topics: ${opts.topicLabels.join(", ")}`,
      "",
      `Change topics or unsubscribe: ${opts.manageLink}`,
    ].join("\n"),
    storyCount: 0,
  };
}

export function renderManageLinkEmail(opts: { manageLink: string }): RenderedEmail {
  const inner = `<tr><td style="padding:32px;">
<p style="margin:0;font:700 12px/1.4 ${FONT};letter-spacing:0.08em;text-transform:uppercase;color:${MUTED};">OneDigest</p>
<h1 style="margin:8px 0 0;font:400 30px/1.15 ${SERIF};color:${INK};">Your settings link</h1>
<p style="margin:14px 0 0;font:16px/1.6 ${FONT};color:#33363f;">This address is already signed up. Use the button below to change your topics, pause, or unsubscribe.</p>
<p style="margin:18px 0 0;"><a href="${safeUrl(opts.manageLink)}" style="display:inline-block;padding:12px 20px;background:${INK};border-radius:10px;font:600 15px/1 ${FONT};color:#ffffff;text-decoration:none;">Open my settings</a></p>
</td></tr>`;
  return {
    subject: "Your OneDigest settings link",
    html: shell("Change your topics, pause, or unsubscribe.", inner, "Sent because someone entered this address at OneDigest."),
    text: `This address is already signed up for OneDigest.\n\nChange topics, pause, or unsubscribe: ${opts.manageLink}`,
    storyCount: 0,
  };
}
