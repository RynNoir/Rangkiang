import type { Metadata } from "next";
import { Generator } from "@/components/expressions/generator";
import { PageHeading } from "@/components/layout/page-heading";

export const metadata: Metadata = { title: "Petatah-petitih" };

export default function GeneratorPage() {
  return (
    <>
      <PageHeading>Petatah-petitih</PageHeading>
      <Generator />
    </>
  );
}
