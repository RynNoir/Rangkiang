import { describe, expect, it } from "vitest";
import { validateAiText } from "./ai/validate";
import { getEvent } from "./events";
import { classReadiness, studentReport, type AttemptRow, type StudentRow } from "./readiness";
import { assignStudents, checkPlan, planRoles } from "./role-plan";
import { normalize, scoreTurn } from "./scoring";

const makan = getEvent("makan-bajamba")!;
const batagak = getEvent("batagak-panghulu")!;

describe("scoreTurn (kesesuaian kalimat)", () => {
  const expected = "Kok hilia lah sarangkuah dayuang, mudiak lah satimbang galah, nan kito ba-apo Dt. ?";

  it("gives 100 for the exact sentence, ignoring case, punctuation and spelling variants", () => {
    expect(scoreTurn("kok hilia lah sarangkuah dayuang mudiak lah satimbang galah nan kito ba apo datuak", expected)).toMatchObject({
      score: 100,
      status: "tepat",
      missing: [],
    });
  });

  it("marks a sentence with missing words as hampir and lists them in script order", () => {
    const r = scoreTurn("Kok hilia lah sarangkuah dayuang, nan kito ba-apo Dt.", expected);
    expect(r.status).toBe("hampir");
    expect(r.missing).toEqual(["mudiak", "lah", "satimbang", "galah"]);
  });

  it("scores an empty or unrelated answer as ulangi", () => {
    expect(scoreTurn("", expected)).toMatchObject({ score: 0, status: "ulangi" });
    expect(scoreTurn("saya mau makan nasi", expected).status).toBe("ulangi");
  });

  it("normalizes dashes and variants", () => {
    expect(normalize("Hambo mananti sa-kiro2.")).toBe("ambo mananti sa kiro2");
  });
});

describe("planRoles", () => {
  it("fills speaking roles with a backup first and keeps the total equal to the class size", () => {
    const { entries, shortfall } = planRoles(makan.roles, 12);
    const count = Object.fromEntries(entries.map((e) => [e.role_id, e.count]));
    expect(count["juru-sambah-pangka"]).toBe(2);
    expect(count["juru-sambah-alek"]).toBe(2);
    expect(count["juaro"]).toBe(1);
    expect(entries.reduce((n, e) => n + e.count, 0)).toBe(12);
    expect(shortfall).toEqual([]);
    expect(checkPlan(makan.roles, entries, 12)).toEqual([]);
  });

  it("reports required roles that must be doubled when the class is too small", () => {
    const { entries, shortfall } = planRoles(makan.roles, 3);
    expect(entries.reduce((n, e) => n + e.count, 0)).toBe(3);
    expect(shortfall).toEqual(["juaro", "pembaca-doa"]);
  });

  it("rejects a teacher plan whose total differs", () => {
    const { entries } = planRoles(batagak.roles, 8);
    entries[0].count += 1;
    expect(checkPlan(batagak.roles, entries, 8)[0]).toMatch(/Total 9/);
  });

  it("assigns names in priority order and marks speaking backups", () => {
    const { entries } = planRoles(batagak.roles, 6);
    const a = assignStudents(["A", "B", "C", "D", "E", "F"], batagak.roles, entries);
    expect(a).toHaveLength(6);
    expect(a.filter((x) => x.role_id === "juru-sambah-alek").map((x) => x.is_backup)).toEqual([false, true]);
  });
});

describe("studentReport and classReadiness", () => {
  const unit = makan.units.find((u) => u.demo)!;
  const pangkaTurns = unit.turns.filter((t) => t.role_id === "juru-sambah-pangka");
  const students: StudentRow[] = [
    { id: "s1", name: "Rina", role_id: "juru-sambah-pangka", is_backup: false },
    { id: "s2", name: "Bujang", role_id: "juru-sambah-pangka", is_backup: true },
    { id: "s3", name: "Upiak", role_id: "juaro", is_backup: false },
  ];
  const perfect: AttemptRow[] = pangkaTurns.map((t) => ({
    student_id: "s1", turn_id: t.id, score: 100, missing: [], input_text: t.text, created_at: new Date(),
  }));

  it("rates a student who says every line correctly as Siap with grade 100", () => {
    const r = studentReport(makan, students[0], perfect);
    expect(r).toMatchObject({ attempted: pangkaTurns.length, total: pangkaTurns.length, score: 100, level: "siap", suggested_grade: 100 });
  });

  it("counts unattempted lines as zero and keeps the student below Siap", () => {
    const r = studentReport(makan, students[0], perfect.slice(0, 1));
    expect(r.level).not.toBe("siap");
    expect(r.attempted).toBe(1);
  });

  it("does not grade non-speaking roles", () => {
    expect(studentReport(makan, students[2], []).level).toBe("tidak-dinilai");
  });

  it("needs a ready speaker and a backup for every required speaking role", () => {
    const reports = students.map((s) => studentReport(makan, s, perfect));
    const res = classReadiness(makan, reports);
    expect(res.ready).toBe(false);
    expect(res.roles.find((r) => r.role_id === "juru-sambah-pangka")!.reason).toMatch(/cadangan/);
  });
});

describe("validateAiText", () => {
  const input = { numbers: [72, 13], texts: ["pintak buliah, kandak balaku"], forbiddenNames: ["Bujang"] };

  it("accepts text that only uses input numbers and quotes", () => {
    expect(validateAiText('Skor 72 dari 13 giliran; ingat "pintak buliah, kandak balaku".', input)).toEqual([]);
  });

  it("flags invented numbers, other students and invented Minang quotes", () => {
    const errors = validateAiText('Skor 90, lebih baik dari Bujang. Ucapkan "sambah ka nan banyak".', input);
    expect(errors).toHaveLength(3);
  });
});
