"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { api } from "@/lib/client-api";

/** Siswa memasukkan kode kelas dari guru untuk bergabung. */
export function JoinForm({ initialCode = "" }: { initialCode?: string }) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode.toUpperCase().slice(0, 6));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { studentId } = await api<{ studentId: string }>("/api/join", { method: "POST", body: { code: code.trim().toUpperCase() } });
      router.push(`/siswa/kelas/${studentId}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-2">
        <span className="font-medium">Kode kelas dari guru</span>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          autoCapitalize="characters"
          autoComplete="off"
          maxLength={6}
          required
          placeholder="ABC123"
          className="min-h-14 rounded-xl border-[1.5px] border-input bg-card px-4 font-mono text-2xl tracking-[0.3em] uppercase placeholder:text-muted-foreground/50"
        />
      </label>
      <FormError message={error ?? undefined} />
      <Button type="submit" disabled={busy || code.trim().length < 6}>
        {busy ? "Mencari kelas…" : "Gabung kelas"}
        {!busy && <ArrowRight className="size-5" aria-hidden="true" />}
      </Button>
    </form>
  );
}
