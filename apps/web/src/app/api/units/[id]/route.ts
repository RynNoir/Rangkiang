import { getSource, getUnit } from "@/lib/events";
import { handle, HttpError, ok } from "@/lib/http";

/** Giliran naskah beserta sumbernya. Audio belum tersedia (PRD §9.1: tanpa suara). */
export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/units/[id]">) => {
  const { id } = await ctx.params;
  const found = getUnit(id);
  if (!found) throw new HttpError("NOT_FOUND", "Unit tidak ditemukan.");
  return ok({ ...found.unit, source: getSource(found.unit.source_id) ?? null });
});
