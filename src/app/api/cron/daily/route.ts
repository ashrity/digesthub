import { timingSafeEqual } from "node:crypto";
import { runDailyDigest } from "@/lib/digest";

// Fetching and summarizing every topic can take a while.
export const maxDuration = 300;

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Runs once a day (see vercel.json). Builds the day's briefs and schedules
 * each subscriber's email for 7:00 AM Eastern.
 */
export async function GET(request: Request) {
  if (!process.env.CRON_SECRET) {
    return Response.json({ error: "CRON_SECRET is not configured." }, { status: 500 });
  }
  if (!authorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await runDailyDigest();
    console.log("[cron] daily digest", JSON.stringify(result));
    return Response.json(result, { status: result.failed > 0 ? 500 : 200 });
  } catch (error) {
    console.error("[cron] daily digest failed", error);
    return Response.json({ error: error instanceof Error ? error.message : "The daily job failed." }, { status: 500 });
  }
}
