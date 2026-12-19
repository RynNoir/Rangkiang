import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { Stagger, StaggerItem } from "@/components/motion";
import { Shell } from "@/components/shell";
import { loadClass, roleName } from "@/lib/classes";

export const metadata = { title: "Pilih nama" };

export default async function PickName({ params }: PageProps<"/k/[code]">) {
  await connection();
  const { code } = await params;
  const cls = await db.query.classes.findFirst({ where: eq(schema.classes.code, code.toUpperCase()) });
  if (!cls) notFound();
  const { event, students } = await loadClass(cls.id);
  return (
    <Shell back={{ href: "/masuk", label: "Ganti kode" }} title={cls.code}>
      <h1 className="text-[26px] leading-tight font-semibold">Siapa namamu?</h1>
      <p className="mt-1 text-muted-foreground">
        {cls.name} · {event.name}
      </p>
      {students.length === 0 ? (
        <p className="mt-6">Guru belum membagi peran. Coba lagi nanti.</p>
      ) : (
        <Stagger className="mt-5 grid grid-cols-2 gap-3">
          {students.map((s) => (
            <StaggerItem key={s.id}>
              <Link href={`/k/${cls.code}/${s.id}`} className="flex min-h-16 flex-col justify-center rounded-xl border bg-card px-4 py-2 hover:border-primary">
                <span className="font-medium">{s.name}</span>
                <span className="truncate text-[13px] text-muted-foreground">{roleName(event, s.roleId)}</span>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </Shell>
  );
}
