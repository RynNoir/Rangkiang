import { describe, expect, it } from "vitest";
import { eventInputSchema } from "./api/schemas";
import { EMPTY_EVENT_FORM, eventFormSchema, type EventFormValues } from "./event-form";
import { formatDate, formatDuration, formatRupiah, parseInteger } from "./format";

const DEMO: EventFormValues = {
  ...EMPTY_EVENT_FORM,
  event_type: " Makan Bajamba ",
  education_level: "SD",
  class: "V",
  participants: "90",
  duration_minutes: "180",
  budget: "Rp2.000.000",
  objective: "Mengenalkan tradisi dan nilai kebersamaan",
};

function messages(values: EventFormValues): Record<string, string> {
  const result = eventFormSchema.safeParse(values);
  return Object.fromEntries((result.error?.issues ?? []).map((issue) => [issue.path.join("."), issue.message]));
}

describe("eventFormSchema", () => {
  it("mengubah skenario demo menjadi EventInput", () => {
    expect(eventFormSchema.parse(DEMO)).toEqual({
      event_type: "Makan Bajamba",
      education_level: "SD",
      class: "V",
      participants: 90,
      duration_minutes: 180,
      budget: 2_000_000,
      objective: "Mengenalkan tradisi dan nilai kebersamaan",
      school_name: null,
      event_date: null,
      location: null,
      available_equipment: null,
      additional_requirements: null,
    });
  });

  it("menghasilkan isian yang sah menurut kontrak API", () => {
    const input = eventFormSchema.parse({ ...DEMO, available_equipment: "Tikar" });
    expect(eventInputSchema.parse(input)).toEqual(input);
  });

  it("memecah perlengkapan per baris", () => {
    const input = eventFormSchema.parse({ ...DEMO, available_equipment: "Tikar\n\n  Dulang \n", event_date: "2027-01-15" });
    expect(input.available_equipment).toEqual(["Tikar", "Dulang"]);
    expect(input.event_date).toBe("2027-01-15");
  });

  it("menandai semua kolom wajib yang kosong", () => {
    expect(Object.keys(messages(EMPTY_EVENT_FORM)).sort()).toEqual(
      ["budget", "class", "duration_minutes", "education_level", "event_type", "objective", "participants"],
    );
  });

  it.each([
    ["participants", "0", "Isi jumlah siswa dengan angka, misalnya 90."],
    ["participants", "5001", "Maksimal 5.000 siswa."],
    ["participants", "-3", "Isi jumlah siswa dengan angka, misalnya 90."],
    ["duration_minutes", "1441", "Maksimal 1.440 menit, yaitu 24 jam."],
    ["budget", "dua juta", "Isi anggaran dengan angka, misalnya 2.000.000."],
    ["available_equipment", "a".repeat(256), "Tiap perlengkapan maksimal 255 karakter."],
  ])("menolak %s = %s", (field, value, message) => {
    expect(messages({ ...DEMO, [field]: value })).toEqual({ [field]: message });
  });
});

describe("format", () => {
  it.each([
    ["2000000", 2_000_000],
    ["2.000.000", 2_000_000],
    ["Rp 2.000.000", 2_000_000],
    ["1.5", null],
    ["1,5", null],
    ["", null],
  ])("parseInteger(%s)", (text, expected) => expect(parseInteger(text)).toBe(expected));

  it("menulis tanggal", () => expect(formatDate("2027-01-15")).toBe("15 Januari 2027"));

  it("menulis rupiah dan durasi", () => {
    expect(formatRupiah(-150_000)).toBe("-Rp150.000");
    expect([45, 180, 150].map(formatDuration)).toEqual(["45 menit", "3 jam", "2 jam 30 menit"]);
  });
});
