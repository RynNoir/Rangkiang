import { ChevronRight, Settings } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { JambaIllustration } from "@/components/jamba-illustration";
import { PageHeading } from "@/components/layout/page-heading";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Beranda" };

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-5.5 md:flex-row md:items-center md:justify-between md:gap-14">
      <div className="contents md:flex md:flex-1 md:flex-col md:items-start md:gap-5">
        <PageHeading>Selamat datang</PageHeading>
        <JambaIllustration className="w-54 self-center md:hidden" />
        <p className="max-w-[420px] md:text-lg">
          Siapkan kegiatan budaya untuk kelas Anda, lengkap dengan rundown, kelompok, dan anggaran.
        </p>
        <Link href="/assistant/event-planner" className={cn(buttonVariants(), "w-full md:w-auto")}>
          Buat rencana acara
        </Link>
        {/* Menu bawah di ponsel tidak memuat Pengaturan. */}
        <Link href="/settings" className="flex min-h-14 items-center gap-3 border-y font-medium md:hidden">
          <Settings aria-hidden="true" className="size-5.5" />
          <span className="flex-1">Akun dan pengaturan</span>
          <ChevronRight aria-hidden="true" className="size-4.5 text-muted-foreground" />
        </Link>
      </div>
      <JambaIllustration className="hidden w-80 shrink-0 lg:block" />
    </div>
  );
}
