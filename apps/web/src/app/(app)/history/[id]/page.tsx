import type { Metadata } from "next";
import { Suspense } from "react";
import { HistoryEntry } from "@/components/history/history-entry";
import { DetailSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Detail riwayat" };

export default function HistoryEntryPage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <HistoryEntry />
    </Suspense>
  );
}
