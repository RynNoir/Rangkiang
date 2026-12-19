import "server-only";
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { HttpError } from "./http";

export type UserRole = "guru" | "siswa";
export interface SessionUser {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
}

export const SESSION_COOKIE = "rk_session";
/** Petunjuk peran untuk proxy (hanya pengarah halaman; izin selalu dicek dari sesi di server). */
export const ROLE_COOKIE = "rk_role";
const SESSION_DAYS = 30;

const scrypt = promisify(scryptCb) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, salt, key] = stored.split("$");
  if (alg !== "scrypt" || !salt || !key) return false;
  const expected = Buffer.from(key, "base64");
  const got = await scrypt(password, Buffer.from(salt, "base64"), expected.length);
  return timingSafeEqual(expected, got);
}

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Secure hanya bila diakses lewat https (Vercel/proxy); http lokal atau LAN tetap bisa masuk untuk demo. */
async function cookieOptions(expires: Date) {
  const h = await headers();
  const https = h.get("x-forwarded-proto")?.split(",")[0].trim() === "https" || h.get("origin")?.startsWith("https://") === true;
  return { httpOnly: true, sameSite: "lax" as const, secure: https, path: "/", expires };
}

export async function startSession(user: { id: string; role: UserRole }) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.insert(schema.sessions).values({ id: hashToken(token), userId: user.id, expiresAt });
  const jar = await cookies();
  const opts = await cookieOptions(expiresAt);
  jar.set(SESSION_COOKIE, token, opts);
  jar.set(ROLE_COOKIE, user.role, opts);
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(schema.sessions).where(eq(schema.sessions.id, hashToken(token)));
  jar.delete(SESSION_COOKIE);
  jar.delete(ROLE_COOKIE);
}

/** Pengguna dari cookie sesi, atau null. Di-cache per permintaan. */
export const currentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({ id: schema.users.id, username: schema.users.username, displayName: schema.users.displayName, role: schema.users.role })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, hashToken(token)), gt(schema.sessions.expiresAt, sql`now()`)))
    .limit(1);
  return row ?? null;
});

/** Untuk Route Handler: 401 bila belum masuk, 403 bila perannya lain. */
export async function requireUser(role?: UserRole): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) throw new HttpError("UNAUTHORIZED", "Masuk dulu ke akunmu.");
  if (role && user.role !== role) throw new HttpError("FORBIDDEN", role === "guru" ? "Hanya akun guru yang bisa melakukan ini." : "Hanya akun siswa yang bisa melakukan ini.");
  return user;
}

export const homeFor = (role: UserRole) => (role === "guru" ? "/" : "/siswa");

/** Untuk halaman: arahkan ke /masuk bila belum masuk, ke beranda perannya bila salah peran. */
export async function requirePageUser(role: UserRole): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect("/masuk");
  if (user.role !== role) redirect(homeFor(user.role));
  return user;
}
