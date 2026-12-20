import babakoJson from "../../../data/events/babako.json";
import batagakJson from "../../../data/events/batagak-panghulu.json";
import batagakRumahJson from "../../../data/events/batagak-rumah.json";
import makanJson from "../../../data/events/makan-bajamba.json";
import sourcesJson from "../../../data/sources.json";
import pedomanText from "../../../data/source-texts/pedoman-parsambahan.json";
import hakimyText from "../../../data/source-texts/hakimy-pegangan.json";
import tuntunanText from "../../../data/source-texts/tuntunan-alur.json";
import { eventSchema, sourceSchema, sourceTextSchema, type EventData, type Turn, type Unit } from "./schema";

export * from "./schema";

/** Urutan tampil di beranda (PRD §2.1). */
export const events: EventData[] = [batagakJson, makanJson, babakoJson, batagakRumahJson].map((e) => eventSchema.parse(e));
export const sources = sourceSchema.array().parse(sourcesJson);
export const sourceTexts = {
  "hakimy-pegangan": sourceTextSchema.parse(hakimyText),
  "tuntunan-alur": sourceTextSchema.parse(tuntunanText),
  "pedoman-parsambahan": sourceTextSchema.parse(pedomanText),
} as Record<string, ReturnType<typeof sourceTextSchema.parse>>;

export function getEvent(slug: string): EventData | undefined {
  return events.find((e) => e.slug === slug);
}

export function getUnit(unitId: string): { event: EventData; unit: Unit } | undefined {
  for (const event of events) {
    const unit = event.units.find((u) => u.id === unitId);
    if (unit) return { event, unit };
  }
  return undefined;
}

export function getSource(id: string | null) {
  return id ? sources.find((s) => s.id === id) : undefined;
}

/** Arti Indonesia dan sumber naskah, ditampilkan di samping teks Minang. */
export type TurnNote = { meaning: string | null; meaning_origin: Turn["meaning_origin"]; source: string | null; source_url: string | null };

export function turnNote(t: Turn): TurnNote {
  const s = getSource(t.source_id);
  const source = s ? `${s.title}${s.year ? ` (${s.year})` : ""}${t.page ? `, hlm. ${t.page}` : ""}` : null;
  return { meaning: t.meaning_id, meaning_origin: t.meaning_origin, source, source_url: t.url ?? s?.url ?? null };
}

export function findTurn(id: string): Turn | undefined {
  for (const e of events) for (const u of e.units) for (const t of u.turns) if (t.id === id) return t;
  return undefined;
}
