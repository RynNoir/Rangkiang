import { NextResponse, type NextRequest } from "next/server";

/**
 * Pengarah halaman (optimistis, hanya dari cookie): belum masuk → /masuk, salah peran → beranda perannya.
 * Izin sebenarnya dicek di server lewat sesi (requirePageUser / requireUser).
 */
export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const role = req.cookies.get("rk_role")?.value;
  const signedIn = req.cookies.has("rk_session");
  const guruPage = path === "/" || path === "/kesiapan" || path === "/rekaman" || path.startsWith("/acara/") || path === "/kelas" || path.startsWith("/kelas/");
  const go = (to: string) => NextResponse.redirect(new URL(to, req.url));

  // Tautan gabung guru (/siswa?kode=…) tetap membawa kodenya lewat halaman masuk.
  const kode = req.nextUrl.searchParams.get("kode");
  if (!signedIn) return go(kode ? `/masuk?kode=${encodeURIComponent(kode)}` : "/masuk");
  if (guruPage && role === "siswa") return go("/siswa");
  if (!guruPage && role === "guru") return go("/");
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/kesiapan", "/rekaman", "/acara/:path*", "/kelas", "/kelas/:path*", "/siswa", "/siswa/:path*"],
};
