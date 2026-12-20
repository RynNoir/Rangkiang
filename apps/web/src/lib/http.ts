import { NextResponse } from "next/server";
import { z } from "zod";

// Pesan validasi Zod dalam Bahasa Indonesia untuk pengguna.
z.config(z.locales.id());

export type ErrorCode = "VALIDATION_ERROR" | "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "PAYLOAD_TOO_LARGE" | "TOO_MANY_REQUESTS" | "INTERNAL_ERROR";

const STATUS: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 422,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_ERROR: 500,
};

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

/** Format error PRD §6.4. */
export function fail(code: ErrorCode, message: string, details: unknown = null) {
  return NextResponse.json({ success: false, error: { code, message, details } }, { status: STATUS[code] });
}

export class HttpError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly details: unknown = null,
  ) {
    super(message);
  }
}

/** Baca body JSON dan validasi dengan Zod; melempar HttpError 422 bila tidak sah. */
export async function readJson<S extends z.ZodType>(req: Request, schema: S): Promise<z.infer<S>> {
  const body: unknown = await req.json().catch(() => undefined);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new HttpError("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Isian tidak sah.", parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })));
  }
  return parsed.data;
}

/** Bungkus handler: HttpError → respons error terformat, error lain → 500 tanpa membocorkan detail. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof HttpError) return fail(err.code, err.message, err.details);
      console.error(err);
      return fail("INTERNAL_ERROR", "Terjadi kesalahan di server.");
    }
  };
}
