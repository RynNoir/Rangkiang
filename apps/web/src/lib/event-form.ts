import { z } from "zod";
import { formatNumber, formatRupiah, parseInteger } from "./format";

export const EDUCATION_LEVELS = ["SD", "MI", "SMP", "MTs", "SMA", "MA", "SMK"] as const;

const MAX_EQUIPMENT = 100;
const MAX_EQUIPMENT_LENGTH = 255;

/**
 * Isian form (semuanya teks) diubah menjadi EventInput.
 * Nama kolom sama dengan API supaya error 422 dari server bisa ditempatkan di kolomnya.
 */
export const eventFormSchema = z.object({
  event_type: text("Isi nama atau jenis acara.", 2, 200),
  education_level: z.string().min(1, "Pilih jenjang."),
  class: text("Isi kelas.", 1, 50),
  participants: integer("Isi jumlah siswa dengan angka, misalnya 90.", 5000, (max) => `Maksimal ${formatNumber(max)} siswa.`),
  duration_minutes: integer("Isi durasi dalam menit, misalnya 180.", 1440, (max) => `Maksimal ${formatNumber(max)} menit, yaitu 24 jam.`),
  budget: integer("Isi anggaran dengan angka, misalnya 2.000.000.", 1_000_000_000_000, (max) => `Maksimal ${formatRupiah(max)}.`),
  objective: text("Jelaskan tujuan acara dengan singkat.", 3, 1000),
  school_name: optionalText(200),
  event_date: z.string().transform((value) => value || null),
  location: optionalText(200),
  /** Satu perlengkapan per baris. */
  available_equipment: z
    .string()
    .transform((value) => value.split("\n").map((line) => line.trim()).filter(Boolean))
    .refine((items) => items.length <= MAX_EQUIPMENT, `Maksimal ${MAX_EQUIPMENT} perlengkapan.`)
    .refine(
      (items) => items.every((item) => item.length <= MAX_EQUIPMENT_LENGTH),
      `Tiap perlengkapan maksimal ${MAX_EQUIPMENT_LENGTH} karakter.`,
    )
    .transform((items) => (items.length > 0 ? items : null)),
  additional_requirements: optionalText(2000),
});

export type EventFormValues = z.input<typeof eventFormSchema>;

export const OPTIONAL_FIELDS = [
  "school_name",
  "event_date",
  "location",
  "available_equipment",
  "additional_requirements",
] as const satisfies (keyof EventFormValues)[];

export const EMPTY_EVENT_FORM: EventFormValues = {
  event_type: "",
  education_level: "",
  class: "",
  participants: "",
  duration_minutes: "",
  budget: "",
  objective: "",
  school_name: "",
  event_date: "",
  location: "",
  available_equipment: "",
  additional_requirements: "",
};

function text(message: string, min: number, max: number) {
  return z.string().trim().min(min, message).max(max, `Maksimal ${formatNumber(max)} karakter.`);
}

function optionalText(max: number) {
  return z
    .string()
    .trim()
    .max(max, `Maksimal ${formatNumber(max)} karakter.`)
    .transform((value) => value || null);
}

function integer(message: string, max: number, maxMessage: (max: number) => string) {
  return z.string().transform((value, context) => {
    const parsed = parseInteger(value);
    if (parsed !== null && parsed >= 1 && parsed <= max) return parsed;
    context.addIssue({ code: "custom", message: parsed !== null && parsed > max ? maxMessage(max) : message });
    return z.NEVER;
  });
}
