import { z } from "zod";
import { matchEvent } from "@/lib/ai/event-match";
import { requireUser } from "@/lib/auth";
import { getEvent } from "@/lib/events";
import { handle, ok, readJson } from "@/lib/http";
import { LEVEL_GROUP_LABEL } from "@/lib/labels";
import { rateLimit } from "@/lib/rate-limit";

const body = z.object({ query: z.string().trim().min(3).max(200) });

/** Guru menulis acara yang ingin dibuat; jawabannya hanya acara dari katalog (tanpa naskah). */
export const POST = handle(async (req: Request) => {
  const user = await requireUser("guru");
  rateLimit(`match:${user.id}`, 30, 10 * 60_000);
  const { query } = await readJson(req, body);
  const r = await matchEvent(query);
  const found = r.slugs.flatMap((s) => getEvent(s) ?? []);
  return ok({
    kind: r.kind,
    message: r.message,
    origin: r.origin,
    events: found.map((e) => ({
      slug: e.slug,
      name: e.name,
      tagline: e.tagline,
      region: e.region,
      simulation: e.simulation,
      levels: e.levels.map((l) => LEVEL_GROUP_LABEL[l]).join(", "),
    })),
  });
});
