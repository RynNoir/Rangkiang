"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Mic, RotateCcw, Send, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import type { TurnScore } from "@/lib/scoring";

export type RecordingResult = {
  recordingId: string;
  aiStatus: "dinilai" | "menunggu" | "gagal";
  transcript: string | null;
  result: TurnScore | null;
};

const MAX_SECONDS = 90;
const MAX_BYTES = 2 * 1024 * 1024;
const TYPES = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4", "audio/webm"];

/** Rekam satu giliran dengan mikrofon, dengarkan ulang, lalu kirim ke guru. */
export function Recorder({ studentId, turnId, onDone }: { studentId: string; turnId: string; onDone: (r: RecordingResult) => void }) {
  const [state, setState] = useState<"idle" | "recording" | "ready" | "sending">("idle");
  const [seconds, setSeconds] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
    recorder.current?.stream.getTracks().forEach((t) => t.stop());
  }, []);
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  async function start() {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      return setError("Browser ini belum bisa merekam. Pakai Chrome, Firefox, atau Safari terbaru, atau pilih Ketik.");
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return setError("Izinkan akses mikrofon di browser, lalu coba lagi.");
    }
    const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (timer.current) clearInterval(timer.current);
      const b = new Blob(chunks, { type: rec.mimeType || mimeType || "audio/webm" });
      setBlob(b);
      setUrl(URL.createObjectURL(b));
      setState("ready");
    };
    recorder.current = rec;
    rec.start();
    setSeconds(0);
    setState("recording");
    timer.current = setInterval(() => {
      setSeconds((s) => {
        if (s + 1 >= MAX_SECONDS && rec.state === "recording") rec.stop();
        return s + 1;
      });
    }, 1000);
  }

  function reset() {
    setBlob(null);
    setUrl(null);
    setState("idle");
  }

  async function send() {
    if (!blob) return;
    if (blob.size > MAX_BYTES) return setError("Rekaman terlalu panjang (lebih dari 2 MB). Rekam ulang lebih singkat.");
    setState("sending");
    setError(null);
    const ext = blob.type.includes("ogg") ? "ogg" : blob.type.includes("mp4") ? "m4a" : "webm";
    const form = new FormData();
    form.append("studentId", studentId);
    form.append("turnId", turnId);
    form.append("audio", new File([blob], `rekaman.${ext}`, { type: blob.type.split(";")[0] }));
    try {
      const res = await fetch("/api/recordings", { method: "POST", body: form });
      const json = (await res.json().catch(() => null)) as { success: boolean; data?: RecordingResult; error?: { message: string } } | null;
      if (!res.ok || !json?.success || !json.data) throw new Error(json?.error?.message ?? `Gagal mengirim (${res.status}).`);
      reset();
      onDone(json.data);
    } catch (err) {
      setError(err instanceof TypeError ? "Tidak tersambung ke server. Periksa koneksi lalu coba lagi." : (err as Error).message);
      setState("ready");
    }
  }

  const mmss = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border bg-card p-5 shadow-soft">
      {state === "idle" && (
        <>
          <button
            type="button"
            onClick={start}
            className="grid size-20 place-items-center rounded-full bg-fab text-white shadow-glow transition-transform hover:-translate-y-0.5 active:scale-95"
            aria-label="Mulai merekam"
          >
            <Mic className="size-9" aria-hidden="true" />
          </button>
          <p className="text-center text-[15px] text-muted-foreground">Ketuk untuk merekam giliranmu (maks. {MAX_SECONDS} detik).</p>
        </>
      )}

      {state === "recording" && (
        <>
          <div className="flex items-center gap-3" role="status" aria-live="polite">
            <motion.span className="size-3 rounded-full bg-destructive" animate={{ opacity: [1, 0.3, 1] }} transition={{ repeat: Infinity, duration: 1.2 }} />
            <span className="font-mono text-3xl font-semibold tabular-nums">{mmss}</span>
          </div>
          <Button variant="ink" onClick={() => recorder.current?.stop()}>
            <Square className="size-4 fill-current" aria-hidden="true" /> Selesai merekam
          </Button>
        </>
      )}

      {(state === "ready" || state === "sending") && url && (
        <>
          <audio controls src={url} className="w-full" />
          <div className="flex w-full gap-3">
            <Button variant="outline" className="flex-1" onClick={reset} disabled={state === "sending"}>
              <RotateCcw className="size-4" aria-hidden="true" /> Rekam ulang
            </Button>
            <Button className="flex-1" onClick={send} disabled={state === "sending"}>
              {state === "sending" ? "Mengirim…" : "Kirim ke guru"}
              {state !== "sending" && <Send className="size-4" aria-hidden="true" />}
            </Button>
          </div>
        </>
      )}
      <FormError message={error ?? undefined} />
    </div>
  );
}
