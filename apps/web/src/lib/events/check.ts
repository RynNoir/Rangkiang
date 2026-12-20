import { PLACEHOLDER, type EventData, type Source } from "./schema";

type SourceTexts = Record<string, { pages: Record<string, { text: string }> }>;

/** Spasi dan pemenggalan baris tidak dianggap perbedaan kata. */
function flat(s: string): string {
  return s.replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * Aturan sumber asli (PRD §4.2). Mengembalikan daftar pelanggaran; kosong berarti lolos.
 * Teks giliran yang sumbernya punya cuplikan halaman harus muncul verbatim di cuplikan itu.
 */
export function checkData(events: EventData[], sources: Source[], sourceTexts: SourceTexts): string[] {
  const errors: string[] = [];
  const sourceIds = new Set(sources.map((s) => s.id));
  const snapshot = (id: string) => {
    const s = sourceTexts[id];
    return s ? flat(Object.values(s.pages).map((p) => p.text).join("\n")) : undefined;
  };
  const needSource = (where: string, id: string | null | undefined) => {
    if (id && !sourceIds.has(id)) errors.push(`${where}: source_id "${id}" tidak ada di sources.json`);
  };

  for (const ev of events) {
    const roleIds = new Set(ev.roles.map((r) => r.id));
    ev.sources.forEach((id) => needSource(ev.slug, id));
    for (const group of [ev.meaning_notes, ev.stages, ev.roles, ev.items]) {
      for (const o of group) {
        const where = `${ev.slug}/${"id" in o ? o.id : o.text.slice(0, 30)}`;
        needSource(where, o.source_id);
        const snap = o.source_id ? snapshot(o.source_id) : undefined;
        if (o.quote && snap && !snap.includes(flat(o.quote))) errors.push(`${where}: kutipan tidak ada di sumber`);
      }
    }
    for (const st of ev.stages) {
      st.speakers.forEach((r) => roleIds.has(r) || errors.push(`${ev.slug}/${st.id}: peran "${r}" tidak dikenal`));
    }
    const turnText = new Map<string, string>();
    for (const unit of ev.units) {
      const where = `${ev.slug}/${unit.id}`;
      needSource(where, unit.source_id);
      unit.roles.forEach((r) => roleIds.has(r) || errors.push(`${where}: peran "${r}" tidak dikenal`));
      if (unit.demo) {
        if (unit.status !== "ready") errors.push(`${where}: unit demo harus berstatus ready`);
        if (unit.turns.length === 0) errors.push(`${where}: unit demo belum punya giliran`);
      }
      for (const t of unit.turns) {
        const tw = `${where}/${t.id}`;
        turnText.set(t.id, t.text);
        needSource(tw, t.source_id);
        if (t.text.includes(PLACEHOLDER)) errors.push(`${tw}: masih berisi ${PLACEHOLDER}`);
        if (!roleIds.has(t.role_id)) errors.push(`${tw}: peran "${t.role_id}" tidak dikenal`);
        // Setiap naskah tampil dengan arti Indonesia; asalnya wajib dicatat (sumber/tim/ai).
        if (!t.meaning_id?.trim() || !t.meaning_origin) errors.push(`${tw}: arti bahasa Indonesia atau asal artinya belum ada`);
        const snap = snapshot(t.source_id);
        if (snap && !snap.includes(flat(t.text))) errors.push(`${tw}: teks tidak verbatim dengan sumber`);
        for (const k of t.keywords) {
          if (!flat(t.text).includes(flat(k))) errors.push(`${tw}: kata kunci "${k}" tidak ada di teks`);
        }
      }
    }
    for (const x of ev.expressions) {
      needSource(`${ev.slug}/${x.id}`, x.source_id);
      const text = turnText.get(x.turn_id);
      if (!text || !flat(text).includes(flat(x.text))) errors.push(`${ev.slug}/${x.id}: ungkapan tidak ada di giliran ${x.turn_id}`);
    }
  }
  return errors;
}
