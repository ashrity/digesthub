import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import StoryDetail from "@/components/StoryDetail";
import { prisma } from "@/lib/prisma";
import { storyAnchor } from "@/lib/email";
import type { TopicBriefData } from "@/lib/summarize";
import { dateKeyFor, longDate } from "@/lib/time";

export const metadata: Metadata = {
  title: "Your morning brief · OneDigest",
  // Brief links are private; keep them out of search engines.
  robots: { index: false, follow: false },
};

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** Only http(s) links from a stored brief are ever rendered. */
function safeHref(url: string): string {
  return /^https?:\/\//i.test(url) ? url : "#";
}

export default async function BriefPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ d?: string | string[] }>;
}) {
  const { token } = await params;
  const { d } = await searchParams;

  const subscriber = await prisma.subscriber.findUnique({ where: { token } });
  if (!subscriber) notFound();

  const requested = typeof d === "string" && DATE_KEY.test(d) ? d : null;
  const dateKey = requested ?? dateKeyFor(new Date());

  const rows = await prisma.topicBrief.findMany({
    where: { dateKey, topicKey: { in: subscriber.topics } },
  });
  const byTopic = new Map(rows.map((row) => [row.topicKey, row.payload as unknown as TopicBriefData]));
  // Keep the subscriber's own topic order.
  const briefs = subscriber.topics
    .map((key) => byTopic.get(key))
    .filter((b): b is TopicBriefData => Boolean(b) && b!.stories.length > 0);

  return (
    <div className="mx-auto max-w-2xl px-5 pb-24 pt-6 sm:pt-10">
      <p className="text-sm text-muted">{longDate(dateKey)}</p>
      <h1 className="mt-2 font-serif text-4xl leading-tight text-ink sm:text-5xl">Your morning brief</h1>
      <p className="mt-3 text-muted">
        The last 24 hours in your topics. Open any story for a longer version, or follow the sources for the full
        article.
      </p>

      {briefs.length === 0 && (
        <div className="mt-10 rounded-2xl border border-line bg-card p-6">
          <p className="font-semibold text-ink">There is no brief saved for this date.</p>
          <p className="mt-2 text-muted">
            Briefs are built each morning for the topics you follow. If you just changed your topics, the new ones
            appear in your next brief.
          </p>
        </div>
      )}

      {briefs.map((brief) => (
        <section key={brief.topicKey} className="mt-10 border-t-2 border-ink pt-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-accent">{brief.label}</h2>
          {brief.overview && <p className="mt-3 font-serif text-xl italic leading-snug text-ink/80">{brief.overview}</p>}

          {brief.stories.map((story, index) => {
            const anchor = storyAnchor(brief.topicKey, index);
            return (
              <article key={anchor} id={anchor} className="scroll-mt-6 pt-7">
                <h3 className="text-lg font-semibold leading-snug text-ink">{story.title}</h3>
                {story.summary && <p className="mt-2 leading-relaxed text-ink/85">{story.summary}</p>}
                {story.detail && <StoryDetail anchor={anchor} detail={story.detail} />}
                <p className="mt-3 text-sm text-muted">
                  {story.sources.length > 1 ? "Sources" : "Source"}:{" "}
                  {story.sources.map((source, i) => (
                    <span key={source.url}>
                      {i > 0 && ", "}
                      <a
                        href={safeHref(source.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-accent underline underline-offset-2"
                      >
                        {source.name}
                      </a>
                    </span>
                  ))}
                </p>
              </article>
            );
          })}
        </section>
      ))}

      <p className="mt-14 border-t border-line pt-6 text-sm text-muted">
        <Link href={`/manage/${subscriber.token}`} className="underline underline-offset-4 hover:text-ink">
          Change topics or unsubscribe
        </Link>
      </p>
    </div>
  );
}
