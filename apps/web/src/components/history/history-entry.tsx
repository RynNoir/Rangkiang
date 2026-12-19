"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { AnswerResult } from "@/components/assistant/answer-result";
import { PlanResult } from "@/components/events/plan-result";
import { useSaveEvent } from "@/components/events/use-save-event";
import { ExpressionResult } from "@/components/expressions/expression-result";
import { ActionBar } from "@/components/layout/action-bar";
import { PageHeading } from "@/components/layout/page-heading";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { LoadError } from "@/components/ui/load-error";
import { DetailSkeleton } from "@/components/ui/skeleton";
import { ApiError, getHistory, type HistoryDetail } from "@/lib/api";
import { assistantAnswerSchema, eventPlanSchema, expressionResultSchema } from "@/lib/api/schemas";
import { formatDateTime } from "@/lib/format";
import { historyHref, historyTitle, historyTypeLabel } from "@/lib/history";
import { queryKeys } from "@/lib/query-keys";
import { useIdParam } from "@/lib/use-id-param";

export function HistoryEntry() {
  const id = useIdParam();
  const entry = useQuery({
    queryKey: [...queryKeys.history, "detail", id],
    queryFn: () => getHistory(id!),
    enabled: id !== null,
  });

  if (id === null || (entry.error instanceof ApiError && entry.error.code === "NOT_FOUND")) {
    return (
      <>
        <PageHeading>Riwayat tidak ditemukan</PageHeading>
        <p className="text-muted-foreground">Riwayat ini tidak ada atau bukan milik akun Anda.</p>
        <Link href="/history" className={buttonVariants({ variant: "outline", className: "md:self-start" })}>
          Lihat semua riwayat
        </Link>
      </>
    );
  }
  if (entry.data) return <Entry entry={entry.data} />;
  if (entry.isError) {
    return (
      <>
        <PageHeading>Riwayat</PageHeading>
        <LoadError message={entry.error.message} onRetry={() => entry.refetch()} />
      </>
    );
  }
  return <DetailSkeleton />;
}

function Entry({ entry }: { entry: HistoryDetail }) {
  return (
    <>
      <div className="flex flex-col gap-3">
        <PageHeading>{historyTypeLabel(entry)}</PageHeading>
        <p className="max-w-[70ch] text-lg font-semibold wrap-anywhere md:text-[22px]">{historyTitle(entry)}</p>
        <p className="text-sm text-muted-foreground">Dibuat {formatDateTime(entry.created_at)}</p>
      </div>
      <Output entry={entry} />
    </>
  );
}

/** Bentuk `output` mengikuti `type`, jadi diperiksa dulu sebelum ditampilkan. */
function Output({ entry }: { entry: HistoryDetail }) {
  switch (entry.type) {
    case "event_plan": {
      const plan = eventPlanSchema.safeParse(entry.output);
      if (!plan.success) return <Unreadable />;
      return (
        <>
          <PlanResult plan={plan.data} />
          <PlanActions entry={entry} />
        </>
      );
    }
    case "assistant_query": {
      const answer = assistantAnswerSchema.safeParse(entry.output);
      return answer.success ? <AnswerResult answer={answer.data} /> : <Unreadable />;
    }
    case "expression": {
      const result = expressionResultSchema.safeParse(entry.output);
      return result.success ? <ExpressionResult result={result.data} /> : <Unreadable />;
    }
  }
}

function PlanActions({ entry }: { entry: HistoryDetail }) {
  // Id riwayat sama dengan generation_id yang dipakai untuk menyimpan.
  const save = useSaveEvent();

  return (
    <ActionBar>
      <FormError message={save.error?.message} />
      {entry.event_id !== null ? (
        <Link href={historyHref(entry)} className={buttonVariants({ className: "md:self-start" })}>
          Buka acara tersimpan
        </Link>
      ) : (
        <Button disabled={save.isPending} onClick={() => save.mutate(entry.id)} className="md:self-start">
          {save.isPending ? "Sedang menyimpan…" : "Simpan acara"}
        </Button>
      )}
    </ActionBar>
  );
}

function Unreadable() {
  return <FormError message="Isi riwayat ini tidak bisa ditampilkan karena formatnya tidak dikenali." />;
}
