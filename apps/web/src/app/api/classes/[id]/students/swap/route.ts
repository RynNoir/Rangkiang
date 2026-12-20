import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { loadClass } from "@/lib/classes";
import { handle, HttpError, ok, readJson } from "@/lib/http";

/** Tukar peran dua siswa (PRD §2.6). Status cadangan ikut tertukar bersama perannya. */
export const PATCH = handle(async (req: Request, ctx: RouteContext<"/api/classes/[id]/students/swap">) => {
  const { id } = await ctx.params;
  const { a, b } = await readJson(req, z.object({ a: z.uuid(), b: z.uuid() }));
  const user = await requireUser("guru");
  const { students } = await loadClass(id, user.id);
  const sa = students.find((s) => s.id === a);
  const sb = students.find((s) => s.id === b);
  if (!sa?.roleId || !sb?.roleId || a === b) throw new HttpError("VALIDATION_ERROR", "Pilih dua siswa berbeda dari kelas ini.");
  await db.transaction(async (tx) => {
    await tx.update(schema.students).set({ roleId: sb.roleId, isBackup: sb.isBackup }).where(eq(schema.students.id, a));
    await tx.update(schema.students).set({ roleId: sa.roleId, isBackup: sa.isBackup }).where(eq(schema.students.id, b));
  });
  return ok({ swapped: [a, b] });
});
