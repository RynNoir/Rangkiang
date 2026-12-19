import type { Metadata } from "next";
import { PageHeading } from "@/components/layout/page-heading";

export const metadata: Metadata = { title: "Tanya BAM" };

export default function AssistantPage() {
  return (
    <>
      <PageHeading>Tanya BAM</PageHeading>
      <p className="text-muted-foreground">Halaman ini sedang disiapkan.</p>
    </>
  );
}
