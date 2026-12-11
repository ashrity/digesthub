import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ManagePanel from "@/components/ManagePanel";
import { prisma } from "@/lib/prisma";
import { normalizeTopicKeys } from "@/lib/topics";
import { firstDeliveryDateKey, longDate } from "@/lib/time";

export const metadata: Metadata = {
  title: "Your daily brief · OneDigest",
  // Settings links are private; keep them out of search engines.
  robots: { index: false, follow: false },
};

export default async function ManagePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const subscriber = await prisma.subscriber.findUnique({ where: { token } });
  if (!subscriber) notFound();

  return (
    <ManagePanel
      token={subscriber.token}
      email={subscriber.email}
      initialTopics={normalizeTopicKeys(subscriber.topics)}
      initialActive={subscriber.active}
      nextDelivery={longDate(firstDeliveryDateKey(new Date()))}
    />
  );
}
