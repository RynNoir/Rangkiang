import { z } from "zod";
import type { ExpressionInput, ExpressionResult } from "./api";

export const LANGUAGES = ["Minangkabau", "Indonesia"] as const;

/** Kolom kosong dihilangkan dari permintaan supaya server memakai nilai bawaannya. */
function optional(max: number) {
  return z
    .string()
    .trim()
    .max(max, `Maksimal ${max} karakter.`)
    .transform((value) => value || undefined);
}

function context(message: string) {
  return z.string().trim().min(2, message).max(500, "Maksimal 500 karakter.");
}

export const petatahFormSchema = z
  .object({
    context: context("Isi tema, misalnya kebersamaan."),
    mode: z.enum(["verified", "creative"]),
    purpose: optional(500),
    education_level: optional(50),
    language: optional(50),
  })
  // Pencarian ungkapan dari sumber hanya memakai tema; kolom lain tidak tampil dan tidak dikirim.
  .transform(({ mode, context, ...rest }): ExpressionInput =>
    mode === "verified" ? { type: "petatah_petitih", mode, context } : { type: "petatah_petitih", mode, context, ...rest },
  );

export const pasambahanFormSchema = z
  .object({
    context: context("Isi acaranya, misalnya pembukaan Makan Bajamba."),
    purpose: optional(500),
    speaker_role: optional(100),
    audience: optional(200),
    length: z.enum(["short", "medium", "long"]),
    language: optional(50),
  })
  .transform((values): ExpressionInput => ({ type: "pasambahan", mode: "creative", ...values }));

export type PetatahFormValues = z.input<typeof petatahFormSchema>;
export type PasambahanFormValues = z.input<typeof pasambahanFormSchema>;

/** Label status ikut tersalin, supaya kreasi AI tidak beredar sebagai ungkapan adat. */
export function expressionCopyText(row: ExpressionResult["expressions"][number]): string {
  const source = row.source && `Sumber: ${row.source.document_title}${row.source.page == null ? "" : `, halaman ${row.source.page}`}`;
  return join([row.text, row.meaning && `Arti: ${row.meaning}`, source, row.label]);
}

export function draftCopyText(draft: NonNullable<ExpressionResult["pasambahan_draft"]>, notice: string | null): string {
  return join([draft.opening, draft.main_script, draft.closing, notice ?? "Draf buatan AI."]);
}

function join(parts: (string | null)[]): string {
  return parts.filter(Boolean).join("\n\n");
}
