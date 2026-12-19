import { z } from "zod";
import { errorResponseSchema, paginationMetaSchema, type PaginationMeta } from "./schemas";
import { getToken } from "./token";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";
const USE_MOCK = process.env.NEXT_PUBLIC_API_MOCK === "true";

/** Laravel memberi AI service waktu 200 detik. Klien menunggu sedikit lebih lama agar error dari server sempat tiba. */
export const AI_TIMEOUT_MS = 220_000;
const DEFAULT_TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    readonly details: Record<string, unknown> = {},
    readonly retryAfterSeconds: number | null = null,
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** Pesan pertama untuk satu field dari error validasi 422. */
  fieldError(field: string): string | undefined {
    const messages = this.details[field];
    return Array.isArray(messages) && typeof messages[0] === "string" ? messages[0] : undefined;
  }
}

export type RequestOptions = {
  method?: "GET" | "POST";
  body?: unknown;
  timeoutMs?: number;
  signal?: AbortSignal;
};

export async function request<T extends z.ZodType>(
  path: string,
  schema: T,
  options: RequestOptions = {},
): Promise<z.infer<T>> {
  const payload = await send(path, options);
  const { data } = parse(z.object({ success: z.literal(true), data: z.unknown() }), payload);
  return parse(schema, data);
}

export async function requestPage<T extends z.ZodType>(
  path: string,
  itemSchema: T,
  options: RequestOptions = {},
): Promise<{ data: z.infer<T>[]; meta: PaginationMeta }> {
  const payload = await send(path, options);
  const envelope = z.object({
    success: z.literal(true),
    data: z.array(z.unknown()),
    meta: paginationMetaSchema,
  });
  const { data, meta } = parse(envelope, payload);
  return { data: data.map((item) => parse(itemSchema, item)), meta };
}

async function send(path: string, options: RequestOptions): Promise<unknown> {
  const { method = "GET", body, timeoutMs = DEFAULT_TIMEOUT_MS, signal } = options;
  const timeout = AbortSignal.timeout(timeoutMs);
  const token = getToken();

  let response: Response;
  try {
    response = await fetcher(`${BASE_URL}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (error) {
    // Pembatalan oleh pemanggil bukan error yang perlu ditampilkan.
    if (signal?.aborted) throw error;
    if (timeout.aborted) {
      throw new ApiError("TIMEOUT", "Server terlalu lama merespons. Silakan coba lagi.", 0);
    }
    throw new ApiError("NETWORK_ERROR", "Tidak dapat terhubung ke server. Periksa koneksi Anda.", 0);
  }

  const payload: unknown = await response.json().catch(() => null);
  if (response.ok) return payload;

  const parsed = errorResponseSchema.safeParse(payload);
  const retryAfter = Number(response.headers.get("Retry-After") ?? NaN);
  throw new ApiError(
    parsed.success ? parsed.data.error.code : "SERVER_ERROR",
    parsed.success ? parsed.data.error.message : "Terjadi kesalahan pada server.",
    response.status,
    parsed.success ? parsed.data.error.details : {},
    Number.isFinite(retryAfter) ? retryAfter : null,
  );
}

async function fetcher(url: string, init: RequestInit): Promise<Response> {
  if (!USE_MOCK) return fetch(url, init);
  const { mockFetch } = await import("./mock");
  return mockFetch(url.slice(BASE_URL.length), init);
}

function parse<T extends z.ZodType>(schema: T, payload: unknown): z.infer<T> {
  const result = schema.safeParse(payload);
  if (result.success) return result.data;
  console.error("Respons API tidak sesuai kontrak", result.error.issues);
  throw new ApiError("INVALID_RESPONSE", "Server mengirim data yang tidak sesuai format.", 0);
}
