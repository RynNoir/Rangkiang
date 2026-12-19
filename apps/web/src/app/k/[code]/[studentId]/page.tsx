import { connection } from "next/server";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { Mic, MicOff } from "lucide-react";
import { db, schema } from "@/db";
import { NeedsConfirm, SourceRef } from "@/components/labels";
import { Shell } from "@/components/shell";
import { Practice } from "@/components/siswa/practice";
import { classReports } from "@/lib/classes";
import { getSource } from "@/lib/events";
import { unitForRole } from "@/lib/readiness";

export const metadata = { title: "Peranku" };

export default async function MyRole({ params }: PageProps<"/k/[code]/[studentId]">) {
  await connection();
  const { code, studentId } = await params;
  const cls = await db.query.classes.findFirst({ where: eq(schema.classes.code, code.toUpperCase()) });
  if (!cls) notFound();
  const { event, reports } = await classReports(cls.id);
  const report = reports.find((r) => r.student.id === studentId);
  if (!report) notFound();
  const role = event.roles.find((r) => r.id === report.student.role_id)!;
  const unit = role.speaks ? unitForRole(event, role.id) : undefined;
  const stagesOfRole = event.stages.filter((s) => s.speakers.includes(role.id));
  const source = unit ? getSource(unit.source_id) : undefined;
  const otherRole = unit && event.roles.find((r) => r.id === unit.roles.find((id) => id !== role.id));

  return (
    <Shell back={{ href: `/k/${cls.code}`, label: "Ganti nama" }} title={report.student.name}>
      <section className="rounded-xl border bg-card p-5">
        <p className="text-sm text-muted-foreground">Peranku</p>
        <h1 className="mt-0.5 flex items-center gap-2 text-[24px] leading-tight font-semibold">
          {role.speaks ? <Mic className="size-6 text-primary" aria-hidden="true" /> : <MicOff className="size-6 text-muted-foreground" aria-hidden="true" />}
          {role.name}
        </h1>
        {report.student.is_backup && <p className="mt-1 text-[15px] font-medium text-warning">Kamu cadangan: siap menggantikan bila pembicara utama berhalangan.</p>}
        <p className="mt-2">{role.task}</p>
        {!role.confirmed && <NeedsConfirm className="mt-2" />}
      </section>

      {!role.speaks && (
        <section className="mt-5 rounded-xl border bg-card p-5">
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
              {stagesOfRole.map((s) => s.name).join(", ")}. Lawan bicaramu, {otherRole.name}, dibacakan dari naskah.
            </p>
            <p className="mt-1">
              <SourceRef source={source} page={unit.turns[0]?.page ? `hlm. ${unit.turns[0].page}–${unit.turns[unit.turns.length - 1].page}` : null} />
            </p>
          </section>
          <Practice
            studentId={studentId}
            roleId={role.id}
            otherRoleName={otherRole.name}
            turns={unit.turns.map((t) => ({ id: t.id, role_id: t.role_id, speaker_label: t.speaker_label, text: t.text, note: t.note }))}
            best={Object.fromEntries(report.turns.map((t) => [t.turn_id, t.best]))}
          />
        </>
      )}
    </Shell>
  );
}
