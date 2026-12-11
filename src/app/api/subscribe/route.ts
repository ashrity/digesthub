import { prisma } from "@/lib/prisma";
import { emailAllowed, newToken, normalizeEmail, subscriberCap } from "@/lib/subscribers";
import { normalizeTopicKeys, resolveTopic } from "@/lib/topics";
import { manageUrl, renderManageLinkEmail, renderWelcomeEmail, sendEmail } from "@/lib/email";
import { firstDeliveryDateKey, longDate } from "@/lib/time";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { email?: unknown; topics?: unknown } | null;

  const email = normalizeEmail(body?.email);
  if (!email) {
    return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  const topics = normalizeTopicKeys(body?.topics);
  if (topics.length === 0) {
    return Response.json({ error: "Pick at least one topic." }, { status: 400 });
  }
  if (!emailAllowed(email)) {
    return Response.json({ error: "Sign-ups are limited to invited addresses right now." }, { status: 403 });
  }

  const existing = await prisma.subscriber.findUnique({ where: { email } });
  if (existing) {
    // Never change someone's settings from the public form: email them their link.
    const link = manageUrl(existing.token);
    const message = renderManageLinkEmail({ manageLink: link });
    let emailSent = false;
    try {
      emailSent = (await sendEmail({ to: email, ...message })).delivered;
    } catch (error) {
      console.error("[subscribe] sending the settings link failed", error);
    }
    return Response.json({ status: "existing", emailSent });
  }

  if ((await prisma.subscriber.count()) >= subscriberCap()) {
    return Response.json({ error: "Sign-ups are closed right now." }, { status: 403 });
  }

  const subscriber = await prisma.subscriber.create({
    data: { email, token: newToken(), topics },
  });

  const firstDelivery = longDate(firstDeliveryDateKey(new Date()));
  const link = manageUrl(subscriber.token);
  const welcome = renderWelcomeEmail({
    topicLabels: topics.map((key) => resolveTopic(key)?.label ?? key),
    firstDeliveryLabel: firstDelivery,
    manageLink: link,
  });

  let emailSent = false;
  let emailError: string | null = null;
  try {
    emailSent = (await sendEmail({ to: email, ...welcome, unsubscribeUrl: link })).delivered;
  } catch (error) {
    console.error("[subscribe] sending the welcome email failed", error);
    emailError = error instanceof Error ? error.message : "The welcome email could not be sent.";
  }

  return Response.json({
    status: "created",
    firstDelivery,
    managePath: `/manage/${subscriber.token}`,
    emailSent,
    emailError,
  });
}
