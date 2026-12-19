import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { EventData } from "../events";
import { generateJson } from "./gemini";
import { validateAiText } from "./validate";

export interface Knowledge {
  meaning: string;
  /** "ai": ringkasan Gemini dari meaning_notes; "sumber": gabungan catatan bersumber (fallback). */
  origin: "ai" | "sumber";
  generated_at: string;
}

const knowledgeSchema = z.object({ meaning: z.string().min(20).max(600) });

/** Kartu "Makna acara" (PRD §2.2). Hasil disimpan di events_cache agar Gemini dipanggil sekali per acara. */
export async function eventKnowledge(event: EventData): Promise<Knowledge> {
  const cached = await db.query.eventsCache.findFirst({ where: eq(schema.eventsCache.slug, event.slug) });
  if (cached) return cached.knowledgeJson as Knowledge;

  const notes = event.meaning_notes.map((n) => n.text);
  const input = { acara: event.name, simulasi: event.simulation, catatan_makna: notes };
  const ai = await generateJson(
    knowledgeSchema,
    `Tulis makna acara ini dalam 2-3 kalimat untuk guru dan siswa SMP, hanya dari catatan berikut.\n${JSON.stringify(input)}`,
    (v) => validateAiText(v.meaning, { numbers: [], texts: notes, forbiddenNames: [] }),
  );
  const knowledge: Knowledge = ai
    ? { meaning: ai.meaning, origin: "ai", generated_at: new Date().toISOString() }
    : { meaning: notes.join(" "), origin: "sumber", generated_at: new Date().toISOString() };
  // Fallback tidak di-cache supaya ringkasan AI dicoba lagi saat Gemini tersedia.
  if (ai) await db.insert(schema.eventsCache).values({ slug: event.slug, knowledgeJson: knowledge }).onConflictDoNothing();
  return knowledge;
}
