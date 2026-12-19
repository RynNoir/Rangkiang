import type { Metadata } from "next";
import { PageHeading } from "@/components/layout/page-heading";

export const metadata: Metadata = { title: "Rencana acara" };

export default function EventPlannerPage() {
  return (
    <>
      <PageHeading>Rencana acara</PageHeading>
      <p className="text-muted-foreground">Halaman ini sedang disiapkan.</p>
    </>
  );
}
