"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { useState } from "react";
import { AudioLines, BookOpenCheck, Gauge, House, LayoutList, LogOut, Plus, type LucideIcon } from "lucide-react";
import { RangkiangMark } from "@/components/brand";
import { api } from "@/lib/client-api";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; icon: LucideIcon; active: (path: string) => boolean };
export type NavVariant = "guru" | "siswa";

// Guru: menu PRD §10.1 (Beranda · Acara · Kesiapan) + kotak rekaman siswa. Siswa: beranda kelas + latihan.
const NAV: Record<NavVariant, { items: Item[]; create: { href: string; label: string } }> = {
  guru: {
    items: [
      { href: "/", label: "Beranda", icon: House, active: (p) => p === "/" || p.startsWith("/acara/") },
      { href: "/kelas", label: "Acara", icon: LayoutList, active: (p) => p === "/kelas" },
      { href: "/kesiapan", label: "Kesiapan", icon: Gauge, active: (p) => p === "/kesiapan" || p.startsWith("/kelas/") },
      { href: "/rekaman", label: "Rekaman", icon: AudioLines, active: (p) => p === "/rekaman" },
    ],
    create: { href: "/#pilih-acara", label: "Buat acara" },
  },
  siswa: {
    items: [
      { href: "/siswa", label: "Beranda", icon: House, active: (p) => p === "/siswa" },
      { href: "/siswa/latihan", label: "Latihan", icon: BookOpenCheck, active: (p) => p.startsWith("/siswa/kelas/") || p === "/siswa/latihan" },
    ],
    create: { href: "/siswa#gabung", label: "Gabung kelas" },
  },
};

/** Navigasi aplikasi: rail ikon di desktop (md ke atas), bilah bawah di HP. */
export function AppNav({ variant }: { variant: NavVariant }) {
  return <NavView variant={variant} path={usePathname()} />;
}

/** Tampilan nav; tanpa path (fallback Suspense) tidak ada tab yang aktif. */
export function NavView({ variant, path }: { variant: NavVariant; path: string }) {
  const { items, create } = NAV[variant];
  const half = Math.ceil(items.length / 2);
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[88px] flex-col items-center gap-2 py-5 md:flex" aria-label="Navigasi utama">
        <Link href={items[0].href} aria-label="Rangkiang, beranda" className="mb-3 grid size-12 place-items-center rounded-2xl bg-card shadow-soft ring-1 ring-border">
          <RangkiangMark className="h-8 w-6" />
        </Link>
        <RailLink href={create.href} label={create.label.split(" ")[0]} icon={Plus} on={false} accent />
        {items.map((item) => (
          <RailLink key={item.href} href={item.href} label={item.label} icon={item.icon} on={item.active(path)} />
        ))}
      </aside>

      <nav className="fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden" aria-label="Navigasi utama">
        <ul
          className="mx-auto grid h-16 max-w-md items-center rounded-3xl border bg-card shadow-soft"
          style={{ gridTemplateColumns: `repeat(${items.length + 1}, minmax(0, 1fr))` }}
        >
          {items.slice(0, half).map((item) => (
            <li key={item.href}>
              <TabLink item={item} on={item.active(path)} />
            </li>
          ))}
          <li className="flex justify-center">
            <Link
              href={create.href}
              aria-label={create.label}
              className="-mt-8 grid size-14 place-items-center rounded-full bg-fab text-white shadow-glow ring-[5px] ring-background transition-transform active:scale-95"
            >
              <Plus className="size-7" aria-hidden="true" />
            </Link>
          </li>
          {items.slice(half).map((item) => (
            <li key={item.href}>
              <TabLink item={item} on={item.active(path)} />
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}

function RailLink({ href, label, icon: Icon, on, accent = false }: { href: string; label: string; icon: LucideIcon; on: boolean; accent?: boolean }) {
  return (
    <Link href={href} aria-current={on ? "page" : undefined} className="group flex w-[72px] flex-col items-center gap-1 py-1 text-[12px] font-medium">
      <span
        className={cn(
          "relative grid size-11 place-items-center rounded-2xl transition-all",
          accent
            ? "bg-fab text-white shadow-glow group-hover:-translate-y-0.5"
            : on
              ? "text-primary-foreground"
              : "border bg-card text-muted-foreground group-hover:border-primary/40 group-hover:text-primary",
        )}
      >
        {on && !accent && <motion.span layoutId="rail-pill" className="absolute inset-0 rounded-2xl bg-primary shadow-[0_8px_18px_-6px_rgb(201_71_14/0.6)]" transition={{ duration: 0.25 }} />}
        <Icon className="relative size-5" aria-hidden="true" />
      </span>
      <span className={cn(on ? "text-primary" : "text-muted-foreground group-hover:text-foreground")}>{label}</span>
    </Link>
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

/** Tombol keluar: hapus sesi lalu ke halaman masuk. */
export function LogoutButton({ compact = false }: { compact?: boolean }) {
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
    } finally {
      // Navigasi penuh: halaman sesi lama dan state form masuk yang tersimpan di router ikut dibuang.
      window.location.replace("/masuk");
    }
  }
  return (
    <button
      type="button"
      onClick={logout}
      disabled={busy}
      aria-label="Keluar"
      className={cn(
        "flex min-h-11 items-center justify-center gap-2 rounded-full border bg-card text-sm font-medium shadow-soft transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-60",
        compact ? "w-11" : "px-4",
      )}
    >
      <LogOut className="size-4" aria-hidden="true" />
      {!compact && "Keluar"}
    </button>
  );
}
