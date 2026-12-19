import { cn } from "@/lib/utils";

const TONE = {
  primary: "bg-primary/10 text-primary",
  leaf: "bg-leaf-soft text-leaf",
  warning: "bg-warning-soft text-warning",
  lavender: "bg-lavender text-[#5b3e8a]",
  sky: "bg-sky text-[#1f5f7a]",
} as const;

/** Ubin angka: angka selalu dihitung kode, bukan AI. */
export function StatTile({ value, label, tone }: { value: number; label: string; tone: keyof typeof TONE }) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-xl border bg-card p-3 shadow-soft sm:flex-row sm:items-center sm:gap-3">
      <span className={cn("grid h-11 min-w-11 place-items-center rounded-lg px-2 text-xl font-semibold tabular-nums", TONE[tone])}>
        {String(value).padStart(2, "0")}
      </span>
      <span className="text-[13px] leading-tight font-medium sm:text-sm">{label}</span>
    </div>
  );
}
