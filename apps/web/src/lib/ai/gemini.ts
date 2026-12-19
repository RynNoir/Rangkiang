import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

/** Prompt sistem dasar PRD §9. */
export const SYSTEM_PROMPT = `Kamu membantu guru Keminangkabauan. Gunakan HANYA data JSON yang diberikan.
Jangan menambah peran, tahap, perlengkapan, kato sambah, atau petatah-petitih.
Jangan menulis kalimat bahasa Minang baru; kutip hanya yang ada di input.
Jangan mengubah angka. Jika data berlabel confirmed=false, sebut "perlu dikonfirmasi".
Jawab dalam JSON sesuai schema. Tulis dalam bahasa Indonesia yang singkat dan jelas.`;

let client: GoogleGenAI | null = null;

export function aiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

/**
 * Minta JSON dari Gemini, validasi dengan Zod dan `check` (validator kode).
 * Gagal → ulang maksimal 2 kali (total 3 percobaan), lalu kembalikan null agar pemanggil memakai template.
 */
export async function generateJson<S extends z.ZodType>(
  schema: S,
  prompt: string,
  check: (value: z.infer<S>) => string[] = () => [],
): Promise<z.infer<S> | null> {
  if (!aiConfigured()) return null;
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  let feedback = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await client.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
        contents: prompt + feedback,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          responseMimeType: "application/json",
          responseJsonSchema: z.toJSONSchema(schema),
          temperature: 0.3,
        },
      });
      const parsed = schema.safeParse(JSON.parse(res.text ?? ""));
      if (!parsed.success) {
        feedback = "\n\nJawaban sebelumnya tidak sesuai schema. Ulangi dengan JSON yang sah.";
        continue;
      }
      const problems = check(parsed.data);
      if (problems.length === 0) return parsed.data;
      feedback = `\n\nJawaban sebelumnya ditolak validator: ${problems.join(" ")} Perbaiki tanpa menambah angka, nama, atau kutipan baru.`;
    } catch (err) {
      console.error("Gemini gagal:", err instanceof Error ? err.message : err);
    }
  }
  return null;
}
