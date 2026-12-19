import { classReports } from "@/lib/classes";
import { handle, ok } from "@/lib/http";

export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/classes/[id]/readiness">) => {
  const { id } = await ctx.params;
  const { reports, readiness, evaluations } = await classReports(id);
  return ok({ readiness, reports, evaluations });
});
