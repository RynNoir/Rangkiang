/** Token Bearer dari Laravel Sanctum, disimpan di browser pengguna. */
const KEY = "pasambahan.token";
const listeners = new Set<() => void>();

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(KEY);
}

export function setToken(token: string): void {
  window.localStorage.setItem(KEY, token);
  notify();
}

export function clearToken(): void {
  window.localStorage.removeItem(KEY);
  notify();
}

/** Memberi tahu perubahan token, termasuk masuk atau keluar dari tab lain. */
export function subscribeToken(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function notify(): void {
  listeners.forEach((listener) => listener());
}
