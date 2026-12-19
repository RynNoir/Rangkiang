"use client";

import { useMutation } from "@tanstack/react-query";
import { PageHeading } from "@/components/layout/page-heading";
import { generateEvent } from "@/lib/api";
import { EventForm } from "./event-form";
import { PlanSummary } from "./plan-summary";
import { PlanWaiting } from "./plan-waiting";

/** Form tetap terpasang selama menunggu dan setelah hasil tampil, supaya isian guru tidak hilang. */
export function EventPlanner() {
  const generate = useMutation({ mutationFn: generateEvent });

  return (
    <>
      <PageHeading>{generate.data ? "Rencana acara" : "Buat rencana acara"}</PageHeading>
      {generate.isPending && <PlanWaiting />}
      {generate.data && <PlanSummary plan={generate.data} onEdit={generate.reset} />}
      <div hidden={generate.isPending || generate.isSuccess}>
        <EventForm error={generate.error} onSubmit={(input) => generate.mutate(input)} />
      </div>
    </>
  );
}
