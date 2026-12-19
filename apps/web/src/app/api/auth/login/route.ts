import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { hashPassword, startSession, verifyPassword } from "@/lib/auth";
import { handle, HttpError, ok, readJson } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const body = z.object({ username: z.string().trim().toLowerCase().min(1).max(32), password: z.string().min(1).max(200) });

// Hash tiruan agar waktu respons sama saat nama pengguna tidak ada.
const dummyHash = hashPassword("rangkiang-dummy-password");

/** Masuk dengan nama pengguna dan kata sandi. Pesan galat sengaja sama untuk kedua kesalahan. */
export const POST = handle(async (req: Request) => {
  const { username, password } = await readJson(req, body);
  // 10 percobaan per 15 menit per IP+nama, dan 200 per IP (satu kelas bisa berbagi IP): menahan tebak sandi.
  rateLimit(`login:${clientIp(req)}:${username}`, 10, 15 * 60_000);
  rateLimit(`login-ip:${clientIp(req)}`, 200, 15 * 60_000);
  const user = await db.query.users.findFirst({ where: eq(schema.users.username, username) });
  const valid = await verifyPassword(password, user?.passwordHash ?? (await dummyHash));
  if (!user || !valid) throw new HttpError("UNAUTHORIZED", "Nama pengguna atau kata sandi salah.");
  await startSession(user);
  return ok({ role: user.role });
});
