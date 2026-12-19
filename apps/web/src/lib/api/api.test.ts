import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "./index";
import { resetMock } from "./mock";
import { expressionInputSchema, userSchema, type EventInput } from "./schemas";

const INPUT: EventInput = {
  event_type: "Makan Bajamba",
  education_level: "SD",
  class: "V",
  participants: 90,
  duration_minutes: 180,
  budget: 2_000_000,
  objective: "Mengenalkan tradisi dan nilai kebersamaan",
};

beforeEach(resetMock);
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("mock mengikuti kontrak", () => {
  it("menghasilkan rencana yang lolos pemeriksaan", async () => {
    const plan = await api.generateEvent(INPUT);

    expect(plan.validation.passed).toBe(true);
    expect(plan.student_groups.reduce((sum, group) => sum + group.student_count, 0)).toBe(90);
    expect(plan.rundown.reduce((sum, row) => sum + row.duration_minutes, 0)).toBe(180);
    expect(plan.budget.remaining).toBe(2_000_000 - plan.budget.total);
  });

  it("melaporkan pelanggaran saat anggaran tidak cukup", async () => {
    const plan = await api.generateEvent({ ...INPUT, budget: 500_000 });

    expect(plan.validation.passed).toBe(false);
    expect(plan.validation.violations).toHaveLength(1);
    expect(plan.budget.remaining).toBeLessThan(0);
  });

  it("menyimpan acara satu kali dan mencatatnya di riwayat", async () => {
    const plan = await api.generateEvent(INPUT);
    const first = await api.saveEvent(plan.generation_id);
    const second = await api.saveEvent(plan.generation_id);

    expect(second.id).toBe(first.id);
    expect((await api.listEvents()).meta.total).toBe(1);
    expect((await api.getEvent(first.id)).plan.budget.total).toBe(plan.budget.total);
    expect((await api.listHistory(1, "event_plan")).data[0]?.event_id).toBe(first.id);
    expect((await api.getHistory(plan.generation_id)).type).toBe("event_plan");
  });

  it("tidak pernah memberi status verified pada ungkapan", async () => {
    const verified = await api.generateExpression({ type: "petatah_petitih", context: "kebersamaan", mode: "verified" });
    const creative = await api.generateExpression({ type: "petatah_petitih", context: "kebersamaan", mode: "creative" });
    const draft = await api.generateExpression({ type: "pasambahan", context: "pembukaan" });

    expect(verified.verification_status).toBe("not_found");
    expect(creative.expressions[0]).toMatchObject({ verification_status: "ai_generated", label: expect.any(String) });
    expect(draft.pasambahan_draft).not.toBeNull();
  });

  it("melayani auth dan tanya jawab", async () => {
    expect((await api.login({ email: "guru@example.com", password: "rahasia123" })).token_type).toBe("Bearer");
    expect((await api.getMe()).id).toBe(1);
    await expect(api.logout()).resolves.toBeNull();
    expect((await api.askAssistant("Apa itu carano?")).confidence_label).toBe("source_supported");
    expect((await api.askAssistant("Topik yang tidak ada")).sources).toEqual([]);
  });

  it("mengubah error API menjadi ApiError", async () => {
    await expect(api.askAssistant("error 503")).rejects.toMatchObject({ code: "AI_SERVICE_UNAVAILABLE", status: 503 });
    await expect(api.getEvent(99)).rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });
  });
});

describe("client ke backend sungguhan", () => {
  async function realRequest(fetchMock: typeof fetch) {
    vi.stubEnv("NEXT_PUBLIC_API_MOCK", "false");
    vi.stubGlobal("fetch", fetchMock);
    return (await import("./client")).request;
  }

  it("membaca pesan per field dan Retry-After", async () => {
    const body = { success: false, error: { code: "VALIDATION_ERROR", message: "Salah", details: { budget: ["Minimal 1."] } } };
    vi.resetModules();
    const send = await realRequest(async () => Response.json(body, { status: 422, headers: { "Retry-After": "30" } }));
    const error = await send("/me", userSchema).catch((reason: unknown) => reason as api.ApiError);

    expect(error).toMatchObject({ code: "VALIDATION_ERROR", status: 422, retryAfterSeconds: 30 });
    expect((error as api.ApiError).fieldError("budget")).toBe("Minimal 1.");
    expect((error as api.ApiError).fieldError("class")).toBeUndefined();
  });

  it("membedakan koneksi putus, timeout, dan pembatalan", async () => {
    vi.resetModules();
    const offline = await realRequest(async () => Promise.reject(new TypeError("fetch failed")));
    await expect(offline("/me", userSchema)).rejects.toMatchObject({ code: "NETWORK_ERROR" });

    vi.resetModules();
    const hanging = await realRequest(
      (_url, init) => new Promise((_, reject) => init?.signal?.addEventListener("abort", () => reject(init.signal?.reason))),
    );
    await expect(hanging("/me", userSchema, { timeoutMs: 5 })).rejects.toMatchObject({ code: "TIMEOUT" });

    const controller = new AbortController();
    const pending = hanging("/me", userSchema, { signal: controller.signal });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  });

  it("menolak respons yang tidak sesuai kontrak", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    vi.resetModules();
    const send = await realRequest(async () => Response.json({ success: true, data: { id: "1" } }));
    await expect(send("/me", userSchema)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  });
});

it("mewajibkan mode untuk petatah-petitih saja", () => {
  expect(expressionInputSchema.safeParse({ type: "petatah_petitih", context: "syukur" }).success).toBe(false);
  expect(expressionInputSchema.safeParse({ type: "pasambahan", context: "syukur" }).success).toBe(true);
});
