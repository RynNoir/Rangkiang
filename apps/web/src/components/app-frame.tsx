import { Suspense } from "react";
import { AppNav, LogoutButton, NavView, type NavVariant } from "@/components/app-nav";
import { RangkiangMark } from "@/components/brand";
import { currentUser } from "@/lib/auth";

const TAGLINE: Record<NavVariant, string> = {
  guru: "Siapkan acara adat dan pantau latihan kato sambah siswa.",
  siswa: "Latih kato sambah peranmu untuk acara adat.",
};

/**
 * Kerangka halaman yang sudah masuk: rail ikon + top bar (desktop) atau bilah bawah (HP), isi dalam panel membulat.
 * --nav-b / --nav-l menggeser Shell dan BottomAction agar tidak tertutup nav.
 */
export function AppFrame({ variant, children }: { variant: NavVariant; children: React.ReactNode }) {
  return (
    <div
      data-nav={variant}
      className="min-h-dvh [--nav-b:calc(4.5rem+env(safe-area-inset-bottom))] [--nav-l:0px] md:bg-muted md:pl-[88px] md:[--nav-b:0px] md:[--nav-l:88px]"
    >
      <Suspense fallback={<NavView variant={variant} path="" />}>
        <AppNav variant={variant} />
      </Suspense>
      <header className="flex h-16 items-center gap-3 px-5 md:h-20 md:px-6">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-semibold md:text-lg">
            <RangkiangMark className="h-7 w-5 md:hidden" />
            Rangkiang
          </p>
          <p className="hidden truncate text-[13px] text-muted-foreground md:block">{TAGLINE[variant]}</p>
        </div>
        <Suspense fallback={<div className="h-11 w-11 rounded-full bg-muted sm:w-44" />}>
          <UserChip />
        </Suspense>
      </header>
      <div className="md:mx-4 md:mb-4 md:min-h-[calc(100dvh-6rem)] md:rounded-[28px] md:border md:bg-background md:shadow-soft">{children}</div>
    </div>
  );
}

async function UserChip() {
  const user = await currentUser();
  if (!user) return null;
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-2.5 rounded-full border bg-card p-1 shadow-soft sm:pr-4">
        <span className="grid size-9 place-items-center rounded-full bg-peach text-sm font-semibold text-primary" aria-hidden="true">
          {user.displayName.charAt(0).toUpperCase()}
        </span>
        <span className="hidden leading-tight sm:block">
          <span className="block max-w-40 truncate text-sm font-semibold">{user.displayName}</span>
          <span className="block text-[12px] text-muted-foreground">
            {user.role === "guru" ? "Guru" : "Siswa"} · @{user.username}
          </span>
        </span>
      </div>
      <span className="md:hidden">
        <LogoutButton compact />
      </span>
      <span className="hidden md:block">
        <LogoutButton />
      </span>
    </div>
  );
}
