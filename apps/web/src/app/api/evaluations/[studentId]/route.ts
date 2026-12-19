import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { handle, HttpError, ok, readJson } from "@/lib/http";

const body = z.object({
  grade: z.number().int().min(0).max(100).nullable(),
  note: z.string().trim().max(1000).nullable(),
  approve: z.boolean(),
});

/** Guru menetapkan nilai (PRD §2.9). Nilai guru terpisah dari usulan kode. */
export const PATCH = handle(async (req: Request, ctx: RouteContext<"/api/evaluations/[studentId]">) => {
  const { studentId } = await ctx.params;
  const { grade, note, approve } = await readJson(req, body);
  if (approve && grade === null) throw new HttpError("VALIDATION_ERROR", "Isi nilai sebelum menyetujui.");
  const student = await db.query.students.findFirst({ where: eq(schema.students.id, studentId) });
  if (!student) throw new HttpError("NOT_FOUND", "Siswa tidak ditemukan.");
  const values = { teacherGrade: grade, teacherNote: note || null, approvedAt: approve ? new Date() : null };
  const [row] = await db
    .insert(schema.evaluations)
    .values({ studentId, ...values })
    .onConflictDoUpdate({ target: schema.evaluations.studentId, set: { ...values, updatedAt: sql`now()` } })
    .returning();
  return ok(row);
});
