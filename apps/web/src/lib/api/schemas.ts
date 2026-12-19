/** Bentuk data mengikuti packages/api-contracts/openapi.yaml v0.3.0-draft. */
import { z } from "zod";

// ---------- Auth ----------

export const userSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  email: z.string(),
  created_at: z.string(),
});

export const authTokenSchema = z.object({
  user: userSchema,
  token: z.string(),
  token_type: z.literal("Bearer"),
});

export const loginInputSchema = z.object({
  email: z.email("Masukkan alamat email yang benar."),
  password: z.string().min(1, "Masukkan kata sandi."),
});

export const registerInputSchema = z.object({
  name: z.string().trim().min(1, "Masukkan nama Anda.").max(255, "Nama maksimal 255 karakter."),
  email: z.email("Masukkan alamat email yang benar.").max(255, "Email maksimal 255 karakter."),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter.")
    .max(72, "Kata sandi maksimal 72 karakter."),
});

// ---------- Sumber ----------

export const sourceSchema = z.object({
  document_title: z.string(),
  page: z.number().int().nullish(),
  verification_status: z.enum(["verified", "unverified"]),
});

// ---------- Tanya BAM ----------

export const assistantAnswerSchema = z.object({
  answer: z.string(),
  sources: z.array(sourceSchema),
  related_entities: z.array(z.string()),
  confidence_label: z.enum(["source_supported", "not_found"]),
});

// ---------- Acara ----------

export const eventInputSchema = z.object({
  event_type: z.string().trim().min(2).max(200),
  education_level: z.string().trim().min(1).max(50),
  class: z.string().trim().min(1).max(50),
  participants: z.number().int().min(1).max(5000),
  duration_minutes: z.number().int().min(1).max(1440),
  budget: z.number().int().min(1).max(1_000_000_000_000),
  objective: z.string().trim().min(3).max(1000),
  school_name: z.string().trim().max(200).nullish(),
  event_date: z.iso.date().nullish(),
  location: z.string().trim().max(200).nullish(),
  available_equipment: z.array(z.string().trim().min(1).max(255)).max(100).nullish(),
  additional_requirements: z.string().trim().max(2000).nullish(),
});

export const eventPlanSchema = z.object({
  event_concept: z.object({
    name: z.string(),
    description: z.string(),
    objectives: z.array(z.string()),
    cultural_values: z.array(z.string()),
    learning_targets: z.array(z.string()),
  }),
  curriculum_mapping: z.array(
    z.object({
      education_level: z.string(),
      class_phase: z.string(),
      topic: z.string(),
      relation_to_objective: z.string(),
      reference: z.string().nullable(),
      status: z.enum(["sourced", "suggestion"]),
    }),
  ),
  rundown: z.array(
    z.object({
      activity: z.string(),
      // Pada rencana yang gagal validasi, jam bisa berisi teks yang tidak valid.
      start_time: z.string(),
      end_time: z.string(),
      duration_minutes: z.number().int(),
      person_in_charge: z.string(),
      description: z.string(),
    }),
  ),
  student_groups: z.array(
    z.object({
      group_name: z.string(),
      student_count: z.number().int(),
      responsibility: z.string(),
      equipment: z.array(z.string()),
    }),
  ),
  equipment: z.array(
    z.object({
      item: z.string(),
      quantity: z.number().int(),
      unit_price: z.number().int(),
      notes: z.string(),
      subtotal: z.number().int(),
    }),
  ),
  budget: z.object({
    items: z.array(
      z.object({
        item: z.string(),
        quantity: z.number().int(),
        unit_cost: z.number().int(),
        subtotal: z.number().int(),
      }),
    ),
    total: z.number().int(),
    available: z.number().int(),
    remaining: z.number().int(),
    currency: z.literal("IDR"),
  }),
  cultural_scripts: z.array(
    z.object({
      kind: z.enum(["opening", "mc", "cultural_introduction", "petatah_petitih", "closing"]),
      content: z.string(),
      source: z.string().nullable(),
      verification_status: z.enum(["verified", "unverified"]),
    }),
  ),
  evaluation: z.object({
    indicators: z.array(z.object({ aspect: z.string(), indicator: z.string() })),
    teacher_notes: z.string(),
    improvement_suggestions: z.array(z.string()),
  }),
  sources: z.array(sourceSchema),
  validation: z.object({
    passed: z.boolean(),
    violations: z.array(z.string()),
    warnings: z.array(z.string()),
    revision_count: z.number().int(),
  }),
});

export const generatedEventPlanSchema = eventPlanSchema.extend({
  generation_id: z.number().int(),
});

export const eventSchema = z.object({
  id: z.number().int(),
  generation_id: z.number().int(),
  event_type: z.string(),
  education_level: z.string(),
  class: z.string(),
  participants: z.number().int(),
  duration_minutes: z.number().int(),
  budget: z.number().int(),
  objective: z.string(),
  school_name: z.string().nullable(),
  event_date: z.string().nullable(),
  location: z.string().nullable(),
  available_equipment: z.array(z.string()).nullable(),
  additional_requirements: z.string().nullable(),
  created_at: z.string(),
});

export const eventDetailSchema = eventSchema.extend({ plan: eventPlanSchema });

// ---------- Petatah-petitih dan Pasambahan ----------

export const expressionInputSchema = z
  .object({
    type: z.enum(["petatah_petitih", "pasambahan"]),
    context: z.string().trim().min(2).max(500),
    mode: z.enum(["verified", "creative"]).optional(),
    purpose: z.string().trim().max(500).nullish(),
    education_level: z.string().trim().max(50).nullish(),
    language: z.string().trim().max(50).nullish(),
    speaker_role: z.string().trim().max(100).nullish(),
    audience: z.string().trim().max(200).nullish(),
    length: z.enum(["short", "medium", "long"]).nullish(),
  })
  .refine((input) => input.type === "pasambahan" || input.mode !== undefined, {
    path: ["mode"],
    message: "Pilih jenis ungkapan.",
  });

export const expressionResultSchema = z.object({
  expressions: z.array(
    z.object({
      text: z.string(),
      meaning: z.string(),
      interpretation: z.string(),
      usage_context: z.string(),
      source: sourceSchema.nullable(),
      verification_status: z.enum(["verified", "unverified", "ai_generated"]),
      /** Terisi untuk `unverified` dan `ai_generated`. Wajib ditampilkan. */
      label: z.string().nullable(),
    }),
  ),
  pasambahan_draft: z
    .object({
      opening: z.string(),
      main_script: z.string(),
      closing: z.string(),
      explanation: z.string(),
    })
    .nullable(),
  sources: z.array(sourceSchema),
  verification_status: z.enum(["verified", "unverified", "ai_generated", "not_found"]),
  /** Wajib ditampilkan bila terisi. */
  notice: z.string().nullable(),
});

// ---------- Riwayat ----------

export const generationTypeSchema = z.enum(["assistant_query", "event_plan", "expression"]);

export const historySchema = z.object({
  id: z.number().int(),
  type: generationTypeSchema,
  input: z.record(z.string(), z.unknown()),
  event_id: z.number().int().nullable(),
  created_at: z.string(),
});

export const historyDetailSchema = historySchema.extend({
  output: z.record(z.string(), z.unknown()),
});

// ---------- Amplop respons ----------

export const paginationMetaSchema = z.object({
  current_page: z.number().int(),
  last_page: z.number().int(),
  per_page: z.number().int(),
  total: z.number().int(),
});

export const errorResponseSchema = z.object({
  success: z.literal(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.record(z.string(), z.unknown()),
  }),
});

export type User = z.infer<typeof userSchema>;
export type AuthToken = z.infer<typeof authTokenSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;
export type RegisterInput = z.infer<typeof registerInputSchema>;
export type Source = z.infer<typeof sourceSchema>;
export type AssistantAnswer = z.infer<typeof assistantAnswerSchema>;
export type EventInput = z.infer<typeof eventInputSchema>;
export type EventPlan = z.infer<typeof eventPlanSchema>;
export type GeneratedEventPlan = z.infer<typeof generatedEventPlanSchema>;
export type EventSummary = z.infer<typeof eventSchema>;
export type EventDetail = z.infer<typeof eventDetailSchema>;
export type ExpressionInput = z.infer<typeof expressionInputSchema>;
export type ExpressionResult = z.infer<typeof expressionResultSchema>;
export type GenerationType = z.infer<typeof generationTypeSchema>;
export type History = z.infer<typeof historySchema>;
export type HistoryDetail = z.infer<typeof historyDetailSchema>;
export type PaginationMeta = z.infer<typeof paginationMetaSchema>;
