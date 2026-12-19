"use client";

import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Mic, Minus, Plus } from "lucide-react";
import { BottomAction } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { api } from "@/lib/client-api";
import { cn } from "@/lib/utils";

type RoleLite = { id: string; name: string; speaks: boolean; required: boolean };
type Entry = { role_id: string; count: number; reason: string };
type Step = "jumlah" | "peran" | "nama";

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

export function ClassSetup({ classId, roles, studentCount, plan }: { classId: string; roles: RoleLite[]; studentCount: number | null; plan: Entry[] }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(studentCount && plan.length ? "peran" : "jumlah");
  const [count, setCount] = useState(studentCount ?? 12);
  const [entries, setEntries] = useState<Entry[]>(plan);
  const [shortfall, setShortfall] = useState<string[]>([]);
  const [names, setNames] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const roleOf = (id: string) => roles.find((r) => r.id === id)!;
  const minSpeaking = roles.filter((r) => r.speaks && r.required).length;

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
      const res = await api<{ entries: Entry[]; shortfall: string[] }>(`/api/classes/${classId}/role-plan`, { method: "POST", body: { studentCount: count } });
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

  const savePlan = () =>
    run(async () => {
      await api(`/api/classes/${classId}/role-plan`, { method: "PUT", body: { entries: entries.map(({ role_id, count }) => ({ role_id, count })) } });
      setStep("nama");
    });

  const nameList = names.split("\n").map((n) => n.trim()).filter(Boolean);
  const assign = () =>
    run(async () => {
      await api(`/api/classes/${classId}/students`, { method: "POST", body: { names: nameList } });
      router.refresh();
    });

  const total = entries.reduce((n, e) => n + e.count, 0);

  return (
    <AnimatePresence mode="wait">
      {step === "jumlah" && (
        <motion.section key="jumlah" exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.24 }}>
          <AiBubble>Berapa siswa yang akan dilibatkan?</AiBubble>
          <div className="mt-8 flex items-center justify-center gap-6">
            <Button variant="outline" size="icon" aria-label="Kurangi" onClick={() => setCount((c) => Math.max(1, c - 1))}>
              <Minus />
            </Button>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={60}
              value={count}
              onChange={(e) => setCount(Math.max(1, Math.min(60, Number(e.target.value) || 1)))}
              aria-label="Jumlah siswa"
              className="w-24 bg-transparent text-center text-5xl font-semibold"
            />
            <Button variant="outline" size="icon" aria-label="Tambah" onClick={() => setCount((c) => Math.min(60, c + 1))}>
              <Plus />
            </Button>
          </div>
          {count < minSpeaking * 2 && (
            <p className="mt-4 text-center text-[15px] text-warning">Dengan {count} siswa, beberapa peran wajib harus dirangkap dan pembicara tidak punya cadangan.</p>
          )}
          {error && <div className="mt-4"><FormError message={error} /></div>}
          <BottomAction>
            <Button className="w-full" onClick={propose} disabled={busy}>
              {busy ? "Menghitung…" : "Lanjut"}
            </Button>
          </BottomAction>
        </motion.section>
      )}

      {step === "peran" && (
        <motion.section key="peran" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.24 }}>
          <AiBubble>
            Usulan pembagian untuk <strong>{total}</strong> siswa. Ubah dengan + atau −; sisanya menjadi peserta.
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
                  className="flex items-center gap-3 rounded-xl border bg-card p-4"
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
                      <Button variant="ghost" size="icon" className="size-11" aria-label={`Kurangi ${r.name}`} onClick={() => adjust(e.role_id, -1)}>
                        <Minus className="size-5" />
                      </Button>
                      <span className="w-8 text-center text-2xl font-semibold">
                        <CountUp value={e.count} />
                      </span>
                      <Button variant="ghost" size="icon" className="size-11" aria-label={`Tambah ${r.name}`} onClick={() => adjust(e.role_id, 1)}>
                        <Plus className="size-5" />
                      </Button>
                    </div>
                  )}
                </motion.li>
              );
            })}
          </ul>
          <button type="button" onClick={() => setStep("jumlah")} className="mt-4 min-h-11 text-[15px] font-medium text-primary underline underline-offset-2">
            Ubah jumlah siswa
          </button>
          {error && <div className="mt-4"><FormError message={error} /></div>}
          <BottomAction>
            <Button className="w-full" onClick={savePlan} disabled={busy}>
              {busy ? "Menyimpan…" : "Lanjut ke nama siswa"}
            </Button>
          </BottomAction>
        </motion.section>
      )}

      {step === "nama" && (
        <motion.section key="nama" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.24 }}>
          <AiBubble>Tempel daftar nama, satu nama per baris. Peran akan dibagi otomatis dan bisa ditukar nanti.</AiBubble>
          <label className="mt-5 flex flex-col gap-2">
            <span className="flex justify-between font-medium">
              Daftar nama
              <span className={cn("font-normal", nameList.length === total ? "text-leaf" : "text-muted-foreground")}>
                {nameList.length}/{total} nama
              </span>
            </span>
            <textarea
              value={names}
              onChange={(e) => setNames(e.target.value)}
              rows={10}
              placeholder={"Rina\nBujang\nUpiak"}
              className="rounded-lg border-[1.5px] border-input bg-card p-4 text-[17px] leading-8"
            />
          </label>
          <button type="button" onClick={() => setStep("peran")} className="mt-3 min-h-11 text-[15px] font-medium text-primary underline underline-offset-2">
            Kembali ke peran
          </button>
          {error && <div className="mt-4"><FormError message={error} /></div>}
          <BottomAction>
            <Button className="w-full" onClick={assign} disabled={busy || nameList.length !== total}>
              {busy ? "Membagi…" : "Bagi peran"}
            </Button>
          </BottomAction>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
