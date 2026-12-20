import { connection } from "next/server";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { ChevronRight } from "lucide-react";
import { db, schema } from "@/db";
import { Shell } from "@/components/shell";
import { requirePageUser } from "@/lib/auth";
import { getUnit } from "@/lib/events";

export const metadata = { title: "Rekaman siswa" };

const STATUS = {
  dinilai: { label: "Dinilai AI", cls: "bg-leaf-soft text-leaf" },
  menunggu: { label: "Perlu didengar", cls: "bg-warning-soft text-warning" },
  gagal: { label: "AI gagal menyalin", cls: "bg-destructive-soft text-destructive" },
} as const;

/** Kotak masuk rekaman dari semua kelas guru ini, terbaru dulu. */
export default async function RecordingsInbox() {
  await connection();
  const user = await requirePageUser("guru");
  const rows = await db
    .select({
      id: schema.recordings.id,
      unitId: schema.recordings.unitId,
      turnId: schema.recordings.turnId,
      score: schema.recordings.score,
      transcript: schema.recordings.transcript,
      aiStatus: schema.recordings.aiStatus,
      createdAt: schema.recordings.createdAt,
      studentId: schema.students.id,
      studentName: schema.students.name,
      classId: schema.classes.id,
      className: schema.classes.name,
    })
    .from(schema.recordings)
    .innerJoin(schema.students, eq(schema.students.id, schema.recordings.studentId))
    .innerJoin(schema.classes, eq(schema.classes.id, schema.students.classId))
    .where(eq(schema.classes.teacherId, user.id))
    .orderBy(desc(schema.recordings.createdAt))
    .limit(50);

  return (
    <Shell>
      <h1 className="text-[26px] leading-tight font-semibold">
        Rekaman <span className="text-primary">siswa</span>
      </h1>
      <p className="mt-1 text-muted-foreground">Skor AI adalah perkiraan kesesuaian kalimat. Nilai akhir tetap ditetapkan guru di laporan siswa.</p>
      {rows.length === 0 ? (
        <p className="mt-5 rounded-xl border border-dashed bg-card p-5 text-[15px] text-muted-foreground">Belum ada rekaman masuk.</p>
      ) : (
        <ul className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-2">
          {rows.map((r) => {
            const unit = getUnit(r.unitId)?.unit;
            const no = unit ? unit.turns.findIndex((t) => t.id === r.turnId) + 1 : 0;
            const status = STATUS[r.aiStatus];
            return (
              <li key={r.id} className="flex flex-col gap-2 rounded-xl border bg-card p-4 shadow-soft">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{r.studentName}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {r.className} · giliran {no || "?"} · {r.createdAt.toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-md px-2 py-0.5 text-[13px] font-semibold ${status.cls}`}>
                    {status.label}
                    {r.score !== null && ` · ${r.score}`}
                  </span>
                </div>
                <audio controls preload="none" src={`/api/recordings/${r.id}`} className="w-full" />
                {r.transcript && <p className="rounded-lg bg-muted p-2.5 text-[14px]">{r.transcript}</p>}
                <Link href={`/kelas/${r.classId}/siswa/${r.studentId}`} className="flex min-h-11 items-center gap-1 self-end text-[15px] font-medium text-primary">
                  Laporan &amp; nilai <ChevronRight className="size-4" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Shell>
  );
}
