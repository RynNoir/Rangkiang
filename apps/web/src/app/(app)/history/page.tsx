import type { Metadata } from "next";
import { HistoryList } from "@/components/history/history-list";
import { PageHeading } from "@/components/layout/page-heading";

export const metadata: Metadata = { title: "Riwayat" };

export default function HistoryPage() {
  return (
    <>
      <PageHeading>Riwayat</PageHeading>
      <HistoryList />
    </>
  );
}
