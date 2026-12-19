import { describe, expect, it } from "vitest";
import { expressionInputSchema } from "./api/schemas";
import { draftCopyText, expressionCopyText, pasambahanFormSchema, petatahFormSchema } from "./expression-form";

const PETATAH = { context: " kebersamaan ", mode: "creative", purpose: "", education_level: "SD", language: "Minangkabau" } as const;

describe("form ungkapan", () => {
  it("mode sumber hanya mengirim tema", () => {
    expect(petatahFormSchema.parse({ ...PETATAH, mode: "verified" })).toEqual({
      type: "petatah_petitih",
      mode: "verified",
      context: "kebersamaan",
    });
  });

  it("kolom kosong tidak ikut terkirim sebagai null", () => {
    const input = petatahFormSchema.parse(PETATAH);
    expect(JSON.parse(JSON.stringify(input))).toEqual({
      type: "petatah_petitih",
      mode: "creative",
      context: "kebersamaan",
      education_level: "SD",
      language: "Minangkabau",
    });
    expect(expressionInputSchema.safeParse(input).success).toBe(true);
  });

  it("pasambahan sah menurut kontrak dan menolak acara kosong", () => {
    const values = { context: "Pembukaan", purpose: "", speaker_role: "Guru", audience: "", length: "medium", language: "" } as const;
    expect(expressionInputSchema.safeParse(pasambahanFormSchema.parse(values)).success).toBe(true);
    expect(pasambahanFormSchema.safeParse({ ...values, context: " " }).success).toBe(false);
  });
});

describe("teks salinan", () => {
  it("selalu membawa label dan sumber", () => {
    const row = { text: "Teks", meaning: "Arti", interpretation: "", usage_context: "" };
    expect(expressionCopyText({ ...row, source: null, verification_status: "ai_generated", label: "Buatan AI" })).toBe(
      "Teks\n\nArti: Arti\n\nBuatan AI",
    );
    expect(
      expressionCopyText({
        ...row,
        source: { document_title: "Dokumen", page: 3, verification_status: "verified" },
        verification_status: "verified",
        label: null,
      }),
    ).toBe("Teks\n\nArti: Arti\n\nSumber: Dokumen, halaman 3");
    expect(draftCopyText({ opening: "A", main_script: "B", closing: "C", explanation: "D" }, null)).toBe("A\n\nB\n\nC\n\nDraf buatan AI.");
  });
});
