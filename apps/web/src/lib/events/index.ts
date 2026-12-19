import babakoJson from "../../../data/events/babako.json";
import batagakJson from "../../../data/events/batagak-panghulu.json";
import batagakRumahJson from "../../../data/events/batagak-rumah.json";
import makanJson from "../../../data/events/makan-bajamba.json";
import sourcesJson from "../../../data/sources.json";
import pedomanText from "../../../data/source-texts/pedoman-parsambahan.json";
import hakimyText from "../../../data/source-texts/hakimy-pegangan.json";
import tuntunanText from "../../../data/source-texts/tuntunan-alur.json";
import { eventSchema, sourceSchema, sourceTextSchema, type EventData, type Unit } from "./schema";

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
