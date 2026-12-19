import type { Metadata } from "next";
import { Account } from "@/components/auth/account";
import { PageHeading } from "@/components/layout/page-heading";

export const metadata: Metadata = { title: "Pengaturan" };

export default function SettingsPage() {
  return (
    <>
      <PageHeading>Pengaturan</PageHeading>
      <Account />
    </>
  );
}
