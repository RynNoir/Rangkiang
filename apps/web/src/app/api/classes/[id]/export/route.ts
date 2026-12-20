import { requireUser } from "@/lib/auth";
import { classReports } from "@/lib/classes";
import { handle } from "@/lib/http";
import { LEVEL_LABEL } from "@/lib/readiness";

function cell(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  // Cegah formula injection di spreadsheet dan escape tanda kutip.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** CSV nilai (PRD §2.9). Kolom nilai guru kosong sampai guru menyetujui. */
export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/classes/[id]/export">) => {
  const { id } = await ctx.params;
  const { cls, reports, evaluations } = await classReports(id, (await requireUser("guru")).id);
  const header = ["Nama", "Peran", "Cadangan", "Giliran dicoba", "Jumlah giliran", "Skor kesesuaian (perkiraan)", "Tingkat", "Usulan nilai", "Nilai guru", "Disetujui", "Catatan guru"];
  const rows = reports.map((r) => {
    const e = evaluations[r.student.id];
    return [
      r.student.name, r.role_name, r.student.is_backup ? "ya" : "tidak", r.attempted, r.total, r.score, LEVEL_LABEL[r.level],
      r.suggested_grade, e?.approvedAt ? e.teacherGrade : "", e?.approvedAt ? new Date(e.approvedAt).toISOString().slice(0, 10) : "", e?.teacherNote,
    ];
  });
  const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const file = `nilai-${cls.code}.csv`;
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${file}"` } });
});
