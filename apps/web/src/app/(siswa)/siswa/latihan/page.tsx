import { connection } from "next/server";
import { redirect } from "next/navigation";
import { and, desc, eq, isNotNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { requirePageUser } from "@/lib/auth";

/** Tab Latihan: buka kelas terbaru yang perannya sudah dibagi; bila belum ada, kembali ke beranda siswa. */
export default async function LatestPractice() {
  await connection();
  const user = await requirePageUser("siswa");
  const [latest] = await db
    .select({ id: schema.students.id })
    .from(schema.students)
    .where(and(eq(schema.students.userId, user.id), isNotNull(schema.students.roleId)))
    .orderBy(desc(schema.students.joinedAt))
    .limit(1);
  redirect(latest ? `/siswa/kelas/${latest.id}` : "/siswa");
}
