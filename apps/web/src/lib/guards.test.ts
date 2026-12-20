import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { rateLimit } = await import("./rate-limit");
const { keywordMatch } = await import("./ai/event-match");
const { templateNames, checkName, ideasFor } = await import("./ai/event-name");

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

describe("nama acara unik", () => {
  const bajamba = { event: { slug: "makan-bajamba", name: "Makan Bajamba", tagline: "Makan bersama dalam alek.", simulation: false }, levelLabel: "SMP VIII", uniqueness: "syukuran panen padi kelas 8, digabung pentas seni" };
  const panghulu = { event: { slug: "batagak-panghulu", name: "Batagak Panghulu", tagline: "Simulasi.", simulation: true }, levelLabel: "SMP IX", uniqueness: "" };

  it("templat memberi dua nama berbeda dari nama acara, jenjang, dan keunikan", () => {
    expect(templateNames(bajamba)).toEqual(["Makan Bajamba SMP VIII: Syukuran panen padi kelas 8", "Makan Bajamba Bertema Syukuran panen padi kelas 8"]);
    expect(templateNames(panghulu)).toEqual(["Simulasi Batagak Panghulu SMP IX", "Gelar Simulasi Batagak Panghulu SMP IX"]);
  });

  it("setiap acara punya referensi nama dari internet beserta tautannya", () => {
    for (const slug of ["makan-bajamba", "batagak-panghulu", "babako", "batagak-rumah"]) {
      const refs = ideasFor(slug);
      expect(refs.length).toBeGreaterThan(0);
      refs.forEach((r) => expect(r.url).toMatch(/^https:\/\//));
    }
  });

  it("nama AI wajib memuat nama acara dan tidak menambah angka", () => {
    expect(checkName("Pesta Panen Makan Bajamba Kelas 8", bajamba)).toEqual([]);
    expect(checkName("Pesta Panen Raya", bajamba).join(" ")).toMatch(/wajib memuat/);
    expect(checkName("Makan Bajamba Panen 2027", bajamba).join(" ")).toMatch(/Angka 2027/);
  });

  it("acara simulasi wajib tetap disebut simulasi", () => {
    expect(checkName("Batagak Panghulu Kelas IX", panghulu).join(" ")).toMatch(/Simulasi/);
    expect(checkName("Simulasi Batagak Panghulu Kelas IX", panghulu)).toEqual([]);
  });
});
