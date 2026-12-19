import { CalendarDays, House, MessageSquare, ScrollText, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; shortLabel: string; icon: LucideIcon };

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Beranda", shortLabel: "Beranda", icon: House },
  { href: "/assistant", label: "Tanya BAM", shortLabel: "Tanya", icon: MessageSquare },
  { href: "/assistant/event-planner", label: "Rencana acara", shortLabel: "Acara", icon: CalendarDays },
  { href: "/generator", label: "Petatah-petitih", shortLabel: "Petatah", icon: ScrollText },
];

/** Alamat paling spesifik yang menang, karena /assistant juga awalan dari /assistant/event-planner. */
export function activeHref(pathname: string, hrefs: string[]): string | undefined {
  return hrefs
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
}
