import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { getEvent } from "@/lib/events";
import { handle, HttpError, ok, readJson } from "@/lib/http";
import { restRoleId } from "@/lib/role-plan";

const body = z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{6}$/, "Kode kelas 6 huruf/angka.") });

/**
 * Siswa bergabung ke kelas dengan kode dari guru. Sebelum peran dibagi, siswa menunggu;
 * bila peran sudah dibagi, siswa baru masuk ke peran sisa (bisa ditukar guru).
 */
export const POST = handle(async (req: Request) => {
  const user = await requireUser("siswa");
  const { code } = await readJson(req, body);
  const cls = await db.query.classes.findFirst({ where: eq(schema.classes.code, code) });
  const event = cls?.teacherId ? getEvent(cls.eventSlug) : undefined;
  if (!cls || !event) throw new HttpError("NOT_FOUND", "Kode kelas tidak ditemukan.");

  const existing = await db.query.students.findFirst({ where: and(eq(schema.students.classId, cls.id), eq(schema.students.userId, user.id)) });
  if (existing) return ok({ studentId: existing.id, joined: false });

  const members = await db.select({ roleId: schema.students.roleId }).from(schema.students).where(eq(schema.students.classId, cls.id));
  const rolesAssigned = members.some((m) => m.roleId !== null);
  const [row] = await db
    .insert(schema.students)
    .values({ classId: cls.id, userId: user.id, name: user.displayName, roleId: rolesAssigned ? restRoleId(event.roles) : null, position: members.length })
    .onConflictDoNothing()
    .returning({ id: schema.students.id });
  if (!row) throw new HttpError("CONFLICT", "Kamu sudah bergabung ke kelas ini.");
  return ok({ studentId: row.id, joined: true }, 201);
});
