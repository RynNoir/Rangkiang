"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, SendHorizontal, Sparkles } from "lucide-react";
import { Stagger, StaggerItem } from "@/components/motion";
import { FormError } from "@/components/ui/form-error";
import { BENTO, FLOAT } from "@/components/guru/knowledge";
import { api } from "@/lib/client-api";

type Found = { slug: string; name: string; tagline: string; region: string; simulation: boolean; levels: string };
type Result = { kind: "match" | "suggest" | "reject"; message: string; origin: "ai" | "kode"; events: Found[] };

/** Guru mengetik acara yang ingin dibuat; sistem mencocokkan dengan data acara sekolah. */
export function EventFinder() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      setResult(await api<Result>("/api/events/match", { method: "POST", body: { query } }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-8">
      <h2 id="pilih-acara" className="scroll-mt-20 text-lg font-semibold">
        Acara apa yang akan diadakan?
      </h2>
      <form onSubmit={submit} className="mt-3 flex items-center gap-2 rounded-full border bg-card p-1.5 pl-5 shadow-soft focus-within:border-primary">
        <label htmlFor="cari-acara" className="sr-only">
          Tulis acara yang ingin dibuat
        </label>
        <input
          id="cari-acara"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          maxLength={200}
          autoComplete="off"
          placeholder="Contoh: saya ingin membuat acara makan bajamba"
          className="min-h-11 min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-muted-foreground"
        />
        <button
          type="submit"
          disabled={busy || query.trim().length < 3}
          aria-label="Cari acara"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-fab text-white shadow-glow transition-transform active:scale-95 disabled:opacity-50"
        >
          <SendHorizontal className="size-5" aria-hidden="true" />
        </button>
      </form>
      <FormError message={error ?? undefined} />

      {busy && (
        <div className="mt-4 h-28 rounded-xl bg-muted motion-safe:animate-pulse" role="status" aria-label="Mencari acara" />
      )}

      {!busy && result && (
        <div className="mt-4" aria-live="polite">
          <p className={result.kind === "match" ? "text-[15px]" : "rounded-xl bg-warning-soft p-4 text-[15px]"}>
            {result.origin === "ai" && <Sparkles className="mr-1.5 inline size-4 text-primary" aria-hidden="true" />}
            {result.message}
          </p>
          {result.events.length > 0 && (
            <>
              {result.kind !== "match" && <p className="mt-4 text-sm font-medium text-muted-foreground">Acara yang tersedia dan mirip:</p>}
              <Stagger className="mt-3 grid gap-5 sm:grid-cols-2">
                {result.events.map((e) => (
                  <StaggerItem key={e.slug} className="h-full">
                    <Link href={`/acara/${e.slug}`} className={`group flex h-full flex-col ${BENTO} focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none`}>
                      <dl className={`grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm ${FLOAT}`}>
                        <dt className="text-muted-foreground">Jenjang</dt>
                        <dd className="font-medium">{e.levels}</dd>
                        <dt className="text-muted-foreground">Daerah</dt>
                        <dd className="font-medium">{e.region}</dd>
                      </dl>
                      <div className="mt-auto flex items-end justify-between gap-3 px-3 pt-4 pb-2">
                        <div>
                          <h3 className="text-xl font-semibold">
                            {e.name}
                            {e.simulation && <span className="ml-2 align-middle text-[13px] font-medium text-muted-foreground">(simulasi)</span>}
                          </h3>
                          <p className="mt-0.5 text-[15px] text-muted-foreground">{e.tagline}</p>
                        </div>
                        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-fab text-white shadow-glow transition-transform group-hover:rotate-45">
                          <ArrowUpRight className="size-5" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  </StaggerItem>
                ))}
              </Stagger>
            </>
          )}
        </div>
      )}
    </section>
  );
}
