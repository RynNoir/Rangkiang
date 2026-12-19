import { notFound } from "next/navigation";
import { CreateClassForm } from "@/components/guru/create-class";
import { Shell } from "@/components/shell";
import { events, getEvent } from "@/lib/events";

export function generateStaticParams() {
  return events.map((e) => ({ slug: e.slug }));
}

export const metadata = { title: "Buat acara" };

export default async function CreatePage({ params }: PageProps<"/acara/[slug]/buat">) {
  const event = getEvent((await params).slug);
  if (!event) notFound();
  return (
    <Shell back={{ href: `/acara/${event.slug}`, label: event.name }} title="Buat acara">
      <h1 className="text-[26px] leading-tight font-semibold">Buat acara</h1>
      <CreateClassForm slug={event.slug} eventName={event.name} simulation={event.simulation} levels={event.levels} />
    </Shell>
  );
}
