import type { Metadata } from "next";
import { PageHeading } from "@/components/layout/page-heading";

export const metadata: Metadata = { title: "Pengaturan" };

export default function SettingsPage() {
  return (
    <>
      <PageHeading>Pengaturan</PageHeading>
      <p className="text-muted-foreground">Halaman ini sedang disiapkan.</p>
    </>
  );
}
