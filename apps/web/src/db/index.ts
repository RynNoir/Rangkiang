import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL belum diatur (lihat apps/web/.env.example).");

// Satu koneksi pool per proses; saat dev, modul dimuat ulang sehingga pool disimpan di globalThis.
const g = globalThis as unknown as { __rangkiangSql?: ReturnType<typeof postgres> };
const sql = (g.__rangkiangSql ??= postgres(url, { max: 5 }));

export const db = drizzle(sql, { schema });
export { schema };
