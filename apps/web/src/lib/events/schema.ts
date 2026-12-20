import { z } from "zod";

/** Penanda teks yang belum diimpor dari sumber (PRD §4.2). Unit demo tidak boleh memuatnya. */
export const PLACEHOLDER = "ISI_DARI_SUMBER";

const sourceRef = {
  source_id: z.string().nullable(),
  ref: z.string().nullable(),
  quote: z.string().optional(),
};

export const sourceSchema = z.object({
  id: z.string(),
  title: z.string(),
  authors: z.string(),
  year: z.number().nullable(),
  publisher: z.string().nullable(),
  url: z.string().nullable(),
  license: z.string(),
  region: z.string(),
  used_for: z.string(),
  status: z.enum(["dipakai", "kandidat", "belum_ada", "belum_ditemukan"]),
  notes: z.string().nullable(),
});

export const turnSchema = z.object({
  id: z.string(),
  role_id: z.string(),
  /** Label pembicara persis seperti di sumber. */
  speaker_label: z.string(),
  /** Teks apa adanya dari sumber; tidak pernah diubah AI. */
  text: z.string().min(1),
  text_normalized: z.string().nullable(),
  meaning_id: z.string().nullable(),
  meaning_origin: z.enum(["sumber", "tim", "ai"]).nullable(),
  keywords: z.array(z.string()),
  /** Giliran inti berbobot ×2 di skor unit (PRD §8.2). */
  core: z.boolean(),
  source_id: z.string(),
  page: z.string().nullable(),
  pdf_page: z.string().nullable(),
  url: z.string().nullable(),
  region: z.string(),
  incomplete: z.boolean(),
  role_confirmed: z.boolean(),
  note: z.string().nullable(),
});

export const unitSchema = z.object({
  id: z.string(),
  name: z.string(),
  stage_id: z.string(),
  status: z.enum(["ready", "soon"]),
  demo: z.boolean(),
  /** Dua peran berbicara yang saling berbalas dalam unit ini. */
  roles: z.array(z.string()),
  source_id: z.string().nullable(),
  region: z.string().nullable(),
  note: z.string().nullable(),
  turns: z.array(turnSchema),
});

export const eventSchema = z.object({
  slug: z.string(),
  name: z.string(),
  simulation: z.boolean(),
  region: z.string(),
  levels: z.array(z.enum(["sd-fase-c", "smp"])),
  tagline: z.string(),
  sources: z.array(z.string()),
  meaning_notes: z.array(z.object({ text: z.string(), ...sourceRef })),
  stages: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      description: z.string(),
      speakers: z.array(z.string()),
      confirmed: z.boolean(),
      ...sourceRef,
    }),
  ),
  roles: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      task: z.string(),
      speaks: z.boolean(),
      required: z.boolean(),
      min: z.number().int().min(0),
      /** Peran berbicara wajib punya cadangan (PRD §2.5, §8.2). */
      backup: z.boolean(),
      confirmed: z.boolean(),
      note: z.string().optional(),
      ...sourceRef,
    }),
  ),
  items: z.array(
    z.object({ id: z.string(), name: z.string(), description: z.string(), confirmed: z.boolean(), ...sourceRef }),
  ),
  units: z.array(unitSchema),
  expressions: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
      meaning_id: z.string(),
      meaning_origin: z.enum(["sumber", "tim", "ai"]),
      turn_id: z.string(),
      source_id: z.string(),
      page: z.string().nullable(),
    }),
  ),
  validation: z.object({ status: z.enum(["belum_divalidasi", "divalidasi"]), note: z.string() }),
});

export const sourceTextSchema = z.object({
  url: z.string(),
  pages: z.record(z.string(), z.object({ page: z.string(), text: z.string() })),
  scan_url: z.string(),
  /** Transkripsi Wikisource dicek terhadap pindaian; setiap perbedaan dicatat, bukan disembunyikan. */
  checked_against_scan: z.object({ date: z.string(), method: z.string(), pages: z.array(z.string()) }),
  corrections: z.array(
    z.object({ pdf_page: z.string(), transcription: z.string(), scan: z.string(), reason: z.string() }),
  ),
});

export type Source = z.infer<typeof sourceSchema>;
export type Turn = z.infer<typeof turnSchema>;
export type Unit = z.infer<typeof unitSchema>;
export type EventData = z.infer<typeof eventSchema>;
export type Role = EventData["roles"][number];
export type Level = EventData["levels"][number];
