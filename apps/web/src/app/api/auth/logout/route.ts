import { endSession } from "@/lib/auth";
import { handle, ok } from "@/lib/http";

/** Keluar: hapus sesi di database dan cookie. */
export const POST = handle(async () => {
  await endSession();
  return ok({ loggedOut: true });
});
