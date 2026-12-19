import Link from "next/link";
import { ChevronRight, KeyRound, LayoutList } from "lucide-react";
import { Stagger, StaggerItem } from "@/components/motion";
import { Shell } from "@/components/shell";
import { events } from "@/lib/events";
import { LEVEL_GROUP_LABEL } from "@/lib/labels";

export default function Home() {
  return (
    <Shell>
      <h1 className="text-[26px] leading-tight font-semibold">Acara apa yang akan diadakan?</h1>
      <Stagger className="mt-6 flex flex-col gap-4">
        {events.map((e) => (
          <StaggerItem key={e.slug}>
            <Link
              href={`/acara/${e.slug}`}
              className="group block rounded-xl border bg-card p-5 transition-colors hover:border-primary focus-visible:border-primary"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">
                    {e.name}
                    {e.simulation && <span className="ml-2 align-middle text-[13px] font-medium text-muted-foreground">(simulasi)</span>}
                  </h2>
                  <p className="mt-1 text-[15px] text-muted-foreground">{e.tagline}</p>
                </div>
                <ChevronRight className="mt-1 size-6 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </div>
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                <dt className="text-muted-foreground">Jenjang</dt>
                <dd>{e.levels.map((l) => LEVEL_GROUP_LABEL[l]).join(", ")}</dd>
                <dt className="text-muted-foreground">Sumber</dt>
                <dd>{e.region}</dd>
              </dl>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
      <nav className="mt-8 flex flex-col gap-1 border-t pt-4" aria-label="Lainnya">
        <Link href="/kelas" className="flex min-h-12 items-center gap-3 rounded-lg px-2 font-medium hover:bg-muted">
          <LayoutList className="size-5 text-primary" aria-hidden="true" /> Acara yang sudah dibuat
        </Link>
        <Link href="/masuk" className="flex min-h-12 items-center gap-3 rounded-lg px-2 font-medium hover:bg-muted">
          <KeyRound className="size-5 text-primary" aria-hidden="true" /> Siswa: masuk dengan kode kelas
        </Link>
      </nav>
    </Shell>
  );
}
