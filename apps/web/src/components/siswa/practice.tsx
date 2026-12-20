"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BookOpenText, Check, Eye, EyeOff, Keyboard, Mic, RotateCcw } from "lucide-react";
import { Estimate, StatusBadge, TurnNoteView } from "@/components/labels";
import { MissingHighlight } from "@/components/missing-highlight";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { Recorder, type RecordingResult } from "@/components/siswa/recorder";
import { api } from "@/lib/client-api";
import type { TurnNote } from "@/lib/events";
import type { TurnScore } from "@/lib/scoring";
import { cn } from "@/lib/utils";

type T = { id: string; role_id: string; speaker_label: string; text: string; note: string | null } & TurnNote;

/**
 * Main peran berteks (PRD §7, disederhanakan): pihak lawan selalu diambil dari naskah, siswa mengetik gilirannya,
 * dan kode menilai kesesuaian kalimat.
 */
export function Practice({
  studentId,
  roleId,
  otherRoleName,
  turns,
  best: initialBest,
}: {
  studentId: string;
  roleId: string;
  otherRoleName: string;
  turns: T[];
  best: Record<string, number | null>;
}) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [showText, setShowText] = useState(true);
  const [input, setInput] = useState("");
  const [result, setResult] = useState<TurnScore | null>(null);
  const [mode, setMode] = useState<"rekam" | "ketik">("rekam");
  const [heard, setHeard] = useState<string | null>(null);
  const [pending, setPending] = useState<RecordingResult | null>(null);
  const [best, setBest] = useState(initialBest);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const done = index >= turns.length;
  const current = turns[index];
  const mine = current?.role_id === roleId;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [index, result]);

  async function check() {
    setBusy(true);
    setError(null);
    try {
      const r = await api<TurnScore>("/api/practice/turn", { method: "POST", body: { studentId, turnId: current.id, text: input } });
      setResult(r);
      setBest((b) => ({ ...b, [current.id]: Math.max(b[current.id] ?? 0, r.score) }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function recorded(r: RecordingResult) {
    if (r.result) {
      const score = r.result.score;
      setResult(r.result);
      setHeard(r.transcript);
      setBest((b) => ({ ...b, [current.id]: Math.max(b[current.id] ?? 0, score) }));
    } else {
      setPending(r);
    }
  }

  function next() {
    setResult(null);
    setHeard(null);
    setPending(null);
    setInput("");
    setIndex((i) => i + 1);
  }

  const myTurns = turns.filter((t) => t.role_id === roleId);

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-muted-foreground">
          {done ? "Selesai" : `Giliran ${index + 1} dari ${turns.length}`}
        </span>
        <button
          type="button"
          onClick={() => setShowText((v) => !v)}
          aria-pressed={showText}
          className="flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[15px] font-medium text-primary hover:bg-muted"
        >
          {showText ? <Eye className="size-4" aria-hidden="true" /> : <EyeOff className="size-4" aria-hidden="true" />}
          {showText ? "Teks terlihat" : "Tanpa teks"}
        </button>
      </div>

      <ol className="mt-3 flex flex-col gap-3" aria-live="polite">
        {turns.slice(0, Math.min(index + 1, turns.length)).map((t, i) => {
          const isMine = t.role_id === roleId;
          const isCurrent = i === index;
          const hidden = isMine && isCurrent && !showText && !result;
          return (
            <motion.li
              key={t.id}
              initial={{ opacity: 0, x: isMine ? 24 : -24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.28 }}
              className={cn("max-w-[92%] rounded-2xl p-4", isMine ? "self-end rounded-tr-sm bg-highlight" : "self-start rounded-tl-sm border bg-card")}
            >
              <p className="mb-1 flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
                {isMine ? "Kamu" : <><BookOpenText className="size-3.5" aria-hidden="true" /> {otherRoleName} · dibacakan dari naskah</>}
                {isMine && best[t.id] != null && !isCurrent && <span className="ml-auto tabular-nums">skor terbaik {best[t.id]}</span>}
              </p>
              {hidden ? (
                <p className="text-[17px] text-muted-foreground italic">Ucapkan giliranmu tanpa melihat teks.</p>
              ) : (
                <>
                  <p className="text-lg leading-8 whitespace-pre-line">
                    {isMine && isCurrent && result ? <MissingHighlight text={t.text} missing={result.missing} /> : t.text}
                  </p>
                  <TurnNoteView note={t} />
                </>
              )}
            </motion.li>
          );
        })}
      </ol>

      {!done && !mine && (
        <div className="mt-4">
          <Button className="w-full" onClick={next}>
            Lanjut
          </Button>
        </div>
      )}

      {!done && mine && !result && !pending && (
        <div className="mt-4 flex flex-col gap-3">
          <div className="relative grid grid-cols-2 rounded-full bg-peach p-1" role="radiogroup" aria-label="Cara menjawab">
            {([
              ["rekam", "Rekam suara", Mic],
              ["ketik", "Ketik", Keyboard],
            ] as const).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={mode === id}
                onClick={() => setMode(id)}
                className={cn("relative flex min-h-11 items-center justify-center gap-2 rounded-full text-[15px] font-medium", mode === id ? "text-primary-foreground" : "text-primary")}
              >
                {mode === id && <motion.span layoutId="answer-mode" className="absolute inset-0 rounded-full bg-primary shadow-[0_6px_16px_-6px_rgb(201_71_14/0.6)]" transition={{ duration: 0.25 }} />}
                <Icon className="relative size-4" aria-hidden="true" />
                <span className="relative">{label}</span>
              </button>
            ))}
          </div>
          {mode === "rekam" ? (
            <Recorder key={current.id} studentId={studentId} turnId={current.id} onDone={recorded} />
          ) : (
            <>
              <label className="flex flex-col gap-2">
                <span className="font-medium">Ketik giliranmu</span>
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  rows={5}
                  className="rounded-xl border-[1.5px] border-input bg-card p-3 text-[17px] leading-7"
                  autoCapitalize="sentences"
                />
              </label>
              <FormError message={error ?? undefined} />
              <Button className="w-full" onClick={check} disabled={busy || input.trim().length === 0}>
                {busy ? "Menilai…" : "Periksa"}
              </Button>
            </>
          )}
        </div>
      )}

      {pending && !done && (
        <motion.section initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mt-4 rounded-2xl border bg-card p-5 shadow-soft">
          <p className="flex items-center gap-2 font-semibold text-leaf">
            <Check className="size-5" aria-hidden="true" /> Rekaman terkirim ke guru
          </p>
          <p className="mt-2 text-[15px]">
            {pending.aiStatus === "gagal"
              ? "AI belum bisa menyalin rekaman ini. Guru akan menilai dengan mendengarkan."
              : "Penilaian AI belum aktif. Guru akan mendengarkan dan menilai rekamanmu."}
          </p>
          <div className="mt-4 flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setPending(null)}>
              <RotateCcw className="size-4" aria-hidden="true" /> Rekam lagi
            </Button>
            <Button className="flex-1" onClick={next}>
              Lanjut
            </Button>
          </div>
        </motion.section>
      )}

      <AnimatePresence>
        {result && !done && (
          <motion.section
            key="sheet"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="mt-4 rounded-2xl border bg-card p-5"
          >
            <div className="flex items-center justify-between">
              <motion.div initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 18 }}>
                <StatusBadge status={result.status} />
              </motion.div>
              <span className="text-3xl font-semibold tabular-nums">{result.score}</span>
            </div>
            <p className="mt-2 text-[15px]">Kesesuaian kalimatmu dengan naskah{heard !== null ? " (dari rekaman, dinilai AI)" : ""}.</p>
            {heard !== null && (
              <p className="mt-2 rounded-lg bg-muted p-3 text-[15px]">
                <span className="block text-[13px] font-medium text-muted-foreground">Yang terdengar</span>
                {heard || "(tidak ada ucapan terdengar)"}
              </p>
            )}
            {result.missing.length > 0 && (
              <p className="mt-2 text-[15px]">
                Kata terlewat:{" "}
                {result.missing.slice(0, 12).map((w, i) => (
                  <motion.span
                    key={`${w}-${i}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.1 + i * 0.08 }}
                    className="mr-1 inline-block rounded bg-destructive-soft px-1 text-destructive"
                  >
                    {w}
                  </motion.span>
                ))}
                {result.missing.length > 12 && `+${result.missing.length - 12} lagi`}
              </p>
            )}
            <Estimate />
            <div className="mt-4 flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => { setResult(null); setHeard(null); }}>
                <RotateCcw className="size-4" aria-hidden="true" /> Ulangi
              </Button>
              <Button className="flex-1" onClick={next}>
                Lanjut
              </Button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {done && (
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-2xl border bg-card p-5">
          <h3 className="text-lg font-semibold">Ringkasan latihan</h3>
          <ul className="mt-3 flex flex-col gap-2">
            {myTurns.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 text-[15px]">
                <span className="truncate">{t.text.slice(0, 48)}…</span>
                <span className="tabular-nums font-medium">{best[t.id] ?? "–"}</span>
              </li>
            ))}
          </ul>
          <Estimate />
          <Button
            variant="outline"
            className="mt-4 w-full"
            onClick={() => {
              setIndex(0);
              router.refresh();
            }}
          >
            <RotateCcw className="size-4" aria-hidden="true" /> Ulangi dari awal
          </Button>
        </motion.section>
      )}
      <div ref={endRef} />
    </div>
  );
}
