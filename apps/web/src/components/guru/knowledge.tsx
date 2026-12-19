"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { Mic, MicOff, Sparkles } from "lucide-react";
import { RangkiangMark } from "@/components/brand";
import { NeedsConfirm, SourceRef } from "@/components/labels";
import type { EventData, Source } from "@/lib/events";
import type { Knowledge } from "@/lib/ai/knowledge";

function Card({ title, index, onShown, children }: { title: string; index: number; onShown: () => void; children: React.ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 + index * 0.4 }}
      onAnimationComplete={onShown}
      className="rounded-xl border bg-card p-5"
    >
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-3">{children}</div>
    </motion.section>
  );
}

export function MeaningCard({ knowledge }: { knowledge: Knowledge | null }) {
  return (
    <section className="mt-5 rounded-xl border bg-card p-5" aria-busy={!knowledge}>
      <h2 className="text-lg font-semibold">Makna acara</h2>
      {knowledge ? (
        <>
          <p className="mt-2">{knowledge.meaning}</p>
          <p className="mt-3 flex items-center gap-1.5 text-[13px] text-muted-foreground">
            {knowledge.origin === "ai" ? (
              <>
                <Sparkles className="size-3.5" aria-hidden="true" /> Diringkas AI dari catatan bersumber di bawah.
              </>
            ) : (
              "Dari catatan bersumber (ringkasan AI belum tersedia)."
            )}
          </p>
        </>
      ) : (
        <div className="mt-3 flex flex-col gap-2 motion-safe:animate-pulse" role="status">
          <span className="text-sm text-muted-foreground">Menyusun pengetahuan dari sumber…</span>
          <div className="h-4 rounded bg-muted" />
          <div className="h-4 w-4/5 rounded bg-muted" />
        </div>
      )}
    </section>
  );
}

export function KnowledgeCards({ event, sources }: { event: EventData; sources: Source[] }) {
  const [shown, setShown] = useState(0);
  const total = 5;
  const done = () => setShown((n) => Math.min(total, n + 1));
  const src = (id: string | null) => sources.find((s) => s.id === id);
  const role = (id: string) => event.roles.find((r) => r.id === id)?.name ?? id;

  return (
    <div className="mt-4 flex flex-col gap-4">
      <div className="flex items-center gap-3 text-sm text-muted-foreground" aria-live="polite">
        <RangkiangMark fill={shown / total} className="h-12 w-9" />
        {shown < total ? `Mengisi lumbung pengetahuan… ${shown}/${total}` : "Lumbung pengetahuan terisi."}
      </div>

      <Card title="Pelaksanaan" index={0} onShown={done}>
        <ol className="flex flex-col gap-4">
          {event.stages.map((s, i) => (
            <li key={s.id} className="grid grid-cols-[1.75rem_1fr] gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-muted text-sm font-semibold">{i + 1}</span>
              <div>
                <p className="font-medium">{s.name}</p>
                <p className="text-[15px] text-muted-foreground">{s.description}</p>
                {s.speakers.length > 0 && <p className="mt-1 text-sm">Berbicara: {s.speakers.map(role).join(", ")}</p>}
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  {s.source_id && <SourceRef source={src(s.source_id)} page={s.ref} />}
                  {!s.confirmed && <NeedsConfirm />}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <Card title="Peran" index={1} onShown={done}>
        <ul className="divide-y">
          {event.roles.map((r) => (
            <li key={r.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-center gap-2">
                {r.speaks ? <Mic className="size-4 text-primary" aria-label="Berbicara" /> : <MicOff className="size-4 text-muted-foreground" aria-label="Tidak berbicara" />}
                <span className="font-medium">{r.name}</span>
                {r.required && <span className="text-[13px] text-muted-foreground">wajib</span>}
              </div>
              <p className="text-[15px] text-muted-foreground">{r.task}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {r.source_id && <SourceRef source={src(r.source_id)} page={r.ref} />}
                {!r.confirmed && <NeedsConfirm />}
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Perlengkapan" index={2} onShown={done}>
        <ul className="flex flex-col gap-3">
          {event.items.map((it) => (
            <li key={it.id}>
              <p className="font-medium">{it.name}</p>
              <p className="text-[15px] text-muted-foreground">{it.description}</p>
              <div className="flex flex-wrap items-center gap-2">
                <SourceRef source={src(it.source_id)} page={it.ref} />
                {!it.confirmed && <NeedsConfirm />}
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Kato sambah & petatah-petitih kunci" index={3} onShown={done}>
        <ul className="flex flex-col gap-2">
          {event.units.map((u) => (
            <li key={u.id} className="flex items-center justify-between gap-3 rounded-lg bg-muted px-3 py-2">
              <span className="font-medium">{u.name}</span>
              <span className="text-sm text-muted-foreground">{u.status === "ready" ? `${u.turns.length} giliran` : "Segera"}</span>
            </li>
          ))}
        </ul>
        <ul className="mt-4 flex flex-col gap-3">
          {event.expressions.map((x) => (
            <li key={x.id}>
              <p className="rounded bg-highlight px-1.5 py-0.5 text-lg leading-snug font-medium">{x.text}</p>
              <p className="mt-1 text-[15px]">
                <span className="text-[13px] font-medium text-muted-foreground">Arti bebas{x.meaning_origin === "ai" ? " (AI)" : ""}: </span>
                {x.meaning_id}
              </p>
              <SourceRef source={src(x.source_id)} page={x.page} />
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Sumber" index={4} onShown={done}>
        <ul className="flex flex-col gap-4">
          {sources.map((s) => (
            <li key={s.id}>
              <p className="font-medium">{s.title}</p>
              <p className="text-[15px] text-muted-foreground">
                {s.authors} ({s.year ?? "t.t."}). {s.region}.
              </p>
              <p className="text-[13px] text-muted-foreground">
                {s.status === "dipakai" ? "Dipakai" : "Kandidat"} · {event.validation.status === "divalidasi" ? "Divalidasi" : "Belum divalidasi juru sambah"} · {s.license}
              </p>
              {s.url && (
                <a href={s.url} target="_blank" rel="noreferrer" className="text-sm font-medium text-primary underline underline-offset-2">
                  Buka sumber
                </a>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
