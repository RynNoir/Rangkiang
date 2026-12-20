import { connection } from "next/server";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { Clock, Mic, MicOff } from "lucide-react";
import { db, schema } from "@/db";
import { ROLE_ABOUT } from "@/lib/labels";
import { Shell } from "@/components/shell";
import { Practice } from "@/components/siswa/practice";
import { requirePageUser } from "@/lib/auth";
import { turnNote } from "@/lib/events";
import { hasRole, loadMembership, toAttemptRow, toStudentRow } from "@/lib/classes";
import { HttpError } from "@/lib/http";
import { studentReport, unitForRole } from "@/lib/readiness";

export const metadata = { title: "Peranku" };

export default async function MyRole({ params }: PageProps<"/siswa/kelas/[studentId]">) {
  await connection();
  const { studentId } = await params;
  const user = await requirePageUser("siswa");
  const { student, cls, event } = await loadMembership(studentId, user.id).catch((e) => {
    if (e instanceof HttpError && e.code === "NOT_FOUND") notFound();
    throw e;
  });
  const back = { href: "/siswa", label: "Kelasku" };

  if (!hasRole(student)) {
    return (
      <Shell back={back} title={cls.name}>
        <section className="rounded-xl bg-peach p-5">
          <p className="text-sm font-medium text-muted-foreground">{event.name}</p>
          <h1 className="mt-1 text-[24px] leading-tight font-semibold">{cls.name}</h1>
          <p className="mt-3 flex items-center gap-2 text-[15px]">
            <Clock className="size-5 text-primary" aria-hidden="true" /> Kamu sudah bergabung. Tunggu guru membagi peran; tugasmu muncul di sini.
          </p>
        </section>
      </Shell>
    );
  }

  const [attemptRows, recordings] = await Promise.all([
    db.select().from(schema.practiceAttempts).where(eq(schema.practiceAttempts.studentId, student.id)),
    db
      .select({ id: schema.recordings.id, turnId: schema.recordings.turnId, score: schema.recordings.score, aiStatus: schema.recordings.aiStatus, createdAt: schema.recordings.createdAt })
      .from(schema.recordings)
      .where(eq(schema.recordings.studentId, student.id))
      .orderBy(desc(schema.recordings.createdAt))
      .limit(10),
  ]);
  const report = studentReport(event, toStudentRow(student), attemptRows.map(toAttemptRow));
  const role = event.roles.find((r) => r.id === student.roleId)!;
  const unit = role.speaks ? unitForRole(event, role.id) : undefined;
  const stagesOfRole = event.stages.filter((s) => s.speakers.includes(role.id));
  const otherRole = unit && event.roles.find((r) => r.id === unit.roles.find((id) => id !== role.id));
  const turnNo = new Map(unit?.turns.map((t, i) => [t.id, i + 1]));

  return (
    <Shell back={back} title={cls.name}>
      <section className="rounded-xl bg-peach p-5">
        <p className="text-sm font-medium text-muted-foreground">Peranku · {event.name}</p>
        <h1 className="mt-0.5 flex items-center gap-2 text-[24px] leading-tight font-semibold">
          {role.speaks ? <Mic className="size-6 text-primary" aria-hidden="true" /> : <MicOff className="size-6 text-muted-foreground" aria-hidden="true" />}
          {role.name}
        </h1>
        {student.isBackup && <p className="mt-1 text-[15px] font-medium text-warning">Kamu cadangan: siap menggantikan bila pembicara utama berhalangan.</p>}
        <p className="mt-2 text-sm font-medium text-muted-foreground">{role.speaks ? "Peran berbicara: kamu membawakan kato sambah." : "Peran tidak berbicara: kamu hadir dan bertugas tanpa dialog."}</p>
        <p className="mt-2">{role.task}</p>
        {ROLE_ABOUT[role.id] && (
          <div className="mt-4 rounded-lg bg-card/70 p-4">
            <p className="text-sm font-semibold">Apa arti peran ini?</p>
            <p className="mt-1 text-[15px]">{ROLE_ABOUT[role.id]}</p>
            <p className="mt-2 text-[12px] text-muted-foreground">Arti bebas, ditulis tim.</p>
          </div>
        )}
      </section>

      {!role.speaks && (
        <section className="mt-5 rounded-xl border bg-card p-5 shadow-soft">
          <h2 className="text-lg font-semibold">Kartu tugas</h2>
          <p className="mt-1 text-[15px] text-muted-foreground">Urutan acara. Perhatikan kapan giliranmu bertugas.</p>
          <ol className="mt-3 flex flex-col gap-3">
            {event.stages.map((s, i) => (
              <li key={s.id} className="grid grid-cols-[1.75rem_1fr] gap-2">
                <span className="flex size-7 items-center justify-center rounded-full bg-muted text-sm font-semibold">{i + 1}</span>
                <div>
                  <p className="font-medium">{s.name}</p>
                  <p className="text-[15px] text-muted-foreground">{s.description}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-[15px]">Peran ini tidak berlatih kalimat, jadi tidak ada skor latihan.</p>
        </section>
      )}

      {unit && otherRole && (
        <>
          <section className="mt-5">
            <h2 className="text-lg font-semibold">Latihan: {unit.name}</h2>
            <p className="text-[15px] text-muted-foreground">
              {stagesOfRole.map((s) => s.name).join(", ")}. Lawan bicaramu, {otherRole.name}, dibacakan dari naskah. Rekam setiap giliranmu; rekaman dikirim ke guru.
            </p>
          </section>
          <Practice
            studentId={student.id}
            roleId={role.id}
            otherRoleName={otherRole.name}
            turns={unit.turns.map((t) => ({ id: t.id, role_id: t.role_id, speaker_label: t.speaker_label, text: t.text, note: t.note, ...turnNote(t) }))}
            best={Object.fromEntries(report.turns.map((t) => [t.turn_id, t.best]))}
          />
          {recordings.length > 0 && (
            <section className="mt-6 rounded-xl border bg-card p-5 shadow-soft">
              <h2 className="text-lg font-semibold">Rekaman terkirim</h2>
              <ul className="mt-3 flex flex-col gap-3">
                {recordings.map((r) => (
                  <li key={r.id} className="flex flex-col gap-1.5 border-t pt-3 first:border-0 first:pt-0">
                    <p className="flex justify-between text-sm">
                      <span className="font-medium">Giliran {turnNo.get(r.turnId) ?? "?"}</span>
                      <span className="text-muted-foreground tabular-nums">
                        {r.aiStatus === "dinilai" ? `skor ${r.score}` : "menunggu guru"} · {r.createdAt.toLocaleDateString("id-ID", { day: "numeric", month: "short" })}
                      </span>
                    </p>
                    <audio controls preload="none" src={`/api/recordings/${r.id}`} className="w-full" />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </Shell>
  );
}
