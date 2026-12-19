const number = new Intl.NumberFormat("id-ID");

export function formatNumber(value: number): string {
  return number.format(value);
}

/** Contoh: Rp2.000.000, atau -Rp150.000 untuk nilai negatif. */
export function formatRupiah(value: number): string {
  return `${value < 0 ? "-" : ""}Rp${number.format(Math.abs(value))}`;
}

/** Contoh: 45 menit, 3 jam, 2 jam 30 menit. */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} menit`;
  return rest === 0 ? `${hours} jam` : `${hours} jam ${rest} menit`;
}

/** Contoh: 15 Januari 2027. Tanggal tanpa jam (YYYY-MM-DD) tidak bergeser karena zona waktu. */
export function formatDate(value: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeZone: value.length === 10 ? "UTC" : undefined,
  }).format(new Date(value));
}

/** Contoh: 19 Desember 2026 pukul 14.30 */
export function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short" }).format(new Date(value));
}

/** Membaca bilangan bulat yang boleh memakai "Rp" dan titik ribuan. `null` bila bukan bilangan bulat. */
export function parseInteger(text: string): number | null {
  const digits = text.replace(/^\s*Rp/i, "").trim();
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(digits)) return null;
  return Number(digits.replaceAll(".", ""));
}
