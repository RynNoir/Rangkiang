import { z } from "zod";
import { startSession } from "@/lib/auth";
import { demoUser } from "@/lib/demo";
import { handle, HttpError, ok, readJson } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const body = z.object({ role: z.enum(["guru", "siswa"]) });

/** Masuk ke akun demo guru atau siswa (dibuat bila belum ada). Matikan dengan DEMO_LOGIN=off. */
export const POST = handle(async (req: Request) => {
  if (process.env.DEMO_LOGIN === "off") throw new HttpError("NOT_FOUND", "Akun demo tidak tersedia.");
  const { role } = await readJson(req, body);
  rateLimit(`demo:${clientIp(req)}`, 30, 10 * 60_000);
  const user = await demoUser(role);
  await startSession(user);
  return ok({ role: user.role });
});
