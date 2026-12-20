"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { BookOpen, ListOrdered, Mic, MicOff, Package, Sparkles, Users, type LucideIcon } from "lucide-react";
import { RangkiangMark } from "@/components/brand";
import { NeedsConfirm } from "@/components/labels";
import type { EventData } from "@/lib/events";
import type { Knowledge } from "@/lib/ai/knowledge";

/** Kartu luar bento: putih ke abu sangat muda, sudut besar, bayangan lebar. */
export const BENTO =
  "rounded-[28px] border border-white bg-linear-to-b from-white to-[#f3f2ef] p-3 shadow-bento transition-[transform,box-shadow] duration-200 motion-safe:hover:-translate-y-1 hover:shadow-bento-hover";
/** Panel putih yang "melayang" di dalam kartu bento. */
export const FLOAT = "rounded-[20px] border border-white bg-card p-4 shadow-float";

function Caption({ icon: Icon, title, desc }: { icon: LucideIcon; title: string; desc: string }) {
  return (
    <div className="px-3 pt-4 pb-2">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Icon className="size-5 text-primary" aria-hidden="true" />
        {title}
      </h2>
      <p className="mt-0.5 text-[15px] text-muted-foreground">{desc}</p>
    </div>
  );
}

function Card({ title, desc, icon, index, onShown, className = "", children }: { title: string; desc: string; icon: LucideIcon; index: number; onShown: () => void; className?: string; children: React.ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 + index * 0.4 }}
      onAnimationComplete={onShown}
      className={className}
    >
      {/* div dalam: transform motion inline tidak menimpa efek angkat saat hover */}
      <div className={`flex h-full flex-col ${BENTO}`}>
        <div className={`flex-1 ${FLOAT}`}>{children}</div>
        <Caption icon={icon} title={title} desc={desc} />
      </div>
    </motion.section>
  );
}

export function MeaningCard({ knowledge }: { knowledge: Knowledge | null }) {
  return (
    <section className={`mt-5 ${BENTO}`} aria-busy={!knowledge}>
      <div className={FLOAT}>
      {knowledge ? (
        <>
          <p>{knowledge.meaning}</p>
          <p className="mt-3 flex items-center gap-1.5 text-[13px] text-muted-foreground">
            {knowledge.origin === "ai" ? (
              <>
                <Sparkles className="size-3.5" aria-hidden="true" /> Diringkas AI dari catatan acara di bawah.
              </>
            ) : (
              "Dari catatan acara (ringkasan AI belum tersedia)."
            )}
          </p>
        </>
      ) : (
        <div className="flex flex-col gap-2 motion-safe:animate-pulse" role="status">
          <span className="text-sm text-muted-foreground">Menyusun pengetahuan acara…</span>
          <div className="h-4 rounded bg-muted" />
          <div className="h-4 w-4/5 rounded bg-muted" />
        </div>
      )}
      </div>
      <Caption icon={Sparkles} title="Makna acara" desc="Ringkasan singkat tentang acara ini." />
    </section>
  );
}

export function KnowledgeCards({ event }: { event: EventData }) {
  const [shown, setShown] = useState(0);
  // Kartu pengetahuan tidak menampilkan sumber (keputusan tim 19 Des 2026); naskah per giliran menampilkan arti dan sumbernya (20 Des 2026).
  const total = 4;
  const done = () => setShown((n) => Math.min(total, n + 1));
  const role = (id: string) => event.roles.find((r) => r.id === id)?.name ?? id;

  return (
    <div className="mt-5 grid gap-5 md:grid-cols-2 md:items-start">
      <div className="flex items-center gap-3 text-sm text-muted-foreground md:col-span-2" aria-live="polite">
        <RangkiangMark fill={shown / total} className="h-12 w-9" />
        {shown < total ? `Mengisi lumbung pengetahuan… ${shown}/${total}` : "Lumbung pengetahuan terisi."}
      </div>

      <Card title="Pelaksanaan" desc="Urutan tahap acara dari awal sampai akhir." icon={ListOrdered} index={0} onShown={done} className="md:col-span-2">
        <ol className="flex flex-col gap-4">
          {event.stages.map((s, i) => (
            <li key={s.id} className="grid grid-cols-[1.75rem_1fr] gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{i + 1}</span>
              <div>
                <p className="font-medium">{s.name}</p>
                <p className="text-[15px] text-muted-foreground">{s.description}</p>
                {s.speakers.length > 0 && <p className="mt-1 text-sm">Berbicara: {s.speakers.map(role).join(", ")}</p>}
                {!s.confirmed && <NeedsConfirm className="mt-1" />}
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <Card title="Peran" desc="Siapa saja yang terlibat dan tugasnya." icon={Users} index={1} onShown={done}>
        <ul className="divide-y">
          {event.roles.map((r) => (
            <li key={r.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-center gap-2">
                {r.speaks ? <Mic className="size-4 text-primary" aria-label="Berbicara" /> : <MicOff className="size-4 text-muted-foreground" aria-label="Tidak berbicara" />}
                <span className="font-medium">{r.name}</span>
                {r.required && <span className="text-[13px] text-muted-foreground">wajib</span>}
              </div>
              <p className="text-[15px] text-muted-foreground">{r.task}</p>
              {!r.confirmed && <NeedsConfirm className="mt-1" />}
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Perlengkapan" desc="Benda yang dibawa atau disiapkan." icon={Package} index={2} onShown={done}>
        <ul className="flex flex-col gap-3">
          {event.items.map((it) => (
            <li key={it.id}>
              <p className="font-medium">{it.name}</p>
              <p className="text-[15px] text-muted-foreground">{it.description}</p>
              {!it.confirmed && <NeedsConfirm className="mt-1" />}
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Kato sambah & petatah-petitih kunci" desc="Bagian naskah yang dilatih siswa." icon={BookOpen} index={3} onShown={done} className="md:col-span-2">
        <ul className="flex flex-col gap-2">
          {event.units.map((u) => (
            <li key={u.id} className="flex items-center justify-between gap-3 rounded-lg bg-peach/60 px-3 py-2">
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
            </li>
          ))}
        </ul>
      </Card>

    </div>
  );
}
