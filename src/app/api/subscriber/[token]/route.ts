import { prisma } from "@/lib/prisma";
import { normalizeTopicKeys } from "@/lib/topics";

type Context = RouteContext<"/api/subscriber/[token]">;

export async function PATCH(request: Request, ctx: Context) {
  const { token } = await ctx.params;
  const subscriber = await prisma.subscriber.findUnique({ where: { token } });
  if (!subscriber) return Response.json({ error: "This link is no longer valid." }, { status: 404 });

  const body = (await request.json().catch(() => null)) as { topics?: unknown; active?: unknown } | null;
  const data: { topics?: string[]; active?: boolean } = {};

  if (body?.topics !== undefined) {
    const topics = normalizeTopicKeys(body.topics);
    if (topics.length === 0) {
      return Response.json({ error: "Keep at least one topic, or pause your brief instead." }, { status: 400 });
    }
    data.topics = topics;
  }
  if (typeof body?.active === "boolean") data.active = body.active;

  const updated = await prisma.subscriber.update({ where: { id: subscriber.id }, data });
  return Response.json({ topics: updated.topics, active: updated.active });
}

export async function DELETE(_request: Request, ctx: Context) {
  const { token } = await ctx.params;
  const subscriber = await prisma.subscriber.findUnique({ where: { token } });
  if (!subscriber) return Response.json({ error: "This link is no longer valid." }, { status: 404 });
  await prisma.subscriber.delete({ where: { id: subscriber.id } });
  return Response.json({ deleted: true });
}
