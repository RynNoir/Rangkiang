import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { loadClass } from "@/lib/classes";
import { handle, ok, readJson } from "@/lib/http";

const body = z.object({
  name: z.string().trim().min(3).max(120),
  uniqueness: z.string().trim().max(300),
});

/** Guru mengubah nama kegiatan dan keunikannya kapan saja. */
export const PATCH = handle(async (req: Request, ctx: RouteContext<"/api/classes/[id]">) => {
  const { id } = await ctx.params;
  const user = await requireUser("guru");
  const input = await readJson(req, body);
  await loadClass(id, user.id); // 404 bila bukan kelas guru ini
  await db.update(schema.classes).set({ name: input.name, uniqueness: input.uniqueness || null }).where(eq(schema.classes.id, id));
  return ok({ id, name: input.name, uniqueness: input.uniqueness || null });
});
