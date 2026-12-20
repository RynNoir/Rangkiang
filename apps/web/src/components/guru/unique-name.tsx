"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pencil, Sparkles } from "lucide-react";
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

/** Guru menulis keunikan acara, AI mengusulkan nama; nama selalu bisa diubah tangan. */
export function UniqueNameFields({ eventSlug, level, uniqueness, onUniqueness, name, onName }: Fields) {
  const [origin, setOrigin] = useState<"ai" | "kode" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function suggest() {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ name: string; origin: "ai" | "kode" }>("/api/events/name", { method: "POST", body: { eventSlug, level, uniqueness } });
      onName(r.name);
      setOrigin(r.origin);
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
          {busy ? "Membuat nama…" : "Buatkan nama unik"}
        </Button>
        <FormError message={error ?? undefined} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="nama-kegiatan" className="font-medium">
          Nama kegiatan
        </label>
        <input
          id="nama-kegiatan"
          value={name}
          onChange={(e) => {
            onName(e.target.value);
            setOrigin(null);
          }}
          required
          minLength={3}
          maxLength={120}
          className="min-h-13 rounded-lg border-[1.5px] border-input bg-card px-4"
        />
        {origin && (
          <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground" aria-live="polite">
            {origin === "ai" && <Sparkles className="size-3.5" aria-hidden="true" />}
            {origin === "ai" ? "Usulan AI. Ubah sesukamu sebelum disimpan." : "Nama dari templat. Ubah sesukamu sebelum disimpan."}
          </p>
        )}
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
