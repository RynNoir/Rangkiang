"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { PageHeading } from "@/components/layout/page-heading";
import { buttonVariants } from "@/components/ui/button";
import { LoadError } from "@/components/ui/load-error";
import { DetailSkeleton } from "@/components/ui/skeleton";
import { ApiError, getEvent, type EventDetail } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { useIdParam } from "@/lib/use-id-param";
import { PlanResult } from "./plan-result";

export function SavedEvent() {
  const id = useIdParam();
  const event = useQuery({ queryKey: queryKeys.event(id), queryFn: () => getEvent(id!), enabled: id !== null });

  if (id === null || (event.error instanceof ApiError && event.error.code === "NOT_FOUND")) {
    return (
      <>
        <PageHeading>Acara tidak ditemukan</PageHeading>
        <p className="text-muted-foreground">Acara ini tidak ada atau bukan milik akun Anda.</p>
        <NewPlanLink />
      </>
    );
  }
  if (event.data) {
    return (
      <>
        <div className="flex flex-col gap-3">
          <PageHeading>{event.data.plan.event_concept.name}</PageHeading>
          <p>{describe(event.data)}</p>
          <p className="text-sm text-muted-foreground">Disimpan {formatDate(event.data.created_at)}</p>
        </div>
        <PlanResult plan={event.data.plan} />
        <NewPlanLink />
      </>
    );
  }
  if (event.isError) {
    return (
      <>
        <PageHeading>Rencana acara</PageHeading>
        <LoadError message={event.error.message} onRetry={() => event.refetch()} />
      </>
    );
  }
  return <DetailSkeleton />;
}

/** Contoh: SDN 1, SD kelas V, 15 Januari 2027, Aula sekolah */
function describe(event: EventDetail): string {
  return [
    event.school_name,
    `${event.education_level} kelas ${event.class.replace(/^kelas\s+/i, "")}`,
    event.event_date && formatDate(event.event_date),
    event.location,
  ]
    .filter(Boolean)
    .join(", ");
}

function NewPlanLink() {
  return (
    <Link href="/assistant/event-planner" className={buttonVariants({ variant: "outline", className: "md:self-start" })}>
      Buat rencana baru
    </Link>
  );
}
