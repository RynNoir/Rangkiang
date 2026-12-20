import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { handle, HttpError, ok, readJson } from "@/lib/http";

const body = z.object({
  grade: z.number().int().min(0).max(100).nullable(),
  note: z.string().trim().max(1000).nullable(),
  approve: z.boolean(),
});

/** Guru menetapkan nilai (PRD §2.9). Nilai guru terpisah dari usulan kode. */
export const PATCH = handle(async (req: Request, ctx: RouteContext<"/api/evaluations/[studentId]">) => {
  const { studentId } = await ctx.params;
  const user = await requireUser("guru");
  const { grade, note, approve } = await readJson(req, body);
  if (approve && grade === null) throw new HttpError("VALIDATION_ERROR", "Isi nilai sebelum menyetujui.");
  if (!/^[0-9a-f-]{36}$/i.test(studentId)) throw new HttpError("NOT_FOUND", "Siswa tidak ditemukan.");
  // Hanya guru pemilik kelas siswa ini yang boleh menilai.
  const [owned] = await db
    .select({ id: schema.students.id })
    .from(schema.students)
    .innerJoin(schema.classes, eq(schema.classes.id, schema.students.classId))
    .where(and(eq(schema.students.id, studentId), eq(schema.classes.teacherId, user.id)));
  if (!owned) throw new HttpError("NOT_FOUND", "Siswa tidak ditemukan.");
  const values = { teacherGrade: grade, teacherNote: note || null, approvedAt: approve ? new Date() : null };
  const [row] = await db
    .insert(schema.evaluations)
    .values({ studentId, ...values })
    .onConflictDoUpdate({ target: schema.evaluations.studentId, set: { ...values, updatedAt: sql`now()` } })
    .returning();
  return ok(row);
});
