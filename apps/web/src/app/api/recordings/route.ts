import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { aiConfigured, transcribe } from "@/lib/ai/gemini";
import { requireUser } from "@/lib/auth";
import { loadMembership } from "@/lib/classes";
import { rateLimit } from "@/lib/rate-limit";
import { handle, HttpError, ok } from "@/lib/http";
import { turnsForRole, unitForRole } from "@/lib/readiness";
import { scoreTurn } from "@/lib/scoring";

/** Batas ~2 MB: cukup untuk 1–2 menit suara terkompresi (opus/aac). */
const MAX_AUDIO_BYTES = 2 * 1024 * 1024;
const MIME = /^audio\/(webm|ogg|mp4|mpeg|aac|wav|x-m4a)$/;

const fields = z.object({ studentId: z.uuid(), turnId: z.string().min(1).max(80) });

/**
 * Siswa mengirim rekaman satu giliran. AI menyalin ucapan, kode menilai kesesuaian kalimat (sama seperti input ketik).
 * Tanpa AI, rekaman tetap tersimpan dengan status "menunggu" agar guru menilai dengan mendengarkan.
 */
export const POST = handle(async (req: Request) => {
  const user = await requireUser("siswa");
  // Setiap unggahan memanggil Gemini dan menyimpan audio: 30 per 10 menit per siswa.
  rateLimit(`rec:${user.id}`, 30, 10 * 60_000);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_AUDIO_BYTES + 64 * 1024) {
    throw new HttpError("PAYLOAD_TOO_LARGE", "Rekaman terlalu panjang. Batasnya sekitar 2 MB (1–2 menit).");
  }
  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  const parsed = fields.safeParse({ studentId: form?.get("studentId"), turnId: form?.get("turnId") });
  if (!parsed.success || !(audio instanceof File)) throw new HttpError("VALIDATION_ERROR", "Rekaman atau giliran tidak sah.");
  const mime = audio.type.split(";")[0].trim().toLowerCase();
  if (!MIME.test(mime)) throw new HttpError("VALIDATION_ERROR", "Format rekaman tidak didukung.");
  if (audio.size === 0) throw new HttpError("VALIDATION_ERROR", "Rekaman kosong. Coba rekam lagi.");
  if (audio.size > MAX_AUDIO_BYTES) throw new HttpError("PAYLOAD_TOO_LARGE", "Rekaman terlalu panjang. Batasnya sekitar 2 MB (1–2 menit).");

  const { studentId, turnId } = parsed.data;
  const { student, event } = await loadMembership(studentId, user.id);
  const unit = student.roleId ? unitForRole(event, student.roleId) : undefined;
  const turn = unit && turnsForRole(unit, student.roleId!).find((t) => t.id === turnId);
  if (!unit || !turn) throw new HttpError("VALIDATION_ERROR", "Giliran ini bukan bagian peran siswa.");

  const bytes = Buffer.from(await audio.arrayBuffer());
  const [rec] = await db
    .insert(schema.recordings)
    .values({ studentId, unitId: unit.id, turnId, mime, audio: bytes, sizeBytes: bytes.length, aiStatus: "menunggu" })
    .returning({ id: schema.recordings.id });

  const transcript = await transcribe(bytes, mime);
  if (transcript === null) {
    const aiStatus = aiConfigured() ? "gagal" : "menunggu";
    await db.update(schema.recordings).set({ aiStatus }).where(eq(schema.recordings.id, rec.id));
    return ok({ recordingId: rec.id, aiStatus, transcript: null, result: null }, 201);
  }

  const result = scoreTurn(transcript, turn.text);
  await db.transaction(async (tx) => {
    await tx.update(schema.recordings).set({ transcript, score: result.score, aiStatus: "dinilai" }).where(eq(schema.recordings.id, rec.id));
    await tx.insert(schema.practiceAttempts).values({
      studentId, unitId: unit.id, turnId, inputText: transcript, score: result.score, status: result.status,
      missingWords: result.missing, source: "suara", recordingId: rec.id,
    });
  });
  return ok({ recordingId: rec.id, aiStatus: "dinilai", transcript, result }, 201);
});
