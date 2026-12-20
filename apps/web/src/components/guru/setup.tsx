"use client";

import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Check, Copy, Mic, Minus, Plus, RefreshCw, Users } from "lucide-react";
import { BottomAction } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { api } from "@/lib/client-api";

type RoleLite = { id: string; name: string; speaks: boolean; required: boolean };
type Entry = { role_id: string; count: number; reason: string };
type Step = "lobby" | "peran";
type Joined = { id: string; name: string };
const noop = () => () => {};

/** Gelembung AI dengan indikator mengetik (maks 600 ms) sebelum teks (PRD §10.2). */
function AiBubble({ children }: { children: React.ReactNode }) {
  const [typing, setTyping] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setTyping(false), 600);
    return () => clearTimeout(t);
  }, []);
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 max-w-[90%] rounded-2xl rounded-tl-sm bg-card p-4 shadow-[0_0_0_1px_var(--border)]">
      <p className="mb-1 text-[13px] font-medium text-primary">Pendamping</p>
      {typing ? (
        <span className="flex gap-1 py-2" role="status" aria-label="Sedang mengetik">
          {[0, 1, 2].map((i) => (
            <motion.span key={i} className="size-2 rounded-full bg-muted-foreground" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.15 }} />
          ))}
        </span>
      ) : (
        <div className="text-[17px]">{children}</div>
      )}
    </motion.div>
  );
}

function CountUp({ value }: { value: number }) {
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) => Math.round(v));
  useEffect(() => {
    const c = animate(mv, value, { duration: 0.5 });
    return () => c.stop();
  }, [mv, value]);
  return <motion.span>{rounded}</motion.span>;
}

export function ClassSetup({
  classId,
  code,
  roles,
  joined,
  plan,
}: {
  classId: string;
  code: string;
  roles: RoleLite[];
  joined: Joined[];
  plan: Entry[];
}) {
  const router = useRouter();
  const planTotal = plan.reduce((n, e) => n + e.count, 0);
  const [step, setStep] = useState<Step>(plan.length && planTotal === joined.length ? "peran" : "lobby");
  const [entries, setEntries] = useState<Entry[]>(plan);
  const [shortfall, setShortfall] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  // Origin hanya ada di browser; di server tautan tampil relatif.
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const roleOf = (id: string) => roles.find((r) => r.id === id)!;

  // Daftar siswa yang bergabung diperbarui otomatis selama guru menunggu.
  useEffect(() => {
    if (step !== "lobby") return;
    const t = setInterval(() => router.refresh(), 8000);
    return () => clearInterval(t);
  }, [step, router]);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const propose = () =>
    run(async () => {
      const res = await api<{ entries: Entry[]; shortfall: string[] }>(`/api/classes/${classId}/role-plan`, { method: "POST" });
      setEntries(res.entries);
      setShortfall(res.shortfall);
      setStep("peran");
    });

  /** +/- guru: selisihnya diambil dari / dikembalikan ke peserta, jadi total selalu sama dengan jumlah siswa. */
  function adjust(roleId: string, delta: 1 | -1) {
    setEntries((list) => {
      const pool = list.find((e) => e.role_id === "peserta");
      const target = list.find((e) => e.role_id === roleId);
      if (!pool || !target || pool === target) return list;
      if (delta === 1 && pool.count === 0) return list;
      if (delta === -1 && target.count === 0) return list;
      return list.map((e) => (e === target ? { ...e, count: e.count + delta } : e === pool ? { ...e, count: e.count - delta } : e));
    });
  }

  const assign = () =>
    run(async () => {
      await api(`/api/classes/${classId}/role-plan`, { method: "PUT", body: { entries: entries.map(({ role_id, count }) => ({ role_id, count })) } });
      await api(`/api/classes/${classId}/students`, { method: "POST" });
      router.refresh();
    });

  const total = entries.reduce((n, e) => n + e.count, 0);
  const link = `${origin}/siswa?kode=${code}`;

  return (
    <AnimatePresence mode="wait">
      {step === "lobby" && (
        <motion.section key="lobby" exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.24 }}>
          <div className="mt-6 rounded-xl bg-peach p-5">
            <p className="text-sm font-medium text-muted-foreground">Kode kelas untuk siswa</p>
            <p className="mt-1 font-mono text-4xl font-semibold tracking-[0.2em]">{code}</p>
            <p className="mt-2 text-[15px]">Minta siswa membuat akun, lalu memasukkan kode ini di menu Gabung kelas.</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={async () => {
                await navigator.clipboard.writeText(link);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? "Tersalin" : "Salin tautan gabung"}
            </Button>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Users className="size-5 text-primary" aria-hidden="true" /> Sudah bergabung
              <span className="rounded-full bg-sky px-2.5 text-[15px] tabular-nums">{joined.length}</span>
            </h2>
            <Button variant="ghost" size="sm" onClick={() => router.refresh()}>
              <RefreshCw className="size-4" aria-hidden="true" /> Muat ulang
            </Button>
          </div>
          {joined.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed bg-card p-5 text-[15px] text-muted-foreground">
              Belum ada siswa. Daftar ini diperbarui otomatis setiap beberapa detik.
            </p>
          ) : (
            <motion.ul layout className="mt-3 flex flex-wrap gap-2">
              {joined.map((s) => (
                <motion.li key={s.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="rounded-full border bg-card px-3.5 py-2 text-[15px] shadow-soft">
                  {s.name}
                </motion.li>
              ))}
            </motion.ul>
          )}
          {error && <div className="mt-4"><FormError message={error} /></div>}
          <BottomAction>
            <Button className="w-full" onClick={propose} disabled={busy || joined.length === 0}>
              {busy ? "Menghitung…" : joined.length ? `Susun peran untuk ${joined.length} siswa` : "Menunggu siswa bergabung"}
            </Button>
          </BottomAction>
        </motion.section>
      )}

      {step === "peran" && (
        <motion.section key="peran" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.24 }}>
          <AiBubble>
            Usulan pembagian untuk <strong>{total}</strong> siswa yang sudah bergabung. Ubah dengan + atau −; sisanya menjadi peserta.
          </AiBubble>
          {shortfall.length > 0 && (
            <p className="mt-4 rounded-lg bg-warning-soft p-3 text-[15px] text-warning">
              Siswa kurang. Peran ini perlu dirangkap: {shortfall.map((id) => roleOf(id).name).join(", ")}.
            </p>
          )}
          <ul className="mt-5 flex flex-col gap-3">
            {entries.map((e, i) => {
              const r = roleOf(e.role_id);
              return (
                <motion.li
                  key={e.role_id}
                  initial={{ opacity: 0, y: -40, rotate: -3 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  transition={{ duration: 0.5, delay: i * 0.07 }}
                  className="flex items-center gap-3 rounded-xl border bg-card p-4 shadow-soft"
                >
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 font-medium">
                      {r.speaks && <Mic className="size-4 text-primary" aria-label="Berbicara" />}
                      {r.name}
                    </p>
                    <p className="text-sm text-muted-foreground">{e.reason}</p>
                  </div>
                  {e.role_id === "peserta" ? (
                    <span className="w-12 text-center text-2xl font-semibold">
                      <CountUp value={e.count} />
                    </span>
                  ) : (
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" aria-label={`Kurangi ${r.name}`} onClick={() => adjust(e.role_id, -1)}>
                        <Minus className="size-5" />
                      </Button>
                      <span className="w-8 text-center text-2xl font-semibold">
                        <CountUp value={e.count} />
                      </span>
                      <Button variant="ghost" size="icon" aria-label={`Tambah ${r.name}`} onClick={() => adjust(e.role_id, 1)}>
                        <Plus className="size-5" />
                      </Button>
                    </div>
                  )}
                </motion.li>
              );
            })}
          </ul>
          <button type="button" onClick={() => setStep("lobby")} className="mt-4 min-h-11 text-[15px] font-medium text-primary underline underline-offset-2">
            Kembali ke daftar siswa
          </button>
          {error && <div className="mt-4"><FormError message={error} /></div>}
          <BottomAction>
            <Button className="w-full" onClick={assign} disabled={busy}>
              {busy ? "Membagi…" : "Bagikan peran ke siswa"}
            </Button>
          </BottomAction>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
