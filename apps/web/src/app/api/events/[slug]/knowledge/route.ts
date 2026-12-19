import { eventKnowledge } from "@/lib/ai/knowledge";
import { getEvent } from "@/lib/events";
import { handle, HttpError, ok } from "@/lib/http";

export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/events/[slug]/knowledge">) => {
  const { slug } = await ctx.params;
  const event = getEvent(slug);
  if (!event) throw new HttpError("NOT_FOUND", "Acara tidak ditemukan.");
  return ok(await eventKnowledge(event));
});
