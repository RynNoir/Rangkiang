import { HttpError } from "./http";

const hits = new Map<string, { count: number; reset: number }>();

/**
 * Batas permintaan jendela tetap. Lempar 429 bila `key` melewati `limit` dalam `windowMs`.
 * shortcut: memori satu proses; hilang saat restart dan tidak berbagi antar-instance. Pindah ke Postgres/Redis bila di-deploy lebih dari satu instance.
 */
export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): void {
  const h = hits.get(key);
  if (!h || h.reset <= now) {
    if (hits.size > 10_000) for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
    hits.set(key, { count: 1, reset: now + windowMs });
    return;
  }
  if (++h.count > limit) {
    const wait = Math.ceil((h.reset - now) / 60_000);
    throw new HttpError("TOO_MANY_REQUESTS", `Terlalu banyak percobaan. Coba lagi dalam ${wait} menit.`);
  }
}

/** IP klien dari proxy, atau "lokal". Hanya untuk kunci pembatas, bukan identitas. */
export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "lokal";
}
