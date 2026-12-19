import { CircleAlert, CircleCheck, RotateCcw, CircleDot } from "lucide-react";
import type { Source } from "@/lib/events";
import type { Level } from "@/lib/readiness";
import { LEVEL_LABEL } from "@/lib/readiness";
import type { TurnStatus } from "@/lib/scoring";
import { cn } from "@/lib/utils";

export function NeedsConfirm({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md bg-warning-soft px-2 py-0.5 text-[13px] font-medium text-warning", className)}>
      <CircleAlert className="size-3.5" aria-hidden="true" />
      Perlu dikonfirmasi
    </span>
  );
}

export function Estimate() {
  return <p className="text-[13px] text-muted-foreground">Perkiraan, belum menjadi alat ukur resmi.</p>;
}

/** Rujukan singkat: judul pendek sumber dan halaman. */
export function SourceRef({ source, page }: { source?: Source; page?: string | null }) {
  if (!source) return <NeedsConfirm />;
  return (
    <span className="text-[13px] text-muted-foreground">
      {source.authors.split(/[,(]/)[0].trim()}, {source.year ?? "t.t."}
      {page ? `, ${page.startsWith("hlm") || page.startsWith("D.") || page.startsWith("Abstrak") ? page : `hlm. ${page}`}` : ""}
    </span>
  );
}

const STATUS = {
  tepat: { label: "Tepat", Icon: CircleCheck, cls: "bg-leaf-soft text-leaf" },
  hampir: { label: "Hampir", Icon: CircleDot, cls: "bg-warning-soft text-warning" },
  ulangi: { label: "Ulangi", Icon: RotateCcw, cls: "bg-destructive-soft text-destructive" },
} satisfies Record<TurnStatus, unknown>;

export function StatusBadge({ status }: { status: TurnStatus }) {
  const { label, Icon, cls } = STATUS[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-semibold", cls)}>
      <Icon className="size-4" aria-hidden="true" />
      {label}
    </span>
  );
}

const LEVEL_CLS: Record<Level, string> = {
  "belum-mulai": "bg-muted text-muted-foreground",
  "belum-siap": "bg-destructive-soft text-destructive",
  "hampir-siap": "bg-warning-soft text-warning",
  siap: "bg-leaf-soft text-leaf",
  "tidak-dinilai": "bg-muted text-muted-foreground",
};

export function LevelBadge({ level }: { level: Level }) {
  return <span className={cn("rounded-md px-2 py-0.5 text-[13px] font-semibold whitespace-nowrap", LEVEL_CLS[level])}>{LEVEL_LABEL[level]}</span>;
}
