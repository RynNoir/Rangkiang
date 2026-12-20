import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { hasRole, loadClass } from "@/lib/classes";
import { handle, HttpError, ok } from "@/lib/http";
import { assignStudents } from "@/lib/role-plan";

/** Bagi peran ke siswa yang sudah bergabung, menurut rencana guru dan urutan bergabung (PRD §2.6). */
export const POST = handle(async (_req: Request, ctx: RouteContext<"/api/classes/[id]/students">) => {
  const { id } = await ctx.params;
  const user = await requireUser("guru");
  const { cls, event, plan, students } = await loadClass(id, user.id);
  if (students.some(hasRole)) throw new HttpError("CONFLICT", "Peran sudah dibagi.");
  if (!plan.length) throw new HttpError("CONFLICT", "Susun usulan peran dulu.");
  const planned = plan.reduce((n, p) => n + p.count, 0);
  if (planned !== students.length) {
    throw new HttpError("CONFLICT", `Sekarang ada ${students.length} siswa bergabung, rencana untuk ${planned}. Susun ulang usulan peran.`);
  }
  const ordered = [...students].sort((a, b) => a.joinedAt.getTime() - b.joinedAt.getTime());
  const assigned = assignStudents(ordered.map((s) => s.id), event.roles, plan.map((p) => ({ role_id: p.roleId, count: p.count, reason: p.reason })));
  await db.transaction(async (tx) => {
    for (const [i, a] of assigned.entries()) {
      await tx.update(schema.students).set({ roleId: a.role_id, isBackup: a.is_backup, position: i }).where(eq(schema.students.id, a.name));
    }
  });
  return ok({ code: cls.code, assigned: assigned.length });
});

/** Susun ulang: lepas semua peran (latihan siswa tetap tersimpan). */
export const DELETE = handle(async (_req: Request, ctx: RouteContext<"/api/classes/[id]/students">) => {
  const { id } = await ctx.params;
  const user = await requireUser("guru");
  await loadClass(id, user.id);
  await db.update(schema.students).set({ roleId: null, isBackup: false }).where(eq(schema.students.classId, id));
  return ok({ reset: true });
});
