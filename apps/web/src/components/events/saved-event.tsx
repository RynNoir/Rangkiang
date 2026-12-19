"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PageHeading } from "@/components/layout/page-heading";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { ApiError, getEvent, type EventDetail } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { PlanResult } from "./plan-result";

export const eventQueryKey = (id: number) => ["event", id] as const;

export function SavedEvent() {
  const { id } = useParams<{ id: string }>();
  const valid = /^\d+$/.test(id);
  const event = useQuery({ queryKey: eventQueryKey(Number(id)), queryFn: () => getEvent(Number(id)), enabled: valid });

  if (!valid || (event.error instanceof ApiError && event.error.code === "NOT_FOUND")) {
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
        <FormError message={event.error.message} />
        <Button variant="outline" onClick={() => event.refetch()} className="self-start">
          Coba lagi
        </Button>
      </>
    );
  }
  return <SavedEventSkeleton />;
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

export function SavedEventSkeleton() {
  return (
    <div role="status" aria-label="Memuat acara" className="flex flex-col gap-7 pt-8 motion-safe:animate-pulse md:pt-0">
      <div className="h-9 w-3/4 rounded-md bg-muted" />
      <div className="h-5 w-full rounded-md bg-muted" />
      <div className="grid grid-cols-3 gap-3 md:max-w-xl">
        <div className="h-12 rounded-md bg-muted" />
        <div className="h-12 rounded-md bg-muted" />
        <div className="h-12 rounded-md bg-muted" />
      </div>
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="h-14 rounded-md bg-muted" />
      ))}
    </div>
  );
}
