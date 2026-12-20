import { z } from "zod";
import { db, schema } from "@/db";
import { newClassCode } from "@/lib/class-code";
import { requireUser } from "@/lib/auth";
import { getEvent } from "@/lib/events";
import { handle, HttpError, ok, readJson } from "@/lib/http";

const body = z.object({
  eventSlug: z.string(),
  level: z.enum(["sd-fase-c", "smp-7", "smp-8", "smp-9"]),
  name: z.string().trim().min(3).max(120),
  uniqueness: z.string().trim().max(300).optional(),
  performDate: z.iso.date().nullable().optional(),
});

/** Buat acara/kelas (PRD §2.3). Kode kelas dibuat ulang bila bentrok. */
export const POST = handle(async (req: Request) => {
  const user = await requireUser("guru");
  const input = await readJson(req, body);
  const event = getEvent(input.eventSlug);
  if (!event) throw new HttpError("VALIDATION_ERROR", "Acara tidak dikenal.");
  const levelGroup = input.level === "sd-fase-c" ? "sd-fase-c" : "smp";
  if (!event.levels.includes(levelGroup)) throw new HttpError("VALIDATION_ERROR", `${event.name} tidak disarankan untuk jenjang ini.`);
  for (let i = 0; i < 5; i++) {
    const [row] = await db
      .insert(schema.classes)
      .values({ teacherId: user.id, eventSlug: event.slug, name: input.name, uniqueness: input.uniqueness || null, level: input.level, performDate: input.performDate ?? null, code: newClassCode() })
      .onConflictDoNothing({ target: schema.classes.code })
      .returning({ id: schema.classes.id, code: schema.classes.code });
    if (row) return ok(row, 201);
  }
  throw new HttpError("CONFLICT", "Gagal membuat kode kelas unik. Coba lagi.");
});
