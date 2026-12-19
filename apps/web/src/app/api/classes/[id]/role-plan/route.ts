import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { loadClass } from "@/lib/classes";
import { handle, HttpError, ok, readJson } from "@/lib/http";
import { checkPlan, planRoles, type PlanEntry } from "@/lib/role-plan";

async function savePlan(classId: string, studentCount: number, entries: PlanEntry[]) {
  await db.transaction(async (tx) => {
    await tx.update(schema.classes).set({ studentCount }).where(eq(schema.classes.id, classId));
    await tx.delete(schema.rolePlans).where(eq(schema.rolePlans.classId, classId));
    await tx.insert(schema.rolePlans).values(entries.map((e) => ({ classId, roleId: e.role_id, count: e.count, reason: e.reason })));
  });
}

/** AI (aturan kode) mengusulkan jumlah per peran dari jumlah siswa (PRD §2.4–2.5). */
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/classes/[id]/role-plan">) => {
  const { id } = await ctx.params;
  const { studentCount } = await readJson(req, z.object({ studentCount: z.number().int().min(1).max(60) }));
  const { event, students } = await loadClass(id);
  if (students.length) throw new HttpError("CONFLICT", "Peran sudah dibagi ke siswa. Ubah lewat tukar peran.");
  const plan = planRoles(event.roles, studentCount);
  await savePlan(id, studentCount, plan.entries);
  return ok({ studentCount, ...plan });
});

/** Simpan perubahan +/- guru; total harus tetap sama dengan jumlah siswa. */
export const PUT = handle(async (req: Request, ctx: RouteContext<"/api/classes/[id]/role-plan">) => {
  const { id } = await ctx.params;
  const { entries } = await readJson(
    req,
    z.object({ entries: z.array(z.object({ role_id: z.string(), count: z.number().int().min(0) })).min(1) }),
  );
  const { cls, event, plan, students } = await loadClass(id);
  if (!cls.studentCount) throw new HttpError("CONFLICT", "Isi jumlah siswa dulu.");
  if (students.length) throw new HttpError("CONFLICT", "Peran sudah dibagi ke siswa. Ubah lewat tukar peran.");
  const errors = checkPlan(event.roles, entries, cls.studentCount);
  if (errors.length) throw new HttpError("VALIDATION_ERROR", errors[0], errors);
  const reasons = new Map(plan.map((p) => [p.roleId, p.reason]));
  const saved = entries.map((e) => ({ ...e, reason: reasons.get(e.role_id) ?? "" }));
  await savePlan(id, cls.studentCount, saved);
  return ok({ studentCount: cls.studentCount, entries: saved });
});
