import { Suspense } from "react";
import { connection } from "next/server";
import { count, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requirePageUser } from "@/lib/auth";
import { RangkiangMark } from "@/components/brand";
import { EventFinder } from "@/components/guru/event-finder";
import { Shell } from "@/components/shell";
import { StatTile } from "@/components/stat-tile";

export default function Home() {
  return (
    <Shell>
      <section className="hero-card p-5 pr-24">
        <p className="text-sm font-medium">Dasbor guru</p>
        <h1 className="mt-1 text-[24px] leading-tight font-semibold">
          Siapkan acara <span className="rounded-md bg-white box-decoration-clone px-1.5 text-primary">adat</span> untuk kelasmu
        </h1>
        <p className="mt-2 text-[15px]">Tulis acara yang ingin dibuat, bagi peran, lalu pantau latihan kato sambah siswa.</p>
        <RangkiangMark className="absolute right-3 -bottom-2 h-28 w-20 [--primary:#ffffff]" />
      </section>

      <Suspense fallback={<SummarySkeleton />}>
        <Summary />
      </Suspense>

      <EventFinder />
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
