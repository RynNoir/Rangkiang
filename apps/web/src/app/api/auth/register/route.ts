import { z } from "zod";
import { db, schema } from "@/db";
import { hashPassword, startSession } from "@/lib/auth";
import { handle, HttpError, ok, readJson } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const body = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_.]{3,32}$/, "Nama pengguna 3–32 karakter: huruf kecil, angka, titik, atau garis bawah."),
  displayName: z.string().trim().min(2, "Nama lengkap minimal 2 huruf.").max(60),
  password: z.string().min(8, "Kata sandi minimal 8 karakter.").max(200),
  role: z.enum(["guru", "siswa"]),
});

/** Daftar akun guru atau siswa, lalu langsung masuk. */
export const POST = handle(async (req: Request) => {
  const { username, displayName, password, role } = await readJson(req, body);
  // Longgar per IP: satu sekolah sering berbagi satu IP (NAT).
  rateLimit(`register:${clientIp(req)}`, 100, 60 * 60_000);
  const [user] = await db
    .insert(schema.users)
    .values({ username, displayName, role, passwordHash: await hashPassword(password) })
    .onConflictDoNothing({ target: schema.users.username })
    .returning({ id: schema.users.id, role: schema.users.role });
  if (!user) throw new HttpError("CONFLICT", "Nama pengguna sudah dipakai. Pilih yang lain.");
  await startSession(user);
  return ok({ role: user.role }, 201);
});
