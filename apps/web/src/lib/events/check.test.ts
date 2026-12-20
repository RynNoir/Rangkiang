import { describe, expect, it } from "vitest";
import { checkData } from "./check";
import { events, sources, sourceTexts } from "./index";

describe("checkData", () => {
  it("passes on the shipped data", () => {
    expect(checkData(events, sources, sourceTexts)).toEqual([]);
  });

  it("rejects a demo unit that still holds the placeholder", () => {
    const ev = structuredClone(events[1]);
    const unit = ev.units.find((u) => u.demo)!;
    unit.turns[0].text = "ISI_DARI_SUMBER";
    const errors = checkData([ev], sources, sourceTexts);
    expect(errors.some((e) => e.includes("ISI_DARI_SUMBER"))).toBe(true);
  });

  it("rejects a turn whose text differs from the source page", () => {
    const ev = structuredClone(events[0]);
    const turn = ev.units.find((u) => u.demo)!.turns[0];
    turn.text = `${turn.text} kato-tambahan`;
    expect(checkData([ev], sources, sourceTexts).some((e) => e.includes("tidak verbatim"))).toBe(true);
  });

  it("rejects an empty demo unit and an unknown source", () => {
    const ev = structuredClone(events[0]);
    const unit = ev.units.find((u) => u.demo)!;
    unit.turns = [];
    unit.source_id = "karangan";
    const errors = checkData([ev], sources, sourceTexts);
    expect(errors).toContain("batagak-panghulu/bp-manyampaikan-maksud: unit demo belum punya giliran");
    expect(errors.some((e) => e.includes('"karangan"'))).toBe(true);
  });

  it("rejects a turn without an Indonesian meaning or its origin", () => {
    const ev = structuredClone(events[0]);
    const turn = ev.units.find((u) => u.demo)!.turns[0];
    turn.meaning_origin = null;
    expect(checkData([ev], sources, sourceTexts).some((e) => e.includes("arti bahasa Indonesia"))).toBe(true);
  });
});
