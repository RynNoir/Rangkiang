"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BottomAction } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { api } from "@/lib/client-api";

export function JoinForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const clean = code.trim().toUpperCase();
      await api(`/api/join/${encodeURIComponent(clean)}`);
      router.push(`/k/${clean}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span className="font-medium">Kode kelas</span>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoCapitalize="characters"
          autoComplete="off"
          maxLength={6}
          required
          className="min-h-14 rounded-lg border-[1.5px] border-input bg-card px-4 font-mono text-2xl tracking-[0.3em] uppercase"
        />
      </label>
      <FormError message={error ?? undefined} />
      <BottomAction>
        <Button type="submit" className="w-full" disabled={busy || code.trim().length < 6}>
          {busy ? "Mencari…" : "Masuk"}
        </Button>
      </BottomAction>
    </form>
  );
}
