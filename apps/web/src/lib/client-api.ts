/** Pemanggil Route Handler dari komponen klien; error server dikembalikan sebagai pesan yang bisa dibaca guru/siswa. */
export class ApiError extends Error {}

export async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: init?.method ?? "GET",
      headers: init?.body === undefined ? undefined : { "content-type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError("Tidak tersambung ke server. Periksa koneksi lalu coba lagi.");
  }
  const json = (await res.json().catch(() => null)) as { success: boolean; data?: T; error?: { message: string } } | null;
  if (!res.ok || !json?.success) throw new ApiError(json?.error?.message ?? `Permintaan gagal (${res.status}).`);
  return json.data as T;
}
