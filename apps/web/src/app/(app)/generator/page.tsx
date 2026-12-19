import type { Metadata } from "next";
import { PageHeading } from "@/components/layout/page-heading";

export const metadata: Metadata = { title: "Petatah-petitih" };

export default function GeneratorPage() {
  return (
    <>
      <PageHeading>Petatah-petitih</PageHeading>
      <p className="text-muted-foreground">Halaman ini sedang disiapkan.</p>
    </>
  );
}
