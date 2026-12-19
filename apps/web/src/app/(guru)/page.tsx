import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { count, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requirePageUser } from "@/lib/auth";
import { RangkiangMark } from "@/components/brand";
import { Stagger, StaggerItem } from "@/components/motion";
import { Shell } from "@/components/shell";
import { StatTile } from "@/components/stat-tile";
import { events } from "@/lib/events";
import { LEVEL_GROUP_LABEL } from "@/lib/labels";

export default function Home() {
  return (
    <Shell>
      <section className="relative overflow-hidden rounded-xl bg-peach p-5 pr-24">
        <p className="text-sm font-medium text-muted-foreground">Dasbor guru</p>
        <h1 className="mt-1 text-[24px] leading-tight font-semibold">
          Siapkan acara <span className="text-primary">adat</span> untuk kelasmu
        </h1>
        <p className="mt-2 text-[15px]">Pilih acara, bagi peran, lalu pantau latihan kato sambah siswa.</p>
        <RangkiangMark className="absolute right-3 -bottom-2 h-28 w-20" />
      </section>

      <Suspense fallback={<SummarySkeleton />}>
        <Summary />
      </Suspense>

      <h2 id="pilih-acara" className="mt-8 scroll-mt-20 text-lg font-semibold">
        Acara apa yang akan diadakan?
      </h2>
      <Stagger className="mt-3 flex flex-col gap-4">
        {events.map((e) => (
          <StaggerItem key={e.slug}>
            <Link
              href={`/acara/${e.slug}`}
              className="group block rounded-xl border bg-card p-5 shadow-soft transition-colors hover:border-primary focus-visible:border-primary"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-xl font-semibold">
                    {e.name}
                    {e.simulation && <span className="ml-2 align-middle text-[13px] font-medium text-muted-foreground">(simulasi)</span>}
                  </h3>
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
    </Shell>
  );
}

async function Summary() {
  await connection();
  const user = await requirePageUser("guru");
  const mine = eq(schema.classes.teacherId, user.id);
  const [classes, [{ students }], [{ attempts }]] = await Promise.all([
    db.$count(schema.classes, mine),
    db.select({ students: count() }).from(schema.students).innerJoin(schema.classes, eq(schema.classes.id, schema.students.classId)).where(mine),
    db
      .select({ attempts: count() })
      .from(schema.practiceAttempts)
      .innerJoin(schema.students, eq(schema.students.id, schema.practiceAttempts.studentId))
      .innerJoin(schema.classes, eq(schema.classes.id, schema.students.classId))
      .where(mine),
  ]);
  return (
    <div className="mt-4 grid grid-cols-3 gap-3">
      <StatTile value={classes} label="Acara dibuat" tone="lavender" />
      <StatTile value={students} label="Siswa" tone="sky" />
      <StatTile value={attempts} label="Kalimat dilatih" tone="warning" />
    </div>
  );
}

function SummarySkeleton() {
  return (
    <div className="mt-4 grid grid-cols-3 gap-3 motion-safe:animate-pulse" role="status" aria-label="Memuat ringkasan">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-[92px] rounded-xl bg-muted sm:h-[70px]" />
      ))}
    </div>
  );
}
