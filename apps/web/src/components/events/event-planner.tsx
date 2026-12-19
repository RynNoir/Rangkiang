"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";
import { ActionBar } from "@/components/layout/action-bar";
import { PageHeading } from "@/components/layout/page-heading";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { generateEvent, saveEvent } from "@/lib/api";
import { EventForm } from "./event-form";
import { PlanResult } from "./plan-result";
import { PlanWaiting } from "./plan-waiting";
import { eventQueryKey } from "./saved-event";

export function EventPlanner() {
  const [round, setRound] = useState(0);
  return <Planner key={round} onSaved={() => setRound(round + 1)} />;
}

/** Form tetap terpasang selama menunggu dan setelah hasil tampil, supaya isian guru tidak hilang. */
function Planner({ onSaved }: { onSaved: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const generate = useMutation({ mutationFn: generateEvent });
  const save = useMutation({
    mutationFn: saveEvent,
    onSuccess: (event) => {
      queryClient.setQueryData(eventQueryKey(event.id), event);
      // Next menyimpan keadaan halaman ini, jadi kosongkan untuk acara berikutnya bersamaan dengan pindah halaman.
      startTransition(() => {
        router.replace(`/assistant/event-planner/${event.id}`);
        onSaved();
      });
    },
  });
  const plan = generate.data;

  function edit() {
    generate.reset();
    save.reset();
  }

  return (
    <>
      <PageHeading>{plan ? plan.event_concept.name : "Buat rencana acara"}</PageHeading>
      {generate.isPending && <PlanWaiting />}
      {plan && (
        <>
          <PlanResult plan={plan} />
          <ActionBar>
            <FormError message={save.error?.message} />
            <div className="flex gap-3">
              <Button
                variant={plan.validation.passed ? "primary" : "outline"}
                disabled={save.isPending}
                onClick={() => save.mutate(plan.generation_id)}
                className="flex-1 md:flex-none"
              >
                {save.isPending ? "Sedang menyimpan…" : "Simpan acara"}
              </Button>
              <Button
                variant={plan.validation.passed ? "outline" : "primary"}
                disabled={save.isPending}
                onClick={edit}
                className="flex-1 md:flex-none"
              >
                Ubah isian
              </Button>
            </div>
          </ActionBar>
        </>
      )}
      <div hidden={generate.isPending || generate.isSuccess}>
        <EventForm error={generate.error} onSubmit={(input) => generate.mutate(input)} />
      </div>
    </>
  );
}
