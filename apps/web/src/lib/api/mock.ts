/**
 * Pengganti backend untuk pengembangan UI (NEXT_PUBLIC_API_MOCK=true).
 * Semua isi bertanda [Contoh] dan tidak pernah "verified": ini bukan pengetahuan budaya atau sumber nyata.
 *
 * Cara memicu kondisi gagal:
 * - anggaran acara di bawah Rp10.000 per siswa + Rp250.000 → validation.passed = false
 * - pertanyaan yang memuat "tidak ada" → confidence_label = not_found
 * - masuk dengan kata sandi "salah" → INVALID_CREDENTIALS
 * - daftar dengan email terpakai@example.com → VALIDATION_ERROR pada email
 * - teks yang memuat "error 503" → AI service tidak tersedia
 */
import type { EventDetail, EventInput, EventPlan, ExpressionInput, HistoryDetail, Source } from "./schemas";

const DELAY_MS = process.env.NODE_ENV === "test" ? 0 : 900;
const USER = { id: 1, name: "Guru Contoh", email: "guru@example.com", created_at: "2026-12-19T01:00:00Z" };
const SOURCE: Source = {
  document_title: "[Contoh] Judul dokumen, bukan sumber nyata",
  page: null,
  verification_status: "unverified",
};

let history: HistoryDetail[] = [];
let events: EventDetail[] = [];
seed();

export function resetMock(): void {
  history = [];
  events = [];
}

export async function mockFetch(path: string, init: RequestInit): Promise<Response> {
  await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
  init.signal?.throwIfAborted();

  const url = new URL(path, "http://mock");
  const body = typeof init.body === "string" ? JSON.parse(init.body) : {};
  const route = `${init.method ?? "GET"} ${url.pathname}`;

  if (typeof init.body === "string" && init.body.includes("error 503")) {
    return fail(503, "AI_SERVICE_UNAVAILABLE", "Layanan AI sedang tidak tersedia. Silakan coba beberapa saat lagi.");
  }

  switch (route) {
    case "POST /auth/login":
      if (body.password === "salah") return fail(401, "INVALID_CREDENTIALS", "Email atau kata sandi salah.");
      return ok({ user: { ...USER, email: body.email }, token: "mock-token", token_type: "Bearer" });
    case "POST /auth/register":
      if (body.email === "terpakai@example.com") {
        const message = "Email sudah digunakan.";
        return fail(422, "VALIDATION_ERROR", message, { email: [message] });
      }
      return ok({ user: { ...USER, name: body.name, email: body.email }, token: "mock-token", token_type: "Bearer" }, 201);
    case "POST /auth/logout":
      return ok(null);
    case "GET /me":
      return ok(USER);
    case "POST /assistant/query":
      return ok(remember("assistant_query", body, answer(body.question)).output);
    case "POST /expressions/generate":
      return ok(remember("expression", body, expression(body)).output);
    case "POST /events/generate": {
      const entry = remember("event_plan", body, eventPlan(body));
      return ok({ generation_id: entry.id, ...entry.output });
    }
    case "POST /events":
      return save(body.generation_id);
    case "GET /events":
      return page(events, url);
    case "GET /history": {
      const type = url.searchParams.get("type");
      return page(history.filter((entry) => !type || entry.type === type), url);
    }
  }

  const detail = /^GET \/(events|history)\/(\d+)$/.exec(route);
  const found = detail && (detail[1] === "events" ? events : history).find((entry) => entry.id === Number(detail[2]));
  return found ? ok(found) : fail(404, "NOT_FOUND", "Data tidak ditemukan.");
}

/** Isi awal Riwayat: ketiga jenis hasil dan lebih dari satu halaman. */
function seed(): void {
  for (let number = 1; number <= 14; number++) {
    const question = `[Contoh] Pertanyaan ${number}`;
    remember("assistant_query", { question }, answer(question));
  }
  const missing = "[Contoh] Pertanyaan yang tidak ada di sumber";
  remember("assistant_query", { question: missing }, answer(missing));
  for (const input of [
    { type: "pasambahan", context: "[Contoh] Pembukaan acara kelas" },
    { type: "petatah_petitih", mode: "creative", context: "[Contoh] Kebersamaan" },
  ] satisfies ExpressionInput[]) {
    remember("expression", input, expression(input));
  }
}

function ok(data: unknown, status = 200): Response {
  return Response.json({ success: true, data }, { status });
}

function fail(status: number, code: string, message: string, details = {}): Response {
  return Response.json({ success: false, error: { code, message, details } }, { status });
}

function page(rows: unknown[], url: URL): Response {
  const current = Number(url.searchParams.get("page") ?? 1);
  const size = 15;
  return Response.json({
    success: true,
    data: rows.slice((current - 1) * size, current * size),
    meta: {
      current_page: current,
      last_page: Math.max(1, Math.ceil(rows.length / size)),
      per_page: size,
      total: rows.length,
    },
  });
}

function remember(type: HistoryDetail["type"], input: HistoryDetail["input"], output: HistoryDetail["output"]): HistoryDetail {
  const entry: HistoryDetail = {
    id: history.length + 1,
    type,
    input,
    output,
    event_id: null,
    created_at: new Date().toISOString(),
  };
  history = [entry, ...history];
  return entry;
}

function save(generationId: number): Response {
  const entry = history.find((item) => item.id === generationId && item.type === "event_plan");
  if (!entry) return fail(404, "NOT_FOUND", "Data tidak ditemukan.");

  const existing = events.find((event) => event.generation_id === generationId);
  if (existing) return ok(existing);

  const input = entry.input as EventInput;
  const event: EventDetail = {
    ...input,
    school_name: input.school_name ?? null,
    event_date: input.event_date ?? null,
    location: input.location ?? null,
    available_equipment: input.available_equipment ?? null,
    additional_requirements: input.additional_requirements ?? null,
    id: events.length + 1,
    generation_id: generationId,
    created_at: new Date().toISOString(),
    plan: entry.output as EventPlan,
  };
  events = [event, ...events];
  entry.event_id = event.id;
  return ok(event, 201);
}

function answer(question: string) {
  const found = !question.toLowerCase().includes("tidak ada");
  return {
    answer: found
      ? `[Contoh] Jawaban untuk pertanyaan: ${question}`
      : "[Contoh] Informasi ini belum ditemukan dalam sumber yang tersedia.",
    sources: found ? [SOURCE] : [],
    related_entities: found ? ["[Contoh] Pengetahuan terkait"] : [],
    confidence_label: found ? "source_supported" : "not_found",
  };
}

function expression(input: ExpressionInput) {
  const empty = { expressions: [], pasambahan_draft: null, sources: [] };

  if (input.type === "pasambahan") {
    return {
      ...empty,
      pasambahan_draft: {
        opening: "[Contoh] Pembukaan",
        main_script: "[Contoh] Isi naskah",
        closing: "[Contoh] Penutup",
        explanation: "[Contoh] Penjelasan",
      },
      verification_status: "ai_generated",
      notice: "Draf buatan AI. Urutan dan isi adat perlu diperiksa guru atau praktisi.",
    };
  }

  if (input.mode !== "creative") {
    return {
      ...empty,
      verification_status: "not_found",
      notice: "[Contoh] Belum ada ungkapan tervalidasi yang cocok.",
    };
  }

  const label = "AI-generated creative expression — not verified traditional Petatah-Petitih.";
  return {
    ...empty,
    expressions: [
      {
        text: "[Contoh] Ungkapan kreasi AI",
        meaning: "[Contoh] Arti dalam bahasa Indonesia",
        interpretation: "[Contoh] Tafsir",
        usage_context: input.context,
        source: null,
        verification_status: "ai_generated",
        label,
      },
      {
        text: "[Contoh] Ungkapan dari dokumen",
        meaning: "[Contoh] Arti dalam bahasa Indonesia",
        interpretation: "[Contoh] Tafsir",
        usage_context: input.context,
        source: SOURCE,
        verification_status: "unverified",
        label: "Ungkapan tercatat dalam sumber; belum divalidasi validator budaya.",
      },
    ],
    sources: [SOURCE],
    verification_status: "ai_generated",
    notice: `${label} Ungkapan bersumber tetap perlu divalidasi.`,
  };
}

function eventPlan(input: EventInput): EventPlan {
  const items = [
    { item: "[Contoh] Konsumsi per siswa", quantity: input.participants, unit_cost: 10_000 },
    { item: "[Contoh] Perlengkapan kegiatan", quantity: 1, unit_cost: 250_000 },
  ].map((row) => ({ ...row, subtotal: row.quantity * row.unit_cost }));
  const total = items.reduce((sum, row) => sum + row.subtotal, 0);
  const passed = total <= input.budget;

  const groupCount = Math.min(4, input.participants);
  const opening = Math.floor(input.duration_minutes / 6);
  let cursor = 8 * 60;

  return {
    event_concept: {
      name: `[Contoh] ${input.event_type}`,
      description: "[Contoh] Deskripsi kegiatan.",
      objectives: [input.objective],
      cultural_values: ["[Contoh] Nilai budaya"],
      learning_targets: ["[Contoh] Target pembelajaran"],
    },
    curriculum_mapping: [
      {
        education_level: input.education_level,
        class_phase: input.class,
        topic: "[Contoh] Topik terkait",
        relation_to_objective: "[Contoh] Hubungan dengan tujuan kegiatan",
        reference: null,
        status: "suggestion",
      },
    ],
    rundown: [
      ["Pembukaan", opening] as const,
      ["Kegiatan inti", input.duration_minutes - 2 * opening] as const,
      ["Penutup", opening] as const,
    ].map(([name, minutes]) => {
      const start = cursor;
      cursor += minutes;
      return {
        activity: `[Contoh] ${name}`,
        start_time: clock(start),
        end_time: clock(cursor),
        duration_minutes: minutes,
        person_in_charge: "Guru",
        description: "[Contoh] Deskripsi",
      };
    }),
    student_groups: Array.from({ length: groupCount }, (_, index) => ({
      group_name: `Kelompok ${index + 1}`,
      student_count:
        Math.floor(input.participants / groupCount) + (index < input.participants % groupCount ? 1 : 0),
      responsibility: "[Contoh] Tugas kelompok",
      equipment: index === 0 ? ["[Contoh] Tikar", "[Contoh] Dulang"] : [],
    })),
    equipment: items.map(({ unit_cost, ...row }) => ({ ...row, unit_price: unit_cost, notes: "[Contoh] Catatan barang" })),
    budget: { items, total, available: input.budget, remaining: input.budget - total, currency: "IDR" },
    cultural_scripts: [
      { kind: "opening", content: "[Contoh] Naskah pembukaan.", source: null, verification_status: "unverified" },
      { kind: "petatah_petitih", content: "[Contoh] Baris pertama,\n[Contoh] baris kedua.", source: SOURCE.document_title, verification_status: "unverified" },
      { kind: "closing", content: "[Contoh] Naskah penutup.", source: null, verification_status: "unverified" },
    ],
    evaluation: {
      indicators: [{ aspect: "[Contoh] Partisipasi siswa", indicator: "[Contoh] Indikator" }],
      teacher_notes: "[Contoh] Catatan guru",
      improvement_suggestions: ["[Contoh] Saran perbaikan"],
    },
    sources: [SOURCE],
    validation: {
      passed,
      violations: passed
        ? []
        : [`Total anggaran Rp${total.toLocaleString("id-ID")} melebihi anggaran tersedia Rp${input.budget.toLocaleString("id-ID")}.`],
      warnings: ["[Contoh] Rencana ini data contoh, bukan hasil AI."],
      revision_count: passed ? 0 : 2,
    },
  };
}

function clock(minutes: number): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;
}
