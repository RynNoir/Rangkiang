"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BottomAction } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { UniqueNameFields } from "@/components/guru/unique-name";
import { api } from "@/lib/client-api";
import { CLASS_LEVELS, type ClassLevel } from "@/lib/labels";
import { cn } from "@/lib/utils";

/** PRD §2.3: satu layar. Isian keunikan (opsional) ditambah atas permintaan tim untuk nama acara yang unik. */
export function CreateClassForm({ slug, eventName, simulation, levels }: { slug: string; eventName: string; simulation: boolean; levels: string[] }) {
  const router = useRouter();
  const options = CLASS_LEVELS.filter((l) => levels.includes(l.group));
  const [level, setLevel] = useState<ClassLevel>(options.find((o) => o.id === "smp-8")?.id ?? options[0].id);
  const autoName = (l: ClassLevel) => `${simulation ? "Simulasi " : ""}${eventName} ${l === "sd-fase-c" ? "SD Fase C" : `Kelas ${CLASS_LEVELS.find((x) => x.id === l)!.label.replace("SMP ", "")}`}`;
  const [name, setName] = useState(autoName(level));
  const [edited, setEdited] = useState(false);
  const [uniqueness, setUniqueness] = useState("");
  const [date, setDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { id } = await api<{ id: string }>("/api/classes", { method: "POST", body: { eventSlug: slug, level, name, uniqueness, performDate: date || null } });
      router.push(`/kelas/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 flex flex-col gap-6">
      <fieldset>
        <legend className="mb-2 font-medium">Jenjang/kelas</legend>
        <div className="flex flex-wrap gap-2">
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={level === o.id}
              onClick={() => {
                setLevel(o.id);
                if (!edited) setName(autoName(o.id));
              }}
              className={cn(
                "min-h-11 rounded-full border-[1.5px] px-4 text-[15px] font-medium",
                level === o.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-foreground",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      </fieldset>
      <UniqueNameFields
        eventSlug={slug}
        level={level}
        uniqueness={uniqueness}
        onUniqueness={setUniqueness}
        name={name}
        onName={(v) => {
          setName(v);
          setEdited(true);
        }}
      />
      <label className="flex flex-col gap-2">
        <span className="font-medium">
          Tanggal tampil <span className="font-normal text-muted-foreground">(opsional)</span>
        </span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-h-13 rounded-lg border-[1.5px] border-input bg-card px-4" />
      </label>
      {error && <FormError message={error} />}
      <BottomAction>
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Menyimpan…" : "Lanjut"}
        </Button>
      </BottomAction>
    </form>
  );
}
