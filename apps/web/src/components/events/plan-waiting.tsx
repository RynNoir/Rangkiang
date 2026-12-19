"use client";

import { useEffect, useState } from "react";
import { JambaIllustration } from "@/components/jamba-illustration";
import { formatDuration } from "@/lib/format";

/** Tanpa persentase, karena server tidak melaporkan kemajuan. */
export function PlanWaiting() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  const elapsed = seconds < 60 ? `${seconds} detik` : `${formatDuration(Math.floor(seconds / 60))} ${seconds % 60} detik`;

  return (
    <div className="flex max-w-xl flex-col items-center gap-5 py-6 text-center">
      <JambaIllustration className="w-48" />
      <div role="status" className="flex flex-col gap-1.5">
        <p className="text-lg font-semibold">Rencana sedang disusun</p>
        <p className="text-muted-foreground">
          AI menyusun rencana, lalu anggaran, waktu, dan pembagian siswa diperiksa. Prosesnya bisa sampai sekitar 3 menit. Biarkan halaman ini terbuka.
        </p>
      </div>
      <p aria-hidden="true" className="text-sm text-muted-foreground">
        Sudah berjalan {elapsed}
      </p>
    </div>
  );
}
