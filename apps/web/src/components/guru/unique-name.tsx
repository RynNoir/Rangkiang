"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Check, Pencil, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { api } from "@/lib/client-api";

type Fields = {
  eventSlug: string;
  level: string;
  uniqueness: string;
  onUniqueness: (v: string) => void;
  name: string;
  onName: (v: string) => void;
};

type Suggestion = { names: [string, string]; origin: "ai" | "kode"; references: { name: string; publisher: string; url: string }[] };

/** Guru menulis keunikan acara, sistem mengusulkan DUA nama; guru memakai salah satu, menolak keduanya, atau menulis sendiri. */
export function UniqueNameFields({ eventSlug, level, uniqueness, onUniqueness, name, onName }: Fields) {
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const previous = useRef(name); // nama sebelum rekomendasi dipakai; dikembalikan saat guru menolak
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function suggest() {
    if (!picked) previous.current = name;
    setBusy(true);
    setError(null);
    try {
      setSuggestion(await api<Suggestion>("/api/events/name", { method: "POST", body: { eventSlug, level, uniqueness } }));
      setPicked(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <label htmlFor="keunikan" className="font-medium">
          Apa keunikan acara ini? <span className="font-normal text-muted-foreground">(opsional)</span>
        </label>
        <textarea
          id="keunikan"
          value={uniqueness}
          onChange={(e) => onUniqueness(e.target.value)}
          maxLength={300}
          rows={3}
          placeholder="Contoh: syukuran panen padi kelas 8, digabung dengan pentas seni sekolah"
          className="rounded-lg border-[1.5px] border-input bg-card px-4 py-3"
        />
        <Button type="button" variant="outline" size="sm" className="self-start" onClick={suggest} disabled={busy || uniqueness.trim().length < 3}>
          <Sparkles className="size-4 text-primary" aria-hidden="true" />
          {busy ? "Mencari nama…" : suggestion ? "Cari lagi" : "Rekomendasikan 2 nama"}
        </Button>
        <FormError message={error ?? undefined} />
      </div>

      {suggestion && (
        <section aria-live="polite" aria-label="Rekomendasi nama" className="flex flex-col gap-3 rounded-xl border border-peach bg-peach/40 p-4">
          <p className="flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
            {suggestion.origin === "ai" && <Sparkles className="size-3.5" aria-hidden="true" />}
            {suggestion.origin === "ai" ? "Rekomendasi AI, terinspirasi nama acara nyata di internet" : "Rekomendasi dari templat (AI tidak tersedia)"}
          </p>
          <ul className="flex flex-col gap-2">
            {suggestion.names.map((n) => (
              <li key={n} className="flex items-center justify-between gap-3 rounded-lg bg-card p-3 shadow-soft">
                <span className="font-medium">{n}</span>
                <Button
                  type="button"
                  size="sm"
                  variant={picked === n ? "primary" : "outline"}
                  className="shrink-0"
                  aria-pressed={picked === n}
                  onClick={() => {
                    onName(n);
                    setPicked(n);
                  }}
                >
                  {picked === n ? <><Check className="size-4" aria-hidden="true" /> Dipakai</> : "Pakai"}
                </Button>
              </li>
            ))}
          </ul>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => {
              if (picked) onName(previous.current);
              setSuggestion(null);
              setPicked(null);
            }}
          >
            <X className="size-4" aria-hidden="true" /> Tolak keduanya
          </Button>
          {suggestion.references.length > 0 && (
            <div className="text-[13px] text-muted-foreground">
              <p className="font-medium">Referensi nama dari internet:</p>
              <ul className="mt-1 flex flex-col gap-0.5">
                {suggestion.references.map((r) => (
                  <li key={r.url}>
                    <a href={r.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-primary">
                      {r.name}
                    </a>{" "}
                    · {r.publisher}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor="nama-kegiatan" className="font-medium">
          Nama kegiatan
        </label>
        <input
          id="nama-kegiatan"
          value={name}
          onChange={(e) => {
            onName(e.target.value);
            previous.current = e.target.value;
            setPicked(null);
          }}
          required
          minLength={3}
          maxLength={120}
          className="min-h-13 rounded-lg border-[1.5px] border-input bg-card px-4"
        />
        <p className="text-[13px] text-muted-foreground">Nama selalu bisa kamu ubah, juga setelah acara dibuat.</p>
      </div>
    </>
  );
}

/** Judul kelas dengan tombol ubah: nama dan keunikan bisa diedit kapan saja. */
export function ClassNameEditor({ classId, eventSlug, level, name, uniqueness }: { classId: string; eventSlug: string; level: string; name: string; uniqueness: string | null }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(name);
  const [draftUnique, setDraftUnique] = useState(uniqueness ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`/api/classes/${classId}`, { method: "PATCH", body: { name: draftName, uniqueness: draftUnique } });
      setEditing(false);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!editing) {
    return (
      <div>
        <div className="flex items-start gap-2">
          <h1 className="text-[22px] leading-tight font-semibold">{name}</h1>
          <button
            type="button"
            onClick={() => {
              setDraftName(name);
              setDraftUnique(uniqueness ?? "");
              setEditing(true);
            }}
            aria-label="Ubah nama kegiatan"
            className="grid size-9 shrink-0 place-items-center rounded-full text-primary hover:bg-peach"
          >
            <Pencil className="size-4" aria-hidden="true" />
          </button>
        </div>
        {uniqueness && <p className="mt-1 text-[15px] text-muted-foreground">Keunikan: {uniqueness}</p>}
      </div>
    );
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-soft">
      <UniqueNameFields eventSlug={eventSlug} level={level} uniqueness={draftUnique} onUniqueness={setDraftUnique} name={draftName} onName={setDraftName} />
      <FormError message={error ?? undefined} />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={busy}>
          {busy ? "Menyimpan…" : "Simpan"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)} disabled={busy}>
          Batal
        </Button>
      </div>
    </form>
  );
}
