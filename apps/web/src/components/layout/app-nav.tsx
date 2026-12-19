"use client";

import { History, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MarawaRibbon } from "@/components/marawa-ribbon";
import { cn } from "@/lib/utils";
import { activeHref, NAV_ITEMS } from "./nav-items";

const SIDE_ITEMS = [
  ...NAV_ITEMS,
  { href: "/history", label: "Riwayat", icon: History },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

/** Menu samping untuk layar lebar. */
export function SideNav() {
  const active = activeHref(usePathname(), SIDE_ITEMS.map((item) => item.href));

  return (
    <nav aria-label="Menu utama" className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col gap-6 border-r px-5 md:flex">
      <div className="flex gap-3">
        <MarawaRibbon className="h-16 w-4.5" />
        <span className="pt-6.5 text-[17px] font-semibold whitespace-nowrap">Pasambahan AI</span>
      </div>
      <ul className="flex flex-col gap-1">
        {SIDE_ITEMS.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={href === active ? "page" : undefined}
              className={cn(
                "flex min-h-12 items-center gap-3 text-[15px] hover:text-foreground",
                href === active ? "font-semibold" : "text-muted-foreground",
              )}
            >
              <Icon aria-hidden="true" className="size-5" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Menu bawah untuk ponsel. Disembunyikan bila halaman menampilkan ActionBar. */
export function BottomNav() {
  const active = activeHref(usePathname(), NAV_ITEMS.map((item) => item.href));

  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-10 border-t bg-background px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden in-[:root:has([data-action-bar])]:hidden"
    >
      <ul className="grid grid-cols-4">
        {NAV_ITEMS.map(({ href, shortLabel, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={href === active ? "page" : undefined}
              className={cn(
                "flex min-h-13 flex-col items-center justify-center gap-0.5 text-[13px]",
                href === active ? "font-semibold" : "text-muted-foreground",
              )}
            >
              <Icon aria-hidden="true" className="size-5.5" />
              {shortLabel}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
