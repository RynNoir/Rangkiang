import { connection } from "next/server";
import { notFound } from "next/navigation";
import { ClassDashboard } from "@/components/guru/dashboard";
import { ClassSetup } from "@/components/guru/setup";
import { ClassNameEditor } from "@/components/guru/unique-name";
import { Shell } from "@/components/shell";
import { requirePageUser } from "@/lib/auth";
import { classReports, hasRole, loadClass } from "@/lib/classes";
import { HttpError } from "@/lib/http";
import { classLevelLabel } from "@/lib/labels";


export default async function ClassPage({ params }: PageProps<"/kelas/[id]">) {
  await connection();
  const { id } = await params;
  const user = await requirePageUser("guru");
  const loaded = await loadClass(id, user.id).catch((e) => {
    if (e instanceof HttpError && e.code === "NOT_FOUND") notFound();
    throw e;
  });
  const { cls, event, plan, students } = loaded;
  const subtitle = `${event.name} · ${classLevelLabel(cls.level)}${cls.performDate ? ` · tampil ${new Date(cls.performDate).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}` : ""}`;

  if (!students.some(hasRole)) {
    return (
      <Shell back={{ href: `/acara/${event.slug}`, label: event.name }} title="Buat acara">
        <ClassNameEditor classId={cls.id} eventSlug={event.slug} level={cls.level} name={cls.name} uniqueness={cls.uniqueness} />
        <p className="mt-1 text-[15px] text-muted-foreground">{subtitle}</p>
        <ClassSetup
          classId={cls.id}
          code={cls.code}
          roles={event.roles.map((r) => ({ id: r.id, name: r.name, speaks: r.speaks, required: r.required }))}
          joined={students.map((s) => ({ id: s.id, name: s.name }))}
          plan={plan.map((p) => ({ role_id: p.roleId, count: p.count, reason: p.reason }))}
        />
      </Shell>
    );
  }

  const data = await classReports(id, user.id);
  return (
    <Shell back={{ href: "/kelas", label: "Acara" }} title="Kesiapan" wide>
      <ClassNameEditor classId={cls.id} eventSlug={event.slug} level={cls.level} name={cls.name} uniqueness={cls.uniqueness} />
      <p className="mt-1 text-[15px] text-muted-foreground">{subtitle}</p>
      <ClassDashboard
        classId={cls.id}
        code={cls.code}
        roles={event.roles.map((r) => ({ id: r.id, name: r.name, speaks: r.speaks }))}
        readiness={data.readiness}
        reports={data.reports.map((r) => ({
          id: r.student.id,
          name: r.student.name,
          role_id: r.student.role_id,
          role_name: r.role_name,
          is_backup: r.student.is_backup,
          level: r.level,
          score: r.score,
          attempted: r.attempted,
          total: r.total,
          teacher_grade: data.evaluations[r.student.id]?.approvedAt ? data.evaluations[r.student.id].teacherGrade : null,
          evaluated: Boolean(data.evaluations[r.student.id]?.aiSummaryJson),
        }))}
      />
    </Shell>
  );
}
