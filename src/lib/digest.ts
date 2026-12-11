import { prisma } from "./prisma";
import { gatherTopicItems } from "./feeds";
import { BRIEF_VERSION, writeTopicBrief, type TopicBriefData } from "./summarize";
import { briefUrl, manageUrl, renderDigestEmail, sendEmail } from "./email";
import { resolveTopic } from "./topics";
import { dateKeyFor, deliveryTimeFor, longDate } from "./time";

const TOPIC_CONCURRENCY = 4;
/** A send this close to (or past) 7:00 goes out immediately instead of being scheduled. */
const SCHEDULE_MARGIN_MS = 90_000;
export const MANUAL_SEND_COOLDOWN_MS = 5 * 60_000;

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await fn(items[index]);
      }
    })
  );
  return results;
}

function emptyBrief(topicKey: string, label: string): TopicBriefData {
  return { version: BRIEF_VERSION, topicKey, label, overview: "", stories: [], writtenBy: "feeds", itemCount: 0 };
}

/**
 * Returns the day's brief for a topic, building and storing it on first use so
 * every subscriber to that topic shares one summary.
 */
export async function getTopicBrief(topicKey: string, dateKey: string, now: Date): Promise<TopicBriefData | null> {
  const topic = resolveTopic(topicKey);
  if (!topic) return null;

  const cached = await prisma.topicBrief.findUnique({
    where: { topicKey_dateKey: { topicKey: topic.id, dateKey } },
  });
  if (cached) {
    const stored = cached.payload as unknown as TopicBriefData;
    // Briefs stored by an older version of the app are rebuilt.
    if (stored.version === BRIEF_VERSION) return stored;
  }

  let brief: TopicBriefData;
  try {
    const items = await gatherTopicItems(topic, now);
    brief = await writeTopicBrief(topic, items);
  } catch (error) {
    console.error(`[digest] building the brief for "${topic.id}" failed`, error);
    return emptyBrief(topic.id, topic.label);
  }

  // An empty result may just be a feed outage, so only real briefs are kept.
  if (brief.itemCount > 0) {
    const payload = JSON.parse(JSON.stringify(brief));
    try {
      await prisma.topicBrief.upsert({
        where: { topicKey_dateKey: { topicKey: topic.id, dateKey } },
        create: { topicKey: topic.id, dateKey, payload },
        update: { payload },
      });
    } catch (error) {
      // Storing the brief only saves work on a re-run; the email can still go out.
      console.error(`[digest] storing the brief for "${topic.id}" failed`, error);
    }
  }
  return brief;
}

async function briefsFor(topicKeys: string[], dateKey: string, now: Date): Promise<Map<string, TopicBriefData>> {
  const unique = [...new Set(topicKeys)];
  const briefs = await mapLimit(unique, TOPIC_CONCURRENCY, (key) => getTopicBrief(key, dateKey, now));
  const map = new Map<string, TopicBriefData>();
  unique.forEach((key, i) => {
    const brief = briefs[i];
    if (brief) map.set(key, brief);
  });
  return map;
}

export interface DailyRunResult {
  dateKey: string;
  deliverAt: string;
  subscribers: number;
  topics: number;
  sent: number;
  skipped: number;
  failed: number;
}

/**
 * Builds today's briefs and queues one email per active subscriber for
 * 7:00 AM Eastern. Safe to run more than once a day: each subscriber is only
 * ever sent one brief per date.
 */
export async function runDailyDigest(now = new Date()): Promise<DailyRunResult> {
  const dateKey = dateKeyFor(now);
  const deliverAt = deliveryTimeFor(dateKey);
  const scheduledAt = deliverAt.getTime() - now.getTime() > SCHEDULE_MARGIN_MS ? deliverAt : undefined;

  const subscribers = await prisma.subscriber.findMany({ where: { active: true } });
  const withTopics = subscribers.filter((s) => s.topics.length > 0);
  const briefs = await briefsFor(
    withTopics.flatMap((s) => s.topics),
    dateKey,
    now
  );

  const result: DailyRunResult = {
    dateKey,
    deliverAt: deliverAt.toISOString(),
    subscribers: withTopics.length,
    topics: briefs.size,
    sent: 0,
    skipped: 0,
    failed: 0,
  };

  for (const subscriber of withTopics) {
    // Claim the day first; the unique index makes a second run a no-op.
    let logId: string;
    try {
      const log = await prisma.digestLog.create({
        data: { subscriberId: subscriber.id, dateKey, scheduledFor: scheduledAt ?? now },
      });
      logId = log.id;
    } catch {
      result.skipped++;
      continue;
    }

    try {
      const mine = subscriber.topics
        .map((key) => briefs.get(key))
        .filter((b): b is TopicBriefData => Boolean(b));
      const link = manageUrl(subscriber.token);
      const email = renderDigestEmail({
        briefs: mine,
        dateLabel: longDate(dateKey),
        manageLink: link,
        briefLink: briefUrl(subscriber.token, dateKey),
      });
      const sent = await sendEmail({
        to: subscriber.email,
        subject: email.subject,
        html: email.html,
        text: email.text,
        scheduledAt,
        unsubscribeUrl: link,
      });
      await prisma.digestLog.update({
        where: { id: logId },
        data: { storyCount: email.storyCount, providerId: sent.id },
      });
      result.sent++;
    } catch (error) {
      console.error(`[digest] sending to subscriber ${subscriber.id} failed`, error);
      // Release the claim so a later run can try again.
      await prisma.digestLog.delete({ where: { id: logId } }).catch(() => {});
      result.failed++;
    }
  }

  return result;
}

/** Sends a subscriber the current brief right away, outside the daily schedule. */
export async function sendBriefNow(subscriberId: string, now = new Date()) {
  const subscriber = await prisma.subscriber.findUnique({ where: { id: subscriberId } });
  if (!subscriber) throw new Error("Subscriber not found");

  const dateKey = dateKeyFor(now);
  const briefs = await briefsFor(subscriber.topics, dateKey, now);
  const mine = subscriber.topics.map((key) => briefs.get(key)).filter((b): b is TopicBriefData => Boolean(b));
  const link = manageUrl(subscriber.token);
  const email = renderDigestEmail({
        briefs: mine,
        dateLabel: longDate(dateKey),
        manageLink: link,
        briefLink: briefUrl(subscriber.token, dateKey),
      });
  const sent = await sendEmail({
    to: subscriber.email,
    subject: email.subject,
    html: email.html,
    text: email.text,
    unsubscribeUrl: link,
  });
  await prisma.subscriber.update({ where: { id: subscriber.id }, data: { lastManualSendAt: now } });
  return { delivered: sent.delivered, storyCount: email.storyCount };
}
