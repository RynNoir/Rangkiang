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

/** Membaca bilangan bulat yang boleh memakai "Rp" dan titik ribuan. `null` bila bukan bilangan bulat. */
export function parseInteger(text: string): number | null {
  const digits = text.replace(/^\s*Rp/i, "").trim();
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(digits)) return null;
  return Number(digits.replaceAll(".", ""));
}
