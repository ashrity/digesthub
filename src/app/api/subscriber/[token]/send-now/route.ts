import { prisma } from "@/lib/prisma";
import { MANUAL_SEND_COOLDOWN_MS, sendBriefNow } from "@/lib/digest";
import { emailConfigured } from "@/lib/email";

// Fetching and summarizing several topics can take a while.
export const maxDuration = 300;

export async function POST(_request: Request, ctx: RouteContext<"/api/subscriber/[token]/send-now">) {
  const { token } = await ctx.params;
  const subscriber = await prisma.subscriber.findUnique({ where: { token } });
  if (!subscriber) return Response.json({ error: "This link is no longer valid." }, { status: 404 });

  if (!emailConfigured()) {
    return Response.json({ error: "Email sending is not set up on the server yet." }, { status: 503 });
  }

  const last = subscriber.lastManualSendAt?.getTime() ?? 0;
  const wait = last + MANUAL_SEND_COOLDOWN_MS - Date.now();
  if (wait > 0) {
    const minutes = Math.ceil(wait / 60_000);
    return Response.json(
      { error: `A brief was just sent. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` },
      { status: 429 }
    );
  }

  try {
    const result = await sendBriefNow(subscriber.id);
    return Response.json(result);
  } catch (error) {
    console.error("[send-now] failed", error);
    const message = error instanceof Error ? error.message : "Sending failed.";
    return Response.json({ error: `The brief could not be sent: ${message}` }, { status: 502 });
  }
}
