import { z } from "zod";
import { suggestEventNames } from "@/lib/ai/event-name";
import { requireUser } from "@/lib/auth";
import { getEvent } from "@/lib/events";
import { handle, HttpError, ok, readJson } from "@/lib/http";
import { CLASS_LEVELS, classLevelLabel } from "@/lib/labels";
import { rateLimit } from "@/lib/rate-limit";

const body = z.object({
  eventSlug: z.string(),
  level: z.enum(CLASS_LEVELS.map((l) => l.id) as [string, ...string[]]),
  uniqueness: z.string().trim().min(3).max(300),
});

/** Dua usulan nama kegiatan dari keunikan yang ditulis guru, beserta referensi nama dari internet. Guru boleh menolak keduanya. */
export const POST = handle(async (req: Request) => {
  const user = await requireUser("guru");
  rateLimit(`name:${user.id}`, 20, 10 * 60_000);
  const input = await readJson(req, body);
  const event = getEvent(input.eventSlug);
  if (!event) throw new HttpError("VALIDATION_ERROR", "Acara tidak dikenal.");
  const r = await suggestEventNames({ event, levelLabel: classLevelLabel(input.level), uniqueness: input.uniqueness });
  return ok({ names: r.names, origin: r.origin, references: r.references.map(({ name, publisher, url }) => ({ name, publisher, url })) });
});
