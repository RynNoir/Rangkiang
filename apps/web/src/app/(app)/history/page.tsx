import type { Metadata } from "next";
import { PageHeading } from "@/components/layout/page-heading";

export const metadata: Metadata = { title: "Riwayat" };

export default function HistoryPage() {
  return (
    <>
      <PageHeading>Riwayat</PageHeading>
      <p className="text-muted-foreground">Halaman ini sedang disiapkan.</p>
    </>
  );
}
