import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { loadClass } from "@/lib/classes";
import { handle, HttpError, ok, readJson } from "@/lib/http";
import { assignStudents } from "@/lib/role-plan";

const body = z.object({ names: z.array(z.string().trim().min(1).max(60)).min(1).max(60) });

/** Guru menempel nama; kode membagi peran sesuai rencana (PRD §2.6). */
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/classes/[id]/students">) => {
  const { id } = await ctx.params;
  const { names } = await readJson(req, body);
  const { cls, event, plan, students } = await loadClass(id);
  if (students.length) throw new HttpError("CONFLICT", "Siswa sudah dibagi ke peran.");
  if (!plan.length || !cls.studentCount) throw new HttpError("CONFLICT", "Buat usulan peran dulu.");
  const lower = names.map((n) => n.toLowerCase());
  const dupes = names.filter((_, i) => lower.indexOf(lower[i]) !== i);
  if (dupes.length) throw new HttpError("VALIDATION_ERROR", `Nama ganda: ${[...new Set(dupes)].join(", ")}. Beri pembeda agar siswa tidak salah pilih.`);
  if (names.length !== cls.studentCount) {
    throw new HttpError("VALIDATION_ERROR", `Ada ${names.length} nama, padahal jumlah siswa ${cls.studentCount}. Samakan dulu.`);
  }
  const assigned = assignStudents(names, event.roles, plan.map((p) => ({ role_id: p.roleId, count: p.count, reason: p.reason })));
  const rows = await db
    .insert(schema.students)
    .values(assigned.map((a, i) => ({ classId: id, name: a.name, roleId: a.role_id, isBackup: a.is_backup, position: i })))
    .returning();
  return ok({ code: cls.code, students: rows.map((s) => ({ id: s.id, name: s.name, role_id: s.roleId, is_backup: s.isBackup })) }, 201);
});

/** Hapus pembagian (dan semua latihan siswa) untuk menempel ulang daftar nama. */
export const DELETE = handle(async (_req: Request, ctx: RouteContext<"/api/classes/[id]/students">) => {
  const { id } = await ctx.params;
  await loadClass(id);
  await db.delete(schema.students).where(eq(schema.students.classId, id));
  return ok({ deleted: true });
});
