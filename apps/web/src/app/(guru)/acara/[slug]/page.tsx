import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { KnowledgeCards, MeaningCard } from "@/components/guru/knowledge";
import { BottomAction, Shell } from "@/components/shell";
import { buttonVariants } from "@/components/ui/button";
import { eventKnowledge } from "@/lib/ai/knowledge";
import { events, getEvent, sources } from "@/lib/events";

export function generateStaticParams() {
  return events.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: PageProps<"/acara/[slug]">) {
  return { title: getEvent((await params).slug)?.name };
}

async function Meaning({ slug }: { slug: string }) {
  // Ringkasan dibaca dari DB/Gemini saat permintaan, bukan saat build.
  await connection();
  const knowledge = await eventKnowledge(getEvent(slug)!);
  return <MeaningCard knowledge={knowledge} />;
}

export default async function EventPage({ params }: PageProps<"/acara/[slug]">) {
  const { slug } = await params;
  const event = getEvent(slug);
  if (!event) notFound();
  const used = sources.filter((s) => event.sources.includes(s.id));
  return (
    <Shell back={{ href: "/", label: "Beranda" }} title="Pengetahuan acara">
      <h1 className="text-[26px] leading-tight font-semibold">{event.name}</h1>
      {event.simulation && <p className="mt-1 text-[15px] text-muted-foreground">Disebut simulasi. Tidak memakai gala nyata seseorang.</p>}
      <Suspense fallback={<MeaningCard knowledge={null} />}>
        <Meaning slug={slug} />
      </Suspense>
      <KnowledgeCards event={event} sources={used} />
      <BottomAction>
        <Link href={`/acara/${slug}/buat`} className={buttonVariants({ className: "w-full" })}>
          Mulai buat acara
        </Link>
      </BottomAction>
    </Shell>
  );
}
