import { CircleAlert, CircleCheck } from "lucide-react";
import { Sources } from "@/components/sources";
import { BulletList } from "@/components/ui/bullet-list";
import { Disclosure } from "@/components/ui/disclosure";
import { Tabs } from "@/components/ui/tabs";
import type { EventPlan } from "@/lib/api";
import { formatDuration, formatNumber, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import { BudgetPanel, Rundown, Scripts, StudentGroups } from "./plan-tables";

/** Isi rencana, dipakai untuk hasil yang baru dibuat dan acara yang sudah disimpan. Judul ditulis oleh halamannya. */
export function PlanResult({ plan }: { plan: EventPlan }) {
  const { event_concept: concept, evaluation } = plan;

  return (
    <div className="flex flex-col gap-7 md:gap-9">
      <p className="max-w-[70ch] text-muted-foreground">{concept.description}</p>
      <Checks plan={plan} />

      <Tabs
        label="Isi rencana"
        tabs={[
          { label: "Rundown", content: <Rundown rows={plan.rundown} /> },
          { label: "Kelompok", content: <StudentGroups groups={plan.student_groups} /> },
          { label: "Anggaran", content: <BudgetPanel budget={plan.budget} equipment={plan.equipment} /> },
          { label: "Naskah", content: <Scripts scripts={plan.cultural_scripts} /> },
        ]}
      />

      <div className="[&>details+details]:border-t-0">
        <Disclosure title="Tujuan dan nilai budaya">
          <Group title="Tujuan" items={concept.objectives} />
          <Group title="Nilai budaya" items={concept.cultural_values} />
          <Group title="Target pembelajaran" items={concept.learning_targets} />
        </Disclosure>
        {plan.curriculum_mapping.length > 0 && (
          <Disclosure title="Kaitan dengan kurikulum">
            {plan.curriculum_mapping.map((row, index) => (
              <div key={index} className="flex flex-col gap-1">
                <p className="font-medium">{row.topic}</p>
                <p>{row.relation_to_objective}</p>
                <p className="text-sm text-muted-foreground">
                  {row.education_level}, {row.class_phase}.{" "}
                  {row.status === "sourced" && row.reference ? `Sumber: ${row.reference}` : "Saran AI, bukan kurikulum resmi."}
                </p>
              </div>
            ))}
          </Disclosure>
        )}
        <Disclosure title="Evaluasi">
          <Group title="Indikator" items={evaluation.indicators.map((row) => `${row.aspect}: ${row.indicator}`)} />
          {evaluation.teacher_notes && (
            <div className="flex flex-col gap-1.5">
              <h3 className="font-semibold">Catatan untuk guru</h3>
              <p className="whitespace-pre-line">{evaluation.teacher_notes}</p>
            </div>
          )}
          <Group title="Saran perbaikan" items={evaluation.improvement_suggestions} />
        </Disclosure>
      </div>

      <Sources sources={plan.sources} />
      <p className="text-sm text-muted-foreground">Rencana ini dibuat AI. Periksa isi budayanya sebelum dipakai di kelas.</p>
    </div>
  );
}

/** Hasil pemeriksaan anggaran, waktu, dan jumlah siswa. */
function Checks({ plan: { validation, budget, rundown, student_groups: groups } }: { plan: EventPlan }) {
  const over = budget.remaining < 0;
  const minutes = rundown.reduce((sum, row) => sum + row.duration_minutes, 0);
  const students = groups.reduce((sum, group) => sum + group.student_count, 0);
  const Icon = validation.passed ? CircleCheck : CircleAlert;

  const facts = [
    { value: formatRupiah(Math.abs(budget.remaining)), label: over ? "Kekurangan anggaran" : "Sisa anggaran", bad: over },
    { value: formatDuration(minutes), label: "Total rundown" },
    { value: `${formatNumber(students)} siswa`, label: `Dalam ${formatNumber(groups.length)} kelompok` },
  ];

  return (
    <section aria-label="Hasil pemeriksaan" className="flex flex-col gap-5">
      <dl className="grid grid-cols-3 gap-3 md:max-w-xl">
        {facts.map(({ value, label, bad }) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="text-[13px] text-muted-foreground">{label}</dt>
            <dd className={cn("text-[17px] font-semibold", bad && "text-destructive")}>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-2">
        <p className={cn("flex items-center gap-2 font-semibold", !validation.passed && "text-destructive")}>
          <Icon aria-hidden="true" className="size-5 shrink-0" />
          {validation.passed ? "Rencana lolos pemeriksaan" : "Rencana perlu disesuaikan"}
        </p>
        <BulletList items={validation.violations} />
      </div>
      <Group title="Yang perlu diperhatikan" items={validation.warnings} />
    </section>
  );
}

function Group({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="font-semibold">{title}</h3>
      <BulletList items={items} />
    </div>
  );
}
