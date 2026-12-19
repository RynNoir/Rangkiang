import "server-only";
import { z } from "zod";
import type { AiEvaluation } from "@/db/schema";
import { LEVEL_LABEL, type StudentReport } from "../readiness";
import { generateJson } from "./gemini";
import { validateAiText } from "./validate";

const evaluationSchema = z.object({
  strengths: z.array(z.string().min(3).max(240)).min(1).max(3),
  improve: z.array(z.string().min(3).max(240)).min(1).max(3),
  note: z.string().min(3).max(400),
});

/** Template kode bila Gemini tidak ada atau ditolak validator (PRD §9). */
export function templateEvaluation(r: StudentReport): AiEvaluation {
  if (!r.speaks || r.score === null) {
    return { strengths: [], improve: [], note: "Peran ini tidak berbicara, jadi tidak ada latihan kalimat yang dinilai.", origin: "template" };
  }
  if (r.attempted === 0) {
    return { strengths: [], improve: [`Mulai latihan ${r.unit?.name ?? "unit"}: ${r.total} giliran belum dicoba.`], note: "Belum ada latihan.", origin: "template" };
  }
  const good = r.turns.filter((t) => (t.best ?? 0) >= 85).length;
  const strengths = good > 0 ? [`${good} dari ${r.total} giliran sudah tepat (skor ≥ 85).`] : [`Sudah mencoba ${r.attempted} dari ${r.total} giliran.`];
  const improve = r.weakest.map((t) => `Giliran dengan skor ${t.best}: perhatikan kata ${t.missing.slice(0, 5).map((w) => `“${w}”`).join(", ") || "yang belum tepat"}.`);
  if (r.attempted < r.total) improve.push(`${r.total - r.attempted} giliran belum dicoba.`);
  return {
    strengths,
    improve: improve.length ? improve : ["Pertahankan; ulangi tanpa melihat teks."],
    note: `Skor kesesuaian kalimat ${r.score}, tingkat ${LEVEL_LABEL[r.level]}. Skor ini perkiraan.`,
    origin: "template",
  };
}

/** Evaluasi satu siswa: AI menulis narasi, angka dan kata terlewat tetap dari kode. */
export async function evaluateStudent(r: StudentReport, otherNames: string[]): Promise<AiEvaluation> {
  const base = templateEvaluation(r);
  if (!r.speaks || r.attempted === 0) return base;
  const input = {
    nama: r.student.name,
    peran: r.role_name,
    cadangan: r.student.is_backup,
    unit: r.unit?.name,
    skor_kesesuaian_kalimat: r.score,
    tingkat: LEVEL_LABEL[r.level],
    giliran_dicoba: r.attempted,
    jumlah_giliran: r.total,
    jumlah_percobaan: r.attempts,
    giliran: r.turns.map((t, i) => ({ ke: i + 1, inti: t.core, skor_terbaik: t.best, kata_terlewat: t.missing.slice(0, 8) })),
  };
  const numbers = [r.score!, r.attempted, r.total, r.attempts, ...r.turns.flatMap((t, i) => [i + 1, t.best ?? 0]), 85, 80, 60, 100];
  const texts = r.turns.flatMap((t) => [t.text, ...t.missing]);
  const ai = await generateJson(
    evaluationSchema,
    `Tulis evaluasi latihan kato sambah untuk siswa ini. Latihan hanya menilai kesesuaian kalimat siswa dengan naskah.
strengths: kekuatan. improve: yang perlu diperbaiki, sebut kata terlewat bila ada. note: satu kalimat untuk guru.
Data:\n${JSON.stringify(input)}`,
    (v) => [...v.strengths, ...v.improve, v.note].flatMap((s) => validateAiText(s, { numbers, texts, forbiddenNames: otherNames })),
  );
  return ai ? { ...ai, origin: "ai" } : base;
}
