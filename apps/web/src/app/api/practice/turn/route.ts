import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { getEvent } from "@/lib/events";
import { handle, HttpError, ok, readJson } from "@/lib/http";
import { turnsForRole, unitForRole } from "@/lib/readiness";
import { scoreTurn } from "@/lib/scoring";

const body = z.object({ studentId: z.uuid(), turnId: z.string(), text: z.string().max(2000) });

/** Nilai satu giliran: hanya kesesuaian kalimat dengan naskah (dihitung kode, bukan AI). */
export const POST = handle(async (req: Request) => {
  const { studentId, turnId, text } = await readJson(req, body);
  const student = await db.query.students.findFirst({ where: eq(schema.students.id, studentId) });
  if (!student) throw new HttpError("NOT_FOUND", "Siswa tidak ditemukan.");
  const cls = await db.query.classes.findFirst({ where: eq(schema.classes.id, student.classId) });
  const event = cls && getEvent(cls.eventSlug);
  const unit = event && unitForRole(event, student.roleId);
  const turn = unit && turnsForRole(unit, student.roleId).find((t) => t.id === turnId);
  if (!unit || !turn) throw new HttpError("VALIDATION_ERROR", "Giliran ini bukan bagian peran siswa.");
  const result = scoreTurn(text, turn.text);
  await db.insert(schema.practiceAttempts).values({
    studentId, unitId: unit.id, turnId, inputText: text, score: result.score, status: result.status, missingWords: result.missing,
  });
  return ok(result);
});
