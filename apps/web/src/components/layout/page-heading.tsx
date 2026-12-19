import { MarawaRibbon } from "@/components/marawa-ribbon";

/** Judul halaman. Di ponsel bersama pita marawa; di desktop pitanya sudah ada di menu samping. */
export function PageHeading({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <MarawaRibbon className="md:hidden" />
      <h1 className="pt-8 text-[28px] leading-tight font-semibold md:pt-0 md:text-[40px]">{children}</h1>
    </div>
  );
}
