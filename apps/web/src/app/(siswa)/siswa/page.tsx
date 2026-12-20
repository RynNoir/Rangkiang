import { connection } from "next/server";
import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { ChevronRight, Clock } from "lucide-react";
import { db, schema } from "@/db";
import { LevelBadge } from "@/components/labels";
import { Shell } from "@/components/shell";
import { JoinForm } from "@/components/siswa/join-form";
import { requirePageUser } from "@/lib/auth";
import { hasRole, toAttemptRow, toStudentRow } from "@/lib/classes";
import { getEvent } from "@/lib/events";
import { EVENT_TONE } from "@/lib/labels";
import { studentReport } from "@/lib/readiness";

export const metadata = { title: "Beranda siswa" };

export default async function StudentHome({ searchParams }: PageProps<"/siswa">) {
  await connection();
  const user = await requirePageUser("siswa");
  const { kode } = await searchParams;
  const rows = await db
    .select({ student: schema.students, cls: schema.classes })
    .from(schema.students)
    .innerJoin(schema.classes, eq(schema.classes.id, schema.students.classId))
    .where(eq(schema.students.userId, user.id))
    .orderBy(desc(schema.students.joinedAt));
  const ids = rows.map((r) => r.student.id);
  const attempts = ids.length ? (await db.select().from(schema.practiceAttempts).where(inArray(schema.practiceAttempts.studentId, ids))).map(toAttemptRow) : [];

  return (
    <Shell>
      <section className="hero-card p-5">
        <p className="text-sm font-medium">Halo, {user.displayName}</p>
        <h1 className="mt-1 text-[24px] leading-tight font-semibold">
          Siap berlatih <span className="rounded-md bg-white box-decoration-clone px-1.5 text-primary">kato sambah</span>?
        </h1>
        <p className="mt-2 text-[15px]">Gabung kelas dengan kode dari guru. Setelah guru membagi peran, tugasmu muncul di sini.</p>
      </section>

      <h2 className="mt-8 text-lg font-semibold">Kelasku</h2>
      {rows.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed bg-card p-5 text-[15px] text-muted-foreground">Belum bergabung ke kelas mana pun.</p>
      ) : (
        <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {rows.map(({ student, cls }) => {
            const event = getEvent(cls.eventSlug);
            if (!event) return null;
            const report = hasRole(student) ? studentReport(event, toStudentRow(student), attempts) : null;
            return (
              <li key={student.id}>
                <Link href={`/siswa/kelas/${student.id}`} className={`flex items-center gap-3 rounded-xl p-4 transition-shadow hover:shadow-soft ${EVENT_TONE[event.slug] ?? "border bg-card"}`}>
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded-md bg-white/60 px-2 py-0.5 text-[13px] font-medium">{event.name}</span>
                    <p className="mt-2 truncate font-medium">{cls.name}</p>
                    {report ? (
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-foreground/70">
                        {report.role_name}
                        {report.student.is_backup ? " (cadangan)" : ""}
                        {report.total > 0 && <span className="tabular-nums">· {report.attempted}/{report.total} giliran</span>}
                        <LevelBadge level={report.level} />
                      </p>
                    ) : (
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-foreground/70">
                        <Clock className="size-4" aria-hidden="true" /> Menunggu guru membagi peran
                      </p>
                    )}
                  </div>
                  <ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <section id="gabung" className="mt-8 scroll-mt-24 rounded-xl border bg-card p-5 shadow-soft">
        <h2 className="text-lg font-semibold">Gabung kelas</h2>
        <p className="mt-1 mb-4 text-[15px] text-muted-foreground">Masukkan 6 huruf/angka yang dibagikan guru.</p>
        <JoinForm initialCode={typeof kode === "string" ? kode : ""} />
      </section>
    </Shell>
  );
}
