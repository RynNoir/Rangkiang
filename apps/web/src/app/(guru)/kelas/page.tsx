import { connection } from "next/server";
import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { ChevronRight } from "lucide-react";
import { db, schema } from "@/db";
import { Shell } from "@/components/shell";
import { getEvent } from "@/lib/events";
import { classLevelLabel } from "@/lib/labels";

export const metadata = { title: "Acara yang sudah dibuat" };

// Warna chip per jenis acara, seperti kartu kategori di referensi desain.
const EVENT_TONE: Record<string, string> = { "makan-bajamba": "bg-warning-soft", "batagak-panghulu": "bg-lavender" };

export default async function ClassesPage() {
  await connection();
  const rows = await db
    .select({
      id: schema.classes.id,
      name: schema.classes.name,
      eventSlug: schema.classes.eventSlug,
      level: schema.classes.level,
      code: schema.classes.code,
      students: sql<number>`count(${schema.students.id})::int`,
    })
    .from(schema.classes)
    .leftJoin(schema.students, eq(schema.students.classId, schema.classes.id))
    .groupBy(schema.classes.id)
    .orderBy(desc(schema.classes.createdAt));
  return (
    <Shell>
      <h1 className="text-[26px] leading-tight font-semibold">Acara yang sudah dibuat</h1>
      {rows.length === 0 ? (
        <p className="mt-4 text-muted-foreground">Belum ada. Tekan tombol + untuk membuat acara.</p>
      ) : (
        <ul className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/kelas/${r.id}`} className={`flex min-h-16 items-center gap-3 rounded-xl p-4 transition-shadow hover:shadow-soft ${EVENT_TONE[r.eventSlug] ?? "bg-card border"}`}>
                <div className="min-w-0 flex-1">
                  <span className="inline-block rounded-md bg-white/60 px-2 py-0.5 text-[13px] font-medium">
                    {getEvent(r.eventSlug)?.name}
                  </span>
                  <p className="mt-2 truncate font-medium">{r.name}</p>
                  <p className="text-sm text-foreground/70">
                    {classLevelLabel(r.level)} · {r.students ? `${r.students} siswa · kode ${r.code}` : "belum dibagi"}
                  </p>
                </div>
                <ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Shell>
  );
}
