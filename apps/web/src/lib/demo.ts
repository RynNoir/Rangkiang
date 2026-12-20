import "server-only";
import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { hashPassword, type UserRole } from "@/lib/auth";
import { newClassCode } from "@/lib/class-code";
import { getEvent } from "@/lib/events";
import { HttpError } from "@/lib/http";
import { assignStudents, planRoles } from "@/lib/role-plan";

const DEMO: Record<UserRole, { username: string; displayName: string }> = {
  guru: { username: "guru.demo", displayName: "Guru Demo" },
  siswa: { username: "siswa.demo", displayName: "Siswa Demo" },
};

/**
 * Akun demo untuk tombol di halaman masuk, dibuat sekali bila belum ada: guru punya satu kelas
 * Makan Bajamba, siswa sudah bergabung dan mendapat peran. Sandinya acak, jadi akun ini hanya
 * bisa dimasuki lewat tombol demo.
 */
export async function demoUser(role: UserRole): Promise<{ id: string; role: UserRole }> {
  return db.transaction(async (tx) => {
    // Kunci agar dua klik pertama yang bersamaan tidak membuat kelas demo ganda.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('rangkiang-demo'))`);
    const users = {} as Record<UserRole, { id: string; role: UserRole }>;
    for (const r of ["guru", "siswa"] as const) {
      const { username, displayName } = DEMO[r];
      let user = await tx.query.users.findFirst({ where: eq(schema.users.username, username) });
      if (!user) {
        const passwordHash = await hashPassword(randomBytes(32).toString("base64url"));
        [user] = await tx.insert(schema.users).values({ username, displayName, role: r, passwordHash }).returning();
      }
      if (user.role !== r) throw new HttpError("CONFLICT", "Nama pengguna akun demo sudah dipakai akun lain.");
      users[r] = user;
    }

    const hasClass = await tx.query.classes.findFirst({ where: eq(schema.classes.teacherId, users.guru.id) });
    if (!hasClass) {
      const event = getEvent("makan-bajamba");
      if (!event) throw new HttpError("INTERNAL_ERROR", "Data acara demo tidak ditemukan.");
      const [cls] = await tx
        .insert(schema.classes)
        .values({ teacherId: users.guru.id, eventSlug: event.slug, name: "Makan Bajamba Kelas Demo", level: "smp-8", code: newClassCode(), studentCount: 1 })
        .returning({ id: schema.classes.id });
      const plan = planRoles(event.roles, 1);
      await tx.insert(schema.rolePlans).values(plan.entries.map((e) => ({ classId: cls.id, roleId: e.role_id, count: e.count, reason: e.reason })));
      const [first] = assignStudents([users.siswa.id], event.roles, plan.entries);
      await tx.insert(schema.students).values({
        classId: cls.id,
        userId: users.siswa.id,
        name: DEMO.siswa.displayName,
        roleId: first?.role_id ?? null,
        isBackup: first?.is_backup ?? false,
        position: 0,
      });
    }
    return users[role];
  });
}
