import { randomInt } from "node:crypto";

/** Tanpa 0/O dan 1/I/L agar mudah dibacakan di kelas. */
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function newClassCode(length = 6): string {
  return Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
}
