"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { api } from "@/lib/client-api";

/** PRD §2.9: guru mengubah atau menyetujui usulan nilai. */
export function GradeForm({
  studentId,
  suggested,
  initial,
}: {
  studentId: string;
  suggested: number | null;
  initial: { grade: number | null; note: string; approvedAt: string | null };
}) {
  const router = useRouter();
  const [grade, setGrade] = useState(initial.grade !== null ? String(initial.grade) : suggested !== null ? String(suggested) : "");
  const [note, setNote] = useState(initial.note);
  const [approvedAt, setApprovedAt] = useState(initial.approvedAt);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(approve: boolean) {
    setBusy(true);
    setError(null);
    try {
      const row = await api<{ approvedAt: string | null }>(`/api/evaluations/${studentId}`, {
        method: "PATCH",
        body: { grade: grade === "" ? null : Number(grade), note: note || null, approve },
      });
      setApprovedAt(row.approvedAt);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-5 rounded-xl border bg-card p-5">
      <h2 className="text-lg font-semibold">Nilai guru</h2>
      <p className="text-[15px] text-muted-foreground">
        {suggested !== null ? `Usulan dari skor: ${suggested}. Ubah bila perlu, lalu setujui.` : "Belum ada usulan nilai dari latihan."}
      </p>
      <div className="mt-4 flex flex-col gap-4">
        <label className="flex flex-col gap-2">
          <span className="font-medium">Nilai (0–100)</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={100}
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="min-h-13 w-32 rounded-lg border-[1.5px] border-input bg-background px-4 text-lg"
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="font-medium">
            Catatan <span className="font-normal text-muted-foreground">(opsional)</span>
          </span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={1000} className="rounded-lg border-[1.5px] border-input bg-background p-3" />
        </label>
        {approvedAt && (
          <p className="flex items-center gap-1.5 font-medium text-leaf">
            <CircleCheck className="size-5" aria-hidden="true" /> Disetujui {new Date(approvedAt).toLocaleDateString("id-ID")}
          </p>
        )}
        <FormError message={error ?? undefined} />
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => save(true)} disabled={busy || grade === ""}>
            {approvedAt ? "Simpan & setujui ulang" : "Setujui nilai"}
          </Button>
          <Button variant="outline" onClick={() => save(false)} disabled={busy}>
            Simpan draf
          </Button>
        </div>
      </div>
    </section>
  );
}
