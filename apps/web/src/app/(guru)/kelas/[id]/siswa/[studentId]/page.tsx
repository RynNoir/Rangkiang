import { connection } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { notFound } from "next/navigation";
import { GradeForm } from "@/components/guru/grade-form";
import { Estimate, LevelBadge, TurnNoteView } from "@/components/labels";
import { MissingHighlight } from "@/components/missing-highlight";
import { ScoreRing } from "@/components/score-ring";
import { Shell } from "@/components/shell";
import { requirePageUser } from "@/lib/auth";
import { classReports } from "@/lib/classes";
import { findTurn, turnNote } from "@/lib/events";
import { HttpError } from "@/lib/http";


export default async function StudentReportPage({ params }: PageProps<"/kelas/[id]/siswa/[studentId]">) {
  await connection();
  const { id, studentId } = await params;
  const user = await requirePageUser("guru");
  const data = await classReports(id, user.id).catch((e) => {
    if (e instanceof HttpError && e.code === "NOT_FOUND") notFound();
    throw e;
  });
  const r = data.reports.find((x) => x.student.id === studentId);
  if (!r) notFound();
  const ev = data.evaluations[studentId];
  const ai = ev?.aiSummaryJson;

  return (
    <Shell back={{ href: `/kelas/${id}`, label: "Kesiapan" }} title="Laporan siswa">
      <h1 className="text-[26px] leading-tight font-semibold">{r.student.name}</h1>
      <p className="text-[15px] text-muted-foreground">
        {r.role_name}
        {r.student.is_backup ? " (cadangan)" : ""}
        {r.unit ? ` · ${r.unit.name}` : ""}
      </p>

      {r.speaks && r.score !== null ? (
        <section className="mt-5 flex items-center gap-5 rounded-xl border bg-card p-5">
          <ScoreRing score={r.score} />
          <div className="flex flex-col gap-1">
            <LevelBadge level={r.level} />
            <p className="text-[15px]">
              {r.attempted} dari {r.total} giliran dicoba · {r.attempts} percobaan
            </p>
            <Estimate />
          </div>
        </section>
      ) : (
        <p className="mt-5 rounded-xl border bg-card p-5 text-[15px]">Peran ini tidak berbicara, jadi tidak ada latihan kalimat yang dinilai.</p>
      )}

      <section className="mt-5 rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Evaluasi</h2>
        {ai ? (
          <div className="mt-3 flex flex-col gap-3 text-[15px]">
            {ai.strengths.length > 0 && (
              <div>
                <p className="font-medium">Kekuatan</p>
                <ul className="ml-5 list-disc">{ai.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
              </div>
            )}
            {ai.improve.length > 0 && (
              <div>
                <p className="font-medium">Perlu diperbaiki</p>
                <ul className="ml-5 list-disc">{ai.improve.map((s, i) => <li key={i}>{s}</li>)}</ul>
              </div>
            )}
            <p>{ai.note}</p>
            <p className="text-[13px] text-muted-foreground">
              {ai.origin === "ai" ? "Ditulis AI dari skor di atas; angka dihitung kode." : "Disusun otomatis dari skor (AI tidak dipakai)."}
            </p>
          </div>
        ) : (
          <p className="mt-2 text-[15px] text-muted-foreground">Belum ada. Tekan &ldquo;Evaluasi AI&rdquo; di halaman kesiapan.</p>
        )}
      </section>

      {r.turns.length > 0 && (
        <section className="mt-5 rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Per giliran</h2>
          <p className="text-[13px] text-muted-foreground">Kata yang terlewat pada percobaan terbaik ditandai.</p>
          <ol className="mt-3 flex flex-col gap-4">
            {r.turns.map((t, i) => (
              <li key={t.turn_id} className="border-t pt-3 first:border-0 first:pt-0">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">
                    Giliran {i + 1}
                    {t.core ? " · inti" : ""}
                  </span>
                  <span className="tabular-nums text-muted-foreground">{t.best === null ? "belum dicoba" : `skor terbaik ${t.best} · ${t.attempts}×`}</span>
                </div>
                <p className="mt-1 text-[15px] leading-7 whitespace-pre-line">
                  <MissingHighlight text={t.text} missing={t.best === null ? [] : t.missing} />
                </p>
                {findTurn(t.turn_id) && <TurnNoteView note={turnNote(findTurn(t.turn_id)!)} />}
              </li>
            ))}
          </ol>
        </section>
      )}

      <Recordings studentId={studentId} turns={r.turns.map((t) => t.turn_id)} />

      <GradeForm
        studentId={studentId}
        suggested={r.suggested_grade}
        initial={{ grade: ev?.teacherGrade ?? null, note: ev?.teacherNote ?? "", approvedAt: ev?.approvedAt ? new Date(ev.approvedAt).toISOString() : null }}
      />
    </Shell>
  );
}

/** Rekaman siswa ini untuk didengar guru; skor AI hanya perkiraan, nilai akhir di form di bawah. */
async function Recordings({ studentId, turns }: { studentId: string; turns: string[] }) {
  const rows = await db
    .select({ id: schema.recordings.id, turnId: schema.recordings.turnId, score: schema.recordings.score, transcript: schema.recordings.transcript, aiStatus: schema.recordings.aiStatus, createdAt: schema.recordings.createdAt })
    .from(schema.recordings)
    .where(eq(schema.recordings.studentId, studentId))
    .orderBy(desc(schema.recordings.createdAt))
    .limit(20);
  if (!rows.length) return null;
  return (
    <section className="mt-5 rounded-xl border bg-card p-5 shadow-soft">
      <h2 className="text-lg font-semibold">Rekaman suara</h2>
      <p className="text-[13px] text-muted-foreground">Dengarkan sebelum menetapkan nilai. Skor AI = kesesuaian kalimat dari salinan rekaman.</p>
      <ul className="mt-3 flex flex-col gap-4">
        {rows.map((x) => (
          <li key={x.id} className="flex flex-col gap-1.5 border-t pt-3 first:border-0 first:pt-0">
            <p className="flex justify-between text-sm">
              <span className="font-medium">Giliran {turns.indexOf(x.turnId) + 1 || "?"}</span>
              <span className="text-muted-foreground tabular-nums">
                {x.aiStatus === "dinilai" ? `skor AI ${x.score}` : x.aiStatus === "gagal" ? "AI gagal menyalin" : "perlu didengar"} ·{" "}
                {x.createdAt.toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
              </span>
            </p>
            <audio controls preload="none" src={`/api/recordings/${x.id}`} className="w-full" />
            {x.transcript && <p className="rounded-lg bg-muted p-2.5 text-[14px]">{x.transcript}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
