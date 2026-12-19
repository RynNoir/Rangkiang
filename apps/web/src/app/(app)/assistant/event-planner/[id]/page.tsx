import type { Metadata } from "next";
import { Suspense } from "react";
import { SavedEvent } from "@/components/events/saved-event";
import { DetailSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Acara tersimpan" };

export default function SavedEventPage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <SavedEvent />
    </Suspense>
  );
}
