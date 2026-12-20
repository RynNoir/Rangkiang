import { z } from "zod";
import { suggestEventName } from "@/lib/ai/event-name";
import { requireUser } from "@/lib/auth";
import { getEvent } from "@/lib/events";
import { handle, HttpError, ok, readJson } from "@/lib/http";
import { CLASS_LEVELS, classLevelLabel } from "@/lib/labels";
import { rateLimit } from "@/lib/rate-limit";

const body = z.object({
  eventSlug: z.string(),
  level: z.enum(CLASS_LEVELS.map((l) => l.id) as [string, ...string[]]),
  uniqueness: z.string().trim().max(300),
});

/** Usulan nama kegiatan dari keunikan yang ditulis guru. Nama tetap bisa diubah guru. */
export const POST = handle(async (req: Request) => {
  const user = await requireUser("guru");
  rateLimit(`name:${user.id}`, 20, 10 * 60_000);
  const input = await readJson(req, body);
  const event = getEvent(input.eventSlug);
  if (!event) throw new HttpError("VALIDATION_ERROR", "Acara tidak dikenal.");
  return ok(await suggestEventName({ event, levelLabel: classLevelLabel(input.level), uniqueness: input.uniqueness }));
});
