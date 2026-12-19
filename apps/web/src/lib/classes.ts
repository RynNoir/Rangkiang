import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { getEvent, type EventData } from "./events";
import { HttpError } from "./http";
import { classReadiness, studentReport, type AttemptRow, type StudentRow } from "./readiness";

const UUID = /^[0-9a-f-]{36}$/i;

/** Kelas milik guru ini. Kelas guru lain dijawab "tidak ditemukan" agar keberadaannya tidak bocor. */
export async function loadClass(id: string, teacherId: string) {
  if (!UUID.test(id)) throw new HttpError("NOT_FOUND", "Kelas tidak ditemukan.");
  const cls = await db.query.classes.findFirst({ where: and(eq(schema.classes.id, id), eq(schema.classes.teacherId, teacherId)) });
  if (!cls) throw new HttpError("NOT_FOUND", "Kelas tidak ditemukan.");
  const event = getEvent(cls.eventSlug);
  if (!event) throw new HttpError("NOT_FOUND", `Acara ${cls.eventSlug} tidak ada.`);
  const [plan, studentRows] = await Promise.all([
    db.select().from(schema.rolePlans).where(eq(schema.rolePlans.classId, id)),
    db.select().from(schema.students).where(eq(schema.students.classId, id)).orderBy(asc(schema.students.position)),
  ]);
  return { cls, event, plan, students: studentRows };
}

type Student = typeof schema.students.$inferSelect;

export function toStudentRow(s: Student & { roleId: string }): StudentRow {
  return { id: s.id, name: s.name, role_id: s.roleId, is_backup: s.isBackup };
}

export function toAttemptRow(a: typeof schema.practiceAttempts.$inferSelect): AttemptRow {
  return { student_id: a.studentId, turn_id: a.turnId, score: a.score, missing: a.missingWords, input_text: a.inputText, created_at: a.createdAt };
}

export const hasRole = (s: Student): s is Student & { roleId: string } => s.roleId !== null;

/** Keanggotaan milik akun siswa ini, beserta kelas dan acaranya. */
export async function loadMembership(studentId: string, userId: string) {
  if (!UUID.test(studentId)) throw new HttpError("NOT_FOUND", "Kelas tidak ditemukan.");
  const student = await db.query.students.findFirst({ where: and(eq(schema.students.id, studentId), eq(schema.students.userId, userId)) });
  if (!student) throw new HttpError("NOT_FOUND", "Kelas tidak ditemukan.");
  const cls = (await db.query.classes.findFirst({ where: eq(schema.classes.id, student.classId) }))!;
  const event = getEvent(cls.eventSlug);
  if (!event) throw new HttpError("NOT_FOUND", `Acara ${cls.eventSlug} tidak ada.`);
  return { student, cls, event };
}

/** Laporan per siswa (PRD §2.8) beserta status kesiapan acara dan evaluasi yang tersimpan. */
export async function classReports(id: string, teacherId: string) {
  const { cls, event, students: all } = await loadClass(id, teacherId);
  const students = all.filter(hasRole);
  const ids = students.map((s) => s.id);
  const [attemptRows, evals] = ids.length
    ? await Promise.all([
        db.select().from(schema.practiceAttempts).where(inArray(schema.practiceAttempts.studentId, ids)),
        db.select().from(schema.evaluations).where(inArray(schema.evaluations.studentId, ids)),
      ])
    : [[], []];
  const attempts = attemptRows.map(toAttemptRow);
  const reports = students.map((s) => studentReport(event, toStudentRow(s), attempts));
  return {
    cls,
    event,
    reports,
    /** Sudah bergabung tetapi belum dibagi peran. */
    waiting: all.filter((s) => !hasRole(s)),
    readiness: classReadiness(event, reports),
    evaluations: Object.fromEntries(evals.map((e) => [e.studentId, e])),
  };
}

export function roleName(event: EventData, roleId: string): string {
  return event.roles.find((r) => r.id === roleId)?.name ?? roleId;
}
