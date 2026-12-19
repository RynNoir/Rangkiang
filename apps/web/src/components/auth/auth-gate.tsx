"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { getToken, subscribeToken } from "@/lib/api";

/** `undefined` selama hidrasi, karena server tidak bisa membaca token di browser. */
function useToken(): string | null | undefined {
  return useSyncExternalStore<string | null | undefined>(subscribeToken, getToken, () => undefined);
}

/**
 * Hanya mengatur tampilan. Perlindungan data yang sebenarnya ada di API, yang menolak permintaan tanpa token.
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = useToken();
  const router = useRouter();

  useEffect(() => {
    if (token === null) router.replace("/login");
  }, [token, router]);

  if (!token) return <p className="sr-only" role="status">Memuat halaman</p>;
  return children;
}

/** Halaman masuk dan daftar. Pengguna yang sudah masuk langsung diarahkan ke beranda. */
export function GuestOnly({ children }: { children: React.ReactNode }) {
  const token = useToken();
  const router = useRouter();

  useEffect(() => {
    if (token) router.replace("/dashboard");
  }, [token, router]);

  return token ? null : children;
}
