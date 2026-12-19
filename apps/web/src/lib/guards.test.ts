import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { rateLimit } = await import("./rate-limit");
const { keywordMatch } = await import("./ai/event-match");

describe("rateLimit", () => {
  it("menolak setelah batas, lalu buka lagi setelah jendela lewat", () => {
    const t = 1_000_000;
    for (let i = 0; i < 3; i++) rateLimit("uji", 3, 60_000, t);
    expect(() => rateLimit("uji", 3, 60_000, t + 1)).toThrow(/Terlalu banyak/);
    expect(() => rateLimit("uji", 3, 60_000, t + 60_000)).not.toThrow();
  });
});

describe("keywordMatch (tanpa AI)", () => {
  it("menemukan acara dari kalimat guru", () => {
    expect(keywordMatch("Saya ingin membuat acara Makan Bajamba untuk kelas 8").slugs).toEqual(["makan-bajamba"]);
    expect(keywordMatch("mau latihan babako").slugs).toEqual(["babako"]);
  });
  it("acara di luar data memberi saran semua acara, bukan acara baru", () => {
    const r = keywordMatch("upacara ngaben");
    expect(r.kind).toBe("suggest");
    expect(r.slugs.length).toBeGreaterThan(0);
  });
});
