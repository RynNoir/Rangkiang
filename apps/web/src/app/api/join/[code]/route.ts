import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { loadClass, roleName } from "@/lib/classes";
import { handle, HttpError, ok } from "@/lib/http";

/** Data kelas untuk siswa: hanya nama tampilan dan peran (PRD §15 data minimal). */
export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/join/[code]">) => {
  const { code } = await ctx.params;
  const cls = await db.query.classes.findFirst({ where: eq(schema.classes.code, code.trim().toUpperCase()) });
  if (!cls) throw new HttpError("NOT_FOUND", "Kode kelas tidak ditemukan.");
  const { event, students } = await loadClass(cls.id);
  return ok({
    name: cls.name,
    event: { slug: event.slug, name: event.name },
    students: students.map((s) => ({ id: s.id, name: s.name, role: roleName(event, s.roleId), is_backup: s.isBackup })),
  });
});
