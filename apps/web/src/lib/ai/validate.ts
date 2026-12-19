/**
 * Validator keluaran AI (PRD §9): AI hanya menjelaskan, tidak menambah fakta.
 * - setiap angka di teks AI harus ada di input;
 * - nama siswa lain di kelas tidak boleh disebut;
 * - kutipan bahasa Minang (dalam tanda petik) harus ada persis di input.
 */
export function validateAiText(
  text: string,
  input: { numbers: number[]; texts: string[]; forbiddenNames: string[] },
): string[] {
  const errors: string[] = [];
  const allowed = new Set(input.numbers.map((n) => String(n)));
  for (const m of text.matchAll(/\d+(?:[.,]\d+)?/g)) {
    if (!allowed.has(m[0].replace(",", "."))) errors.push(`Angka ${m[0]} tidak ada di input.`);
  }
  const lower = text.toLowerCase();
  for (const name of input.forbiddenNames) {
    if (name.trim() && new RegExp(`(^|[^\\p{L}])${escape(name.toLowerCase())}($|[^\\p{L}])`, "u").test(lower)) {
      errors.push(`Menyebut siswa lain: ${name}.`);
    }
  }
  const corpus = input.texts.join("\n").toLowerCase();
  for (const m of text.matchAll(/[“"«]([^”"»]{3,})[”"»]/g)) {
    if (!corpus.includes(m[1].toLowerCase())) errors.push(`Kutipan tidak ada di input: "${m[1]}".`);
  }
  return errors;
}

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
