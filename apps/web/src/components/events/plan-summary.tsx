import { CircleAlert, CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { GeneratedEventPlan } from "@/lib/api";
import { formatDuration, formatNumber, formatRupiah } from "@/lib/format";

/** Ringkasan pemeriksaan. Rundown, kelompok, anggaran, dan naskah lengkap menyusul di halaman hasil. */
export function PlanSummary({ plan, onEdit }: { plan: GeneratedEventPlan; onEdit: () => void }) {
  const { validation, budget } = plan;
  const minutes = plan.rundown.reduce((sum, row) => sum + row.duration_minutes, 0);
  const students = plan.student_groups.reduce((sum, group) => sum + group.student_count, 0);
  const Icon = validation.passed ? CircleCheck : CircleAlert;

  const facts = [
    [formatRupiah(Math.abs(budget.remaining)), budget.remaining < 0 ? "Kekurangan anggaran" : "Sisa anggaran"],
    [formatDuration(minutes), "Total rundown"],
    [`${formatNumber(students)} siswa`, `Dalam ${formatNumber(plan.student_groups.length)} kelompok`],
  ];

  return (
    <section className="flex max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-[22px] leading-tight font-semibold">{plan.event_concept.name}</h2>
        <p className="text-muted-foreground">{plan.event_concept.description}</p>
      </div>
      <dl className="grid grid-cols-3 gap-3">
        {facts.map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="text-[13px] text-muted-foreground">{label}</dt>
            <dd className="text-[17px] font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <div role="status" className="flex flex-col gap-2">
        <p className={`flex items-center gap-2 font-semibold ${validation.passed ? "" : "text-destructive"}`}>
          <Icon aria-hidden="true" className="size-5 shrink-0" />
          {validation.passed ? "Rencana lolos pemeriksaan" : "Rencana perlu disesuaikan"}
        </p>
        <Notes items={validation.violations} />
      </div>
      {validation.warnings.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">Yang perlu diperhatikan</h3>
          <Notes items={validation.warnings} />
        </div>
      )}
      <p className="text-sm text-muted-foreground">Rencana ini dibuat AI. Harga adalah estimasi dan isi budaya perlu Anda periksa.</p>
      <Button variant="outline" onClick={onEdit} className="w-full md:w-auto md:self-start">
        Ubah isian
      </Button>
    </section>
  );
}

function Notes({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="flex list-disc flex-col gap-1.5 pl-5">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}
