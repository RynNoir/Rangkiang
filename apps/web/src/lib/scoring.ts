import { distance } from "fastest-levenshtein";
import variantsJson from "../../data/lexicon/variants.json";

/** Varian ejaan → bentuk acuan, hanya untuk penilaian (teks tampil tidak diubah). */
const VARIANTS: Record<string, string> = Object.fromEntries(
  Object.entries(variantsJson as Record<string, string[] | string>)
    .filter(([key]) => !key.startsWith("_"))
    .flatMap(([canonical, list]) => (list as string[]).map((v) => [v, canonical])),
);

export type TurnStatus = "tepat" | "hampir" | "ulangi";

export interface TurnScore {
  /** 0–100: kesesuaian kalimat siswa dengan kalimat naskah. */
  score: number;
  status: TurnStatus;
  /** Kata naskah yang tidak ditemukan pada jawaban siswa, sesuai urutan naskah. */
  missing: string[];
}

/** PRD §8.1: huruf kecil, tanpa tanda baca, spasi rapi, varian ejaan disamakan. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[-–—]/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => VARIANTS[w] ?? w)
    .join(" ");
}

export function similarity(a: string, b: string): number {
  const longest = Math.max(a.length, b.length);
  return longest === 0 ? 1 : 1 - distance(a, b) / longest;
}

/** Kata naskah yang tidak ikut dalam urutan bersama terpanjang (LCS) dengan jawaban siswa. */
export function missingWords(saidNorm: string, expectedNorm: string): string[] {
  const s = saidNorm.split(" ").filter(Boolean);
  const e = expectedNorm.split(" ").filter(Boolean);
  const lcs: number[][] = Array.from({ length: e.length + 1 }, () => new Array<number>(s.length + 1).fill(0));
  for (let i = e.length - 1; i >= 0; i--) {
    for (let j = s.length - 1; j >= 0; j--) {
      lcs[i][j] = e[i] === s[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const missing: string[] = [];
  let i = 0;
  let j = 0;
  while (i < e.length) {
    if (j < s.length && e[i] === s[j]) {
      i++;
      j++;
    } else if (j < s.length && lcs[i][j + 1] >= lcs[i + 1][j]) {
      j++;
    } else {
      missing.push(e[i]);
      i++;
    }
  }
  return missing;
}

export function statusFor(score: number): TurnStatus {
  return score >= 85 ? "tepat" : score >= 60 ? "hampir" : "ulangi";
}

/**
 * Skor satu giliran. Untuk MVP hanya kesesuaian kalimat (keputusan tim, 19 Des 2026):
 * kemiripan karakter antara kalimat siswa dan kalimat naskah setelah normalisasi.
 */
export function scoreTurn(said: string, expected: string): TurnScore {
  const s = normalize(said);
  const e = normalize(expected);
  const score = s.length === 0 ? 0 : Math.round(100 * similarity(s, e));
  return { score, status: statusFor(score), missing: missingWords(s, e) };
}
