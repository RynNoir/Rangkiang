import { boolean, date, integer, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** PRD §6.3. Kuis dan tabel readiness ditunda: latihan MVP hanya menilai kesesuaian kalimat. */

export const eventsCache = pgTable("events_cache", {
  slug: text("slug").primaryKey(),
  knowledgeJson: jsonb("knowledge_json").notNull(),
  generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const classes = pgTable("classes", {
  id: uuid("id").primaryKey().defaultRandom(),
  eventSlug: text("event_slug").notNull(),
  name: text("name").notNull(),
  level: text("level").notNull(),
  performDate: date("perform_date"),
  studentCount: integer("student_count"),
  /** Kode kelas untuk siswa (6 huruf/angka tanpa yang mudah tertukar). */
  code: text("code").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rolePlans = pgTable(
  "role_plans",
  {
    classId: uuid("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
    roleId: text("role_id").notNull(),
    count: integer("count").notNull(),
    reason: text("reason").notNull(),
  },
  (t) => [primaryKey({ columns: [t.classId, t.roleId] })],
);

export const students = pgTable("students", {
  id: uuid("id").primaryKey().defaultRandom(),
  classId: uuid("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  roleId: text("role_id").notNull(),
  isBackup: boolean("is_backup").notNull().default(false),
  position: integer("position").notNull(),
});

export const practiceAttempts = pgTable("practice_attempts", {
  id: uuid("id").primaryKey().defaultRandom(),
  studentId: uuid("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  unitId: text("unit_id").notNull(),
  turnId: text("turn_id").notNull(),
  inputText: text("input_text").notNull(),
  score: integer("score").notNull(),
  status: text("status").notNull(),
  missingWords: jsonb("missing_words").$type<string[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export interface AiEvaluation {
  strengths: string[];
  improve: string[];
  note: string;
  /** "ai" bila narasi dari Gemini lolos validator, "template" bila fallback kode. */
  origin: "ai" | "template";
}

export const evaluations = pgTable("evaluations", {
  studentId: uuid("student_id").primaryKey().references(() => students.id, { onDelete: "cascade" }),
  aiSummaryJson: jsonb("ai_summary_json").$type<AiEvaluation>(),
  aiSuggestedGrade: integer("ai_suggested_grade"),
  teacherGrade: integer("teacher_grade"),
  teacherNote: text("teacher_note"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
