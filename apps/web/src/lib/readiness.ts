import type { EventData, Turn, Unit } from "./events";

export type Level = "belum-mulai" | "belum-siap" | "hampir-siap" | "siap" | "tidak-dinilai";

export const LEVEL_LABEL: Record<Level, string> = {
  "belum-mulai": "Belum mulai",
  "belum-siap": "Belum siap",
  "hampir-siap": "Hampir siap",
  siap: "Siap",
  "tidak-dinilai": "Tidak dinilai",
};

export interface StudentRow {
  id: string;
  name: string;
  role_id: string;
  is_backup: boolean;
}

export interface AttemptRow {
  student_id: string;
  turn_id: string;
  score: number;
  missing: string[];
  input_text: string;
  created_at: Date | string;
}

export interface TurnResult {
  turn_id: string;
  text: string;
  core: boolean;
  attempts: number;
  best: number | null;
  /** Kata naskah yang terlewat pada percobaan terbaik. */
  missing: string[];
}

export interface StudentReport {
  student: StudentRow;
  role_name: string;
  speaks: boolean;
  unit: { id: string; name: string } | null;
  turns: TurnResult[];
  attempted: number;
  total: number;
  attempts: number;
  /** Rata-rata berbobot skor terbaik per giliran (giliran inti ×2); giliran belum dicoba = 0. */
  score: number | null;
  level: Level;
  /** Usulan nilai 0–100, dihitung kode dari skor (PRD §9). */
  suggested_grade: number | null;
  weakest: TurnResult[];
}

/** Unit demo yang dilatih sebuah peran berbicara. */
export function unitForRole(event: EventData, roleId: string): Unit | undefined {
  return event.units.find((u) => u.status === "ready" && u.roles.includes(roleId) && u.turns.some((t) => t.role_id === roleId));
}

export function turnsForRole(unit: Unit, roleId: string): Turn[] {
  return unit.turns.filter((t) => t.role_id === roleId);
}

export function levelFor(score: number, attempted: number, total: number): Level {
  if (attempted === 0) return "belum-mulai";
  if (score < 60) return "belum-siap";
  if (score >= 80 && attempted === total) return "siap";
  return "hampir-siap";
}

export function studentReport(event: EventData, student: StudentRow, attempts: AttemptRow[]): StudentReport {
  const role = event.roles.find((r) => r.id === student.role_id);
  const unit = role?.speaks ? unitForRole(event, role.id) : undefined;
  const base = { student, role_name: role?.name ?? student.role_id, speaks: Boolean(role?.speaks) };
  if (!unit || !role) {
    return { ...base, unit: null, turns: [], attempted: 0, total: 0, attempts: 0, score: null, level: "tidak-dinilai", suggested_grade: null, weakest: [] };
  }
  const mine = attempts.filter((a) => a.student_id === student.id);
  const turns: TurnResult[] = turnsForRole(unit, role.id).map((t) => {
    const tries = mine.filter((a) => a.turn_id === t.id);
    const best = tries.reduce<AttemptRow | null>((b, a) => (b === null || a.score > b.score ? a : b), null);
    return { turn_id: t.id, text: t.text, core: t.core, attempts: tries.length, best: best?.score ?? null, missing: best?.missing ?? [] };
  });
  const weight = (t: TurnResult) => (t.core ? 2 : 1);
  const totalWeight = turns.reduce((n, t) => n + weight(t), 0);
  const score = Math.round(turns.reduce((n, t) => n + weight(t) * (t.best ?? 0), 0) / totalWeight);
  const attempted = turns.filter((t) => t.best !== null).length;
  const weakest = turns
    .filter((t) => t.best !== null && t.best < 85)
    .sort((a, b) => a.best! - b.best!)
    .slice(0, 3);
  return {
    ...base,
    unit: { id: unit.id, name: unit.name },
    turns,
    attempted,
    total: turns.length,
    attempts: mine.length,
    score,
    level: levelFor(score, attempted, turns.length),
    suggested_grade: attempted === 0 ? null : score,
    weakest,
  };
}

export interface RoleReadiness {
  role_id: string;
  role_name: string;
  ready: boolean;
  reason: string;
}

const RANK: Record<Level, number> = { "tidak-dinilai": -1, "belum-mulai": 0, "belum-siap": 1, "hampir-siap": 2, siap: 3 };

/**
 * PRD §8.2: acara siap bila setiap peran berbicara yang wajib punya ≥ 1 siswa Siap
 * dan ≥ 1 cadangan minimal Hampir siap.
 */
export function classReadiness(event: EventData, reports: StudentReport[]): { ready: boolean; roles: RoleReadiness[] } {
  const roles = event.roles
    .filter((r) => r.speaks && r.required)
    .map((r) => {
      const levels = reports.filter((x) => x.student.role_id === r.id).map((x) => x.level).sort((a, b) => RANK[b] - RANK[a]);
      const hasReady = levels[0] === "siap";
      const hasBackup = levels.length > 1 && RANK[levels[1]] >= RANK["hampir-siap"];
      const reason =
        levels.length === 0
          ? "Belum ada siswa di peran ini."
          : !hasReady
            ? "Belum ada siswa yang Siap."
            : !hasBackup
              ? "Belum ada cadangan yang minimal Hampir siap."
              : "Ada pembicara Siap dan cadangan.";
      return { role_id: r.id, role_name: r.name, ready: hasReady && hasBackup, reason };
    });
  return { ready: roles.length > 0 && roles.every((r) => r.ready), roles };
}
