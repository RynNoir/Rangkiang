"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { LoadError } from "@/components/ui/load-error";
import { RowsSkeleton } from "@/components/ui/skeleton";
import { tabClass } from "@/components/ui/tabs";
import { listHistory, type GenerationType, type History } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { HISTORY_FILTERS, historyHref, historyTitle, historyTypeLabel } from "@/lib/history";
import { queryKeys } from "@/lib/query-keys";

export function HistoryList() {
  const [type, setType] = useState<GenerationType>();

  return (
    <div className="flex flex-col">
      <div role="group" aria-label="Saring riwayat" className="flex justify-between border-b md:justify-start md:gap-8">
        {HISTORY_FILTERS.map((filter) => (
          <button
            key={filter.label}
            type="button"
            aria-pressed={filter.type === type}
            onClick={() => setType(filter.type)}
            className={tabClass(filter.type === type)}
          >
            {filter.label}
          </button>
        ))}
      </div>
      <Entries key={type ?? "all"} type={type} />
    </div>
  );
}

function Entries({ type }: { type?: GenerationType }) {
  const history = useInfiniteQuery({
    queryKey: [...queryKeys.history, "list", type ?? "all"],
    queryFn: ({ pageParam }) => listHistory(pageParam, type),
    initialPageParam: 1,
    getNextPageParam: ({ meta }) => (meta.current_page < meta.last_page ? meta.current_page + 1 : undefined),
  });

  if (history.isPending) {
    return (
      <div className="pt-4">
        <RowsSkeleton label="Memuat riwayat" rows={5} />
      </div>
    );
  }
  if (!history.data) {
    return (
      <div className="pt-6">
        <LoadError message={history.error.message} onRetry={() => history.refetch()} />
      </div>
    );
  }

  const entries = history.data.pages.flatMap((page) => page.data);
  if (entries.length === 0) return <Empty filtered={type !== undefined} />;

  return (
    <>
      <ul className="divide-y">
        {entries.map((entry) => (
          <Row key={entry.id} entry={entry} />
        ))}
      </ul>
      {history.hasNextPage && (
        <div className="flex flex-col gap-3 border-t pt-5 md:items-start">
          {history.isFetchNextPageError && <FormError message={history.error.message} />}
          <Button variant="outline" disabled={history.isFetchingNextPage} onClick={() => history.fetchNextPage()}>
            {history.isFetchingNextPage ? "Sedang memuat…" : "Muat lebih banyak"}
          </Button>
        </div>
      )}
    </>
  );
}

function Row({ entry }: { entry: History }) {
  return (
    <li>
      <Link href={historyHref(entry)} className="group flex items-start justify-between gap-4 py-3.5">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="line-clamp-2 font-medium wrap-anywhere group-hover:underline">{historyTitle(entry)}</span>
          <span className="text-sm text-muted-foreground">
            {historyTypeLabel(entry)}, {formatDateTime(entry.created_at)}
          </span>
        </span>
        {entry.event_id !== null && (
          <span className="flex shrink-0 items-center gap-1.5 pt-0.5 text-sm">
            <CircleCheck aria-hidden="true" className="size-4" />
            Tersimpan
          </span>
        )}
      </Link>
    </li>
  );
}

function Empty({ filtered }: { filtered: boolean }) {
  return (
    <div className="flex flex-col gap-5 pt-6 md:items-start">
      <p className="text-muted-foreground">
        {filtered ? "Belum ada riwayat jenis ini." : "Belum ada riwayat. Semua rencana dan jawaban yang Anda buat akan tercatat di sini."}
      </p>
      {!filtered && (
        <Link href="/assistant/event-planner" className={buttonVariants()}>
          Buat rencana acara
        </Link>
      )}
    </div>
  );
}
