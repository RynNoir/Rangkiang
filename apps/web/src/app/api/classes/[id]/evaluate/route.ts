import { sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { evaluateStudent } from "@/lib/ai/evaluate";
import { requireUser } from "@/lib/auth";
import { classReports } from "@/lib/classes";
import { handle, ok } from "@/lib/http";

/** Evaluasi AI per siswa (PRD §2.8). Nilai guru yang sudah ada tidak disentuh. */
export const POST = handle(async (_req: Request, ctx: RouteContext<"/api/classes/[id]/evaluate">) => {
  const { id } = await ctx.params;
  const { reports } = await classReports(id, (await requireUser("guru")).id);
  const names = reports.map((r) => r.student.name);
  let ai = 0;
  for (const r of reports) {
    const evaluation = await evaluateStudent(r, names.filter((n) => n !== r.student.name));
    if (evaluation.origin === "ai") ai++;
    await db
      .insert(schema.evaluations)
      .values({ studentId: r.student.id, aiSummaryJson: evaluation, aiSuggestedGrade: r.suggested_grade })
      .onConflictDoUpdate({
        target: schema.evaluations.studentId,
        set: { aiSummaryJson: evaluation, aiSuggestedGrade: r.suggested_grade, updatedAt: sql`now()` },
      });
  }
  return ok({ evaluated: reports.length, by_ai: ai });
});
