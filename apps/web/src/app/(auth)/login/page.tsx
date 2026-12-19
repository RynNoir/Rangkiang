import type { Metadata } from "next";
import { PageHeading } from "@/components/layout/page-heading";

export const metadata: Metadata = { title: "Masuk" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-5.5 px-6 pb-10 md:pt-14">
      <PageHeading>Masuk</PageHeading>
      <p className="text-muted-foreground">Halaman ini sedang disiapkan.</p>
    </main>
  );
}
