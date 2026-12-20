import { requireUser } from "@/lib/auth";
import { classReports } from "@/lib/classes";
import { handle, ok } from "@/lib/http";

export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/classes/[id]/readiness">) => {
  const { id } = await ctx.params;
  const { reports, readiness, evaluations } = await classReports(id, (await requireUser("guru")).id);
  return ok({ readiness, reports, evaluations });
});
