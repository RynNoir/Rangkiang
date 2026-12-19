"use client";

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { ApiError, clearToken } from "@/lib/api";

/** Token kedaluwarsa atau dicabut. RequireAuth lalu mengarahkan pengguna ke halaman masuk. */
function handleUnauthorized(error: Error) {
  if (error instanceof ApiError && error.code === "UNAUTHORIZED") clearToken();
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({ onError: handleUnauthorized }),
        mutationCache: new MutationCache({ onError: handleUnauthorized }),
        defaultOptions: {
          // "always": tanpa ini permintaan ditahan diam-diam saat perangkat offline, dan pengguna menunggu tanpa pesan.
          mutations: { networkMode: "always" },
          queries: {
            networkMode: "always",
            staleTime: 30_000,
            // Hanya gangguan koneksi yang layak dicoba ulang otomatis.
            retry: (count, error) => error instanceof ApiError && error.code === "NETWORK_ERROR" && count < 2,
          },
        },
      }),
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
