"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Gauge, House, KeyRound, LayoutList, Plus, type LucideIcon } from "lucide-react";
import { RangkiangMark } from "@/components/brand";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; icon: LucideIcon; active: (path: string) => boolean };

// Menu guru PRD §10.1 (Beranda · Acara · Kesiapan) + pintu ke mode siswa.
const ITEMS: Item[] = [
  { href: "/", label: "Beranda", icon: House, active: (p) => p === "/" || p.startsWith("/acara/") },
  { href: "/kelas", label: "Acara", icon: LayoutList, active: (p) => p === "/kelas" },
  { href: "/kesiapan", label: "Kesiapan", icon: Gauge, active: (p) => p === "/kesiapan" || p.startsWith("/kelas/") },
  { href: "/masuk", label: "Siswa", icon: KeyRound, active: () => false },
];
const CREATE_HREF = "/#pilih-acara";

/** Navigasi guru: bilah bawah di HP, sidebar di desktop (md ke atas). */
export function TeacherNav() {
  return <NavView path={usePathname()} />;
}

/** Tampilan nav; tanpa path (fallback Suspense) tidak ada tab yang aktif. */
export function NavView({ path }: { path: string }) {
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r bg-card px-4 py-5 md:flex" aria-label="Navigasi guru">
        <Link href="/" className="flex items-center gap-2.5 px-2 text-lg font-semibold">
          <RangkiangMark className="h-9 w-7" />
          Rangkiang
        </Link>
        <Link
          href={CREATE_HREF}
          className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary font-medium text-primary-foreground shadow-glow transition-transform hover:-translate-y-0.5"
        >
          <Plus className="size-5" aria-hidden="true" /> Buat acara
        </Link>
        <ul className="mt-6 flex flex-col gap-1">
          {ITEMS.map((item) => (
            <li key={item.href}>
              <SideLink item={item} on={item.active(path)} />
            </li>
          ))}
        </ul>
        <p className="mt-auto px-2 text-[13px] leading-5 text-muted-foreground">Akun guru demo. Halaman guru belum memakai login.</p>
      </aside>

      <nav
        className="fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
        aria-label="Navigasi guru"
      >
        <ul className="mx-auto grid h-16 max-w-md grid-cols-5 items-center rounded-3xl border bg-card shadow-soft">
          {ITEMS.slice(0, 2).map((item) => (
            <li key={item.href}>
              <TabLink item={item} on={item.active(path)} />
            </li>
          ))}
          <li className="flex justify-center">
            <Link
              href={CREATE_HREF}
              aria-label="Buat acara"
              className="-mt-8 grid size-14 place-items-center rounded-full bg-fab text-white shadow-glow ring-[5px] ring-background transition-transform active:scale-95"
            >
              <Plus className="size-7" aria-hidden="true" />
            </Link>
          </li>
          {ITEMS.slice(2).map((item) => (
            <li key={item.href}>
              <TabLink item={item} on={item.active(path)} />
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}

function TabLink({ item, on }: { item: Item; on: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={on ? "page" : undefined}
      className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-[12px] font-medium", on ? "text-primary" : "text-muted-foreground")}
    >
      <span className="relative grid h-7 w-12 place-items-center">
        {on && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-primary/12" transition={{ duration: 0.25 }} />}
        <Icon className="relative size-5" aria-hidden="true" />
      </span>
      {item.label}
    </Link>
  );
}

function SideLink({ item, on }: { item: Item; on: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={on ? "page" : undefined}
      className={cn("relative flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium", on ? "text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
    >
      {on && <motion.span layoutId="side-pill" className="absolute inset-0 rounded-xl bg-primary/10" transition={{ duration: 0.25 }} />}
      <Icon className="relative size-5" aria-hidden="true" />
      <span className="relative">{item.label === "Siswa" ? "Mode siswa" : item.label}</span>
    </Link>
  );
}
