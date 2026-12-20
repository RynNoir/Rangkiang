import { boolean, customType, date, integer, jsonb, pgTable, primaryKey, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

/** PRD §6.3. Kuis dan tabel readiness ditunda: latihan MVP hanya menilai kesesuaian kalimat. */

export const eventsCache = pgTable("events_cache", {
  slug: text("slug").primaryKey(),
  knowledgeJson: jsonb("knowledge_json").notNull(),
  generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Akun guru dan siswa (v3.1): nama pengguna + kata sandi (scrypt). */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  username: text("username").notNull().unique(),
  displayName: text("display_name").notNull(),
  role: text("role").$type<"guru" | "siswa">().notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Sesi login; yang disimpan hanya hash SHA-256 dari token cookie. */
export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const classes = pgTable("classes", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** Guru pemilik; null hanya untuk data sebelum v3.1 (tidak tampil ke siapa pun). */
  teacherId: uuid("teacher_id").references(() => users.id, { onDelete: "cascade" }),
  eventSlug: text("event_slug").notNull(),
  name: text("name").notNull(),
  /** Keunikan acara versi guru (bebas, opsional); dipakai AI untuk mengusulkan nama. */
  uniqueness: text("uniqueness"),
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

/** Keanggotaan siswa di kelas. roleId null = sudah bergabung, belum dibagi peran. */
export const students = pgTable(
  "students",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    classId: uuid("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    roleId: text("role_id"),
    isBackup: boolean("is_backup").notNull().default(false),
    position: integer("position").notNull(),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("students_class_user").on(t.classId, t.userId)],
);

/** Rekaman suara siswa per giliran (maks ~2 MB), dinilai AI lewat transkripsi lalu kesesuaian kalimat. */
export const recordings = pgTable("recordings", {
  id: uuid("id").primaryKey().defaultRandom(),
  studentId: uuid("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  unitId: text("unit_id").notNull(),
  turnId: text("turn_id").notNull(),
  mime: text("mime").notNull(),
  audio: bytea("audio").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  transcript: text("transcript"),
  score: integer("score"),
  /** dinilai = AI menyalin dan kode menilai; menunggu = AI belum tersedia, guru menilai dengan mendengar. */
  aiStatus: text("ai_status").$type<"dinilai" | "menunggu" | "gagal">().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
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
  /** "ketik" atau "suara" (transkripsi rekaman). */
  source: text("source").$type<"ketik" | "suara">().notNull().default("ketik"),
  recordingId: uuid("recording_id").references(() => recordings.id, { onDelete: "set null" }),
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
