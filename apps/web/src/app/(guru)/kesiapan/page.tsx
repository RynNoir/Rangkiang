import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { Shell } from "@/components/shell";

export const metadata = { title: "Kesiapan" };

/** Tab Kesiapan: buka dasbor acara terbaru yang sudah punya siswa. */
export default async function ReadinessPage() {
  await connection();
  const [latest] = await db
    .select({ id: schema.classes.id })
    .from(schema.classes)
    .innerJoin(schema.students, eq(schema.students.classId, schema.classes.id))
    .orderBy(desc(schema.classes.createdAt))
    .limit(1);
  if (latest) redirect(`/kelas/${latest.id}`);
  return (
    <Shell>
      <h1 className="text-[26px] leading-tight font-semibold">Kesiapan</h1>
      <p className="mt-2 text-muted-foreground">Belum ada acara yang sudah dibagi peran ke siswa.</p>
      <Link href="/#pilih-acara" className="mt-4 inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline">
        Buat acara pertama
      </Link>
    </Shell>
  );
}
