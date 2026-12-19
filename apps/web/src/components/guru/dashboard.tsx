"use client";

import Link from "next/link";
import { LayoutGroup, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { ArrowLeftRight, Check, ChevronRight, Copy, Download, Sparkles } from "lucide-react";
import { Estimate, LevelBadge } from "@/components/labels";
import { StatTile } from "@/components/stat-tile";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { api } from "@/lib/client-api";
import type { Level, RoleReadiness } from "@/lib/readiness";
import { cn } from "@/lib/utils";

const noop = () => () => {};

type Row = {
  id: string;
  name: string;
  role_id: string;
  role_name: string;
  is_backup: boolean;
  level: Level;
  score: number | null;
  attempted: number;
  total: number;
  teacher_grade: number | null;
  evaluated: boolean;
};

export function ClassDashboard({
  classId,
  code,
  roles,
  readiness,
  reports,
}: {
  classId: string;
  code: string;
  roles: { id: string; name: string; speaks: boolean }[];
  readiness: { ready: boolean; roles: RoleReadiness[] };
  reports: Row[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"swap" | "eval" | null>(null);
  const [copied, setCopied] = useState(false);
  // Origin hanya ada di browser; di server tautan tampil relatif.
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const link = `${origin}/siswa?kode=${code}`;

  async function pick(id: string) {
    if (!selected) return setSelected(id);
    if (selected === id) return setSelected(null);
    setBusy("swap");
    setError(null);
    try {
      await api(`/api/classes/${classId}/students/swap`, { method: "PATCH", body: { a: selected, b: id } });
      setSelected(null);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function evaluate() {
    setBusy("eval");
    setError(null);
    try {
      await api(`/api/classes/${classId}/evaluate`, { method: "POST" });
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-6 flex flex-col gap-6">
      <div className="grid grid-cols-3 gap-3">
        <StatTile value={reports.length} label="Siswa" tone="sky" />
        <StatTile value={reports.filter((s) => s.level === "siap").length} label="Siap" tone="leaf" />
        <StatTile value={reports.filter((s) => s.level === "hampir-siap").length} label="Hampir siap" tone="warning" />
      </div>

      <section className="rounded-xl border bg-card p-5">
        <h2 className="text-sm font-medium text-muted-foreground">Kode kelas untuk siswa</h2>
        <p className="mt-1 font-mono text-4xl font-semibold tracking-[0.2em]">{code}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[15px]">
          <span className="break-all text-muted-foreground">{link}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await navigator.clipboard.writeText(link);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? "Tersalin" : "Salin tautan"}
          </Button>
        </div>
      </section>

      <section className="rounded-xl border bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Kesiapan acara</h2>
          <motion.span
            initial={false}
            animate={{ backgroundColor: readiness.ready ? "var(--leaf-soft)" : "var(--warning-soft)", color: readiness.ready ? "var(--leaf)" : "var(--warning)" }}
            transition={{ duration: 0.8 }}
            className="rounded-md px-2.5 py-1 text-sm font-semibold"
          >
            {readiness.ready ? "Acara siap" : "Belum siap"}
          </motion.span>
        </div>
        <ul className="mt-3 flex flex-col gap-2">
          {readiness.roles.map((r) => (
            <li key={r.role_id} className="flex items-start gap-2 text-[15px]">
              <span className={cn("mt-2 size-2 shrink-0 rounded-full", r.ready ? "bg-leaf" : "bg-warning")} aria-hidden="true" />
              <span>
                <strong className="font-medium">{r.role_name}:</strong> {r.reason}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-2">
          <Estimate />
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Pembagian peran</h2>
          <span className="flex items-center gap-1 text-sm text-muted-foreground">
            <ArrowLeftRight className="size-4" aria-hidden="true" /> Ketuk dua nama untuk menukar
          </span>
        </div>
        <LayoutGroup>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {roles.map((role) => {
              const members = reports.filter((s) => s.role_id === role.id);
              if (!members.length) return null;
              return (
                <li key={role.id} className="rounded-xl border bg-card p-4">
                  <p className="font-medium">{role.name}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {members.map((s) => (
                      <motion.button
                        layout
                        layoutId={s.id}
                        transition={{ duration: 0.35 }}
                        key={s.id}
                        type="button"
                        disabled={busy === "swap"}
                        aria-pressed={selected === s.id}
                        onClick={() => pick(s.id)}
                        className={cn(
                          "min-h-11 rounded-full border-[1.5px] px-3.5 text-[15px]",
                          selected === s.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-foreground",
                        )}
                      >
                        {s.name}
                        {s.is_backup && <span className="ml-1 text-[13px] opacity-75">(cadangan)</span>}
                      </motion.button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        </LayoutGroup>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Laporan per siswa</h2>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={evaluate} disabled={busy === "eval"}>
              <Sparkles className="size-4" aria-hidden="true" />
              {busy === "eval" ? "Menyusun evaluasi…" : "Evaluasi AI"}
            </Button>
            <a href={`/api/classes/${classId}/export`} className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Download className="size-4" aria-hidden="true" /> CSV
            </a>
          </div>
        </div>
        {error && <div className="mt-3"><FormError message={error} /></div>}
        <ul className="mt-3 divide-y rounded-xl border bg-card">
          {reports.map((s) => (
            <li key={s.id}>
              <Link href={`/kelas/${classId}/siswa/${s.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-muted">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{s.name}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {s.role_name}
                    {s.is_backup ? " (cadangan)" : ""}
                    {s.total > 0 ? ` · ${s.attempted}/${s.total} giliran` : ""}
                    {s.evaluated ? " · dievaluasi" : ""}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <LevelBadge level={s.level} />
                  <span className="text-sm tabular-nums">
                    {s.teacher_grade !== null ? `Nilai guru ${s.teacher_grade}` : s.score !== null && s.attempted > 0 ? `Skor ${s.score}` : ""}
                  </span>
                </div>
                <ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
