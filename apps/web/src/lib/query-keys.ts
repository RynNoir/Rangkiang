export const queryKeys = {
  event: (id: number | null) => ["event", id] as const,
  /** Awalan semua query riwayat, untuk invalidasi setelah ada hasil atau simpanan baru. */
  history: ["history"] as const,
};
