import "server-only";
import { asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { getEvent, type EventData } from "./events";
import { HttpError } from "./http";
import { classReadiness, studentReport, type AttemptRow, type StudentRow } from "./readiness";

export async function loadClass(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new HttpError("NOT_FOUND", "Kelas tidak ditemukan.");
  const cls = await db.query.classes.findFirst({ where: eq(schema.classes.id, id) });
  if (!cls) throw new HttpError("NOT_FOUND", "Kelas tidak ditemukan.");
  const event = getEvent(cls.eventSlug);
  if (!event) throw new HttpError("NOT_FOUND", `Acara ${cls.eventSlug} tidak ada.`);
  const [plan, studentRows] = await Promise.all([
    db.select().from(schema.rolePlans).where(eq(schema.rolePlans.classId, id)),
    db.select().from(schema.students).where(eq(schema.students.classId, id)).orderBy(asc(schema.students.position)),
  ]);
  return { cls, event, plan, students: studentRows };
}

export function toStudentRow(s: typeof schema.students.$inferSelect): StudentRow {
  return { id: s.id, name: s.name, role_id: s.roleId, is_backup: s.isBackup };
}

/** Laporan per siswa (PRD §2.8) beserta status kesiapan acara dan evaluasi yang tersimpan. */
export async function classReports(id: string) {
  const { cls, event, students } = await loadClass(id);
  const ids = students.map((s) => s.id);
  const [attemptRows, evals] = ids.length
    ? await Promise.all([
        db.select().from(schema.practiceAttempts).where(inArray(schema.practiceAttempts.studentId, ids)),
        db.select().from(schema.evaluations).where(inArray(schema.evaluations.studentId, ids)),
      ])
    : [[], []];
  const attempts: AttemptRow[] = attemptRows.map((a) => ({
    student_id: a.studentId,
    turn_id: a.turnId,
    score: a.score,
    missing: a.missingWords,
    input_text: a.inputText,
    created_at: a.createdAt,
  }));
  const reports = students.map((s) => studentReport(event, toStudentRow(s), attempts));
  return {
    cls,
    event,
    reports,
    readiness: classReadiness(event, reports),
    evaluations: Object.fromEntries(evals.map((e) => [e.studentId, e])),
  };
}

export function roleName(event: EventData, roleId: string): string {
  return event.roles.find((r) => r.id === roleId)?.name ?? roleId;
}
