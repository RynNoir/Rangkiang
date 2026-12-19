import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RangkiangMark } from "./brand";

/** Kerangka halaman mobile first: kepala ringkas, isi selebar 28rem (meluas di desktop). */
export function Shell({
  children,
  back,
  title,
  wide = false,
}: {
  children: React.ReactNode;
  back?: { href: string; label: string };
  title?: string;
  wide?: boolean;
}) {
  return (
    <div className="min-h-dvh">
      <header className={`sticky top-0 z-10 border-b bg-background/95 ${!back && !title ? "md:in-data-[nav=guru]:hidden" : ""}`}>
        <div className={`mx-auto flex h-14 items-center gap-3 px-5 ${wide ? "max-w-3xl" : "max-w-md md:max-w-2xl"}`}>
          {back ? (
            <Link href={back.href} className="-ml-2 flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[15px] font-medium hover:bg-muted">
              <ArrowLeft className="size-5" aria-hidden="true" />
              {back.label}
            </Link>
          ) : (
            <Link href="/" className="flex items-center gap-2 font-semibold md:in-data-[nav=guru]:hidden">
              <RangkiangMark className="h-8 w-6" />
              Rangkiang
            </Link>
          )}
          {title && <span className="ml-auto truncate text-sm text-muted-foreground">{title}</span>}
        </div>
      </header>
      <main className={`mx-auto px-5 pt-6 pb-[calc(7rem+var(--nav-b,0px))] ${wide ? "max-w-3xl" : "max-w-md md:max-w-2xl"}`}>{children}</main>
    </div>
  );
}

/** Aksi utama di sepertiga bawah layar (PRD §10.1). */
export function BottomAction({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed right-0 bottom-[var(--nav-b,0px)] left-[var(--nav-l,0px)] z-10 border-t bg-background/95 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-md gap-3 md:max-w-2xl">{children}</div>
    </div>
  );
}
