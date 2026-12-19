import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { handle, HttpError } from "@/lib/http";

/** Putar rekaman: hanya guru pemilik kelas atau siswa pemilik rekaman. */
export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/recordings/[id]">) => {
  const { id } = await ctx.params;
  const user = await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new HttpError("NOT_FOUND", "Rekaman tidak ditemukan.");
  const [row] = await db
    .select({ audio: schema.recordings.audio, mime: schema.recordings.mime, studentUser: schema.students.userId, teacher: schema.classes.teacherId })
    .from(schema.recordings)
    .innerJoin(schema.students, eq(schema.students.id, schema.recordings.studentId))
    .innerJoin(schema.classes, eq(schema.classes.id, schema.students.classId))
    .where(eq(schema.recordings.id, id));
  const allowed = row && (user.role === "guru" ? row.teacher === user.id : row.studentUser === user.id);
  if (!allowed) throw new HttpError("NOT_FOUND", "Rekaman tidak ditemukan.");
  return new Response(new Uint8Array(row.audio), {
    headers: { "content-type": row.mime, "content-length": String(row.audio.length), "cache-control": "private, max-age=3600", "x-content-type-options": "nosniff" },
  });
});
