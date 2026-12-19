import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 px-6">
      <h1 className="text-2xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="text-muted-foreground">Alamat ini tidak ada atau sudah dipindahkan.</p>
      <Link href="/dashboard" className={buttonVariants()}>
        Kembali ke beranda
      </Link>
    </main>
  );
}
