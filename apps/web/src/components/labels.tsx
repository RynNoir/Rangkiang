import { CircleAlert, CircleCheck, RotateCcw, CircleDot } from "lucide-react";
import type { Source, TurnNote } from "@/lib/events";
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

/** Arti Indonesia dan sumber naskah di bawah teks Minang. Arti dari tim/AI selalu berlabel "arti bebas". */
export function TurnNoteView({ note, className }: { note: TurnNote; className?: string }) {
  if (!note.meaning && !note.source) return null;
  const label = note.meaning_origin === "sumber" ? "Arti (dari sumber)" : `Arti bebas${note.meaning_origin === "ai" ? " (AI)" : note.meaning_origin === "tim" ? " (tim)" : ""}`;
  return (
    <div className={cn("mt-2 border-t border-dashed border-foreground/15 pt-2", className)}>
      {note.meaning && (
        <p className="text-[15px] leading-6">
          <span className="text-[13px] font-medium text-muted-foreground">{label}: </span>
          {note.meaning}
        </p>
      )}
      {note.source && (
        <p className="mt-1 text-[13px] text-muted-foreground">
          Sumber naskah:{" "}
          {note.source_url ? (
            <a href={note.source_url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-primary">
              {note.source}
            </a>
          ) : (
            note.source
          )}
        </p>
      )}
    </div>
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
