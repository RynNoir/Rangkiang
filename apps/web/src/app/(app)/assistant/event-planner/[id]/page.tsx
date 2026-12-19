import type { Metadata } from "next";
import { Suspense } from "react";
import { SavedEvent, SavedEventSkeleton } from "@/components/events/saved-event";

export const metadata: Metadata = { title: "Acara tersimpan" };

export default function SavedEventPage() {
  return (
    <Suspense fallback={<SavedEventSkeleton />}>
      <SavedEvent />
    </Suspense>
  );
}
