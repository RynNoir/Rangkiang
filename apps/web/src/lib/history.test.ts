import { describe, expect, it } from "vitest";
import { historyHref, historyTitle, historyTypeLabel } from "./history";

describe("riwayat", () => {
  it.each([
    [{ type: "event_plan", input: { event_type: "Makan Bajamba" } }, "Makan Bajamba", "Rencana acara"],
    [{ type: "assistant_query", input: { question: "Apa itu bajamba?" } }, "Apa itu bajamba?", "Tanya BAM"],
    [{ type: "expression", input: { type: "pasambahan", context: "Pembukaan" } }, "Pembukaan", "Pasambahan"],
    [{ type: "expression", input: { type: "petatah_petitih" } }, "Petatah-petitih", "Petatah-petitih"],
    [{ type: "assistant_query", input: { question: 5 } }, "Tanya BAM", "Tanya BAM"],
  ] as const)("judul dan jenis %#", (entry, title, label) => {
    expect(historyTitle(entry)).toBe(title);
    expect(historyTypeLabel(entry)).toBe(label);
  });

  it("membuka acara bila rencananya sudah disimpan", () => {
    expect(historyHref({ id: 7, event_id: null })).toBe("/history/7");
    expect(historyHref({ id: 7, event_id: 3 })).toBe("/assistant/event-planner/3");
  });
});
