"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { PageHeading } from "@/components/layout/page-heading";
import { LoadError } from "@/components/ui/load-error";
import { RowsSkeleton } from "@/components/ui/skeleton";
import { ApiError, askAssistant, type AssistantAnswer } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { AnswerResult } from "./answer-result";
import { AskForm } from "./ask-form";
import { QuestionList } from "./question-list";

type Exchange = { id: number; question: string; answer?: AssistantAnswer; error?: string };

const EXAMPLES = [
  "Apa filosofi Makan Bajamba dalam budaya Minangkabau?",
  "Bagaimana tata cara Makan Bajamba?",
  "Apa kegunaan petatah-petitih dalam acara adat?",
];

/** Tanya jawab selama halaman terbuka. Semua jawaban juga tercatat di Riwayat. */
export function Assistant() {
  const queryClient = useQueryClient();
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const latest = useRef<HTMLElement>(null);
  const count = exchanges.length;

  function update(id: number, change: Partial<Exchange>) {
    setExchanges((rows) => rows.map((row) => (row.id === id ? { ...row, ...change } : row)));
  }

  const ask = useMutation({
    mutationFn: ({ question }: Exchange) => askAssistant(question),
    onSuccess: (answer, { id }) => {
      update(id, { answer });
      void queryClient.invalidateQueries({ queryKey: queryKeys.history });
    },
    onError: (error, { id }) =>
      update(id, { error: error instanceof ApiError ? error.message : "Terjadi kesalahan. Silakan coba lagi." }),
  });
  const busy = exchanges.some((row) => !row.answer && !row.error);

  function handleAsk(question: string) {
    if (busy) return;
    const exchange = { id: count, question };
    setExchanges([...exchanges, exchange]);
    ask.mutate(exchange);
  }

  function handleRetry(exchange: Exchange) {
    if (busy) return;
    update(exchange.id, { error: undefined });
    ask.mutate(exchange);
  }

  // Pertanyaan baru dibawa ke atas layar, supaya jawabannya terbaca dari awal.
  useEffect(() => {
    if (count > 1) latest.current?.scrollIntoView({ block: "start" });
  }, [count]);

  return (
    // Tinggi dan margin menempatkan kolom tanya tepat di atas menu bawah (ponsel) atau di tepi bawah layar (desktop).
    <div className="-mb-[2.8125rem] flex min-h-[calc(100dvh-4.1875rem)] flex-col md:-mb-14 md:min-h-[calc(100dvh-3.5rem)]">
      <PageHeading>Tanya BAM</PageHeading>

      {count === 0 && (
        <div className="flex flex-col gap-6 pt-5.5 pb-8 md:pt-8">
          <p className="max-w-[60ch]">
            Tanyakan adat dan budaya Minangkabau. Jawaban disusun AI dari dokumen yang tersedia dan disertai sumbernya.
          </p>
          <QuestionList title="Contoh pertanyaan" questions={EXAMPLES} onAsk={handleAsk} />
        </div>
      )}

      <div className="divide-y">
        {exchanges.map((exchange, index) => {
          const isLatest = index === count - 1;
          return (
            <article
              key={exchange.id}
              ref={isLatest ? latest : undefined}
              className="flex flex-col gap-5 py-7 last:min-h-[calc(100dvh-11rem)] first:last:min-h-0"
            >
              <h2 className="max-w-[40ch] text-2xl leading-snug font-semibold wrap-anywhere whitespace-pre-line">{exchange.question}</h2>
              {exchange.answer ? (
                <AnswerResult answer={exchange.answer} onAsk={isLatest ? handleAsk : undefined} />
              ) : exchange.error ? (
                <LoadError message={exchange.error} onRetry={() => handleRetry(exchange)} />
              ) : (
                <div className="flex flex-col gap-4">
                  <p className="text-muted-foreground">Sedang mencari jawaban di sumber…</p>
                  <RowsSkeleton label="Sedang mencari jawaban" rows={3} />
                </div>
              )}
            </article>
          );
        })}
      </div>
      <p role="status" className="sr-only">
        {exchanges[count - 1]?.answer ? "Jawaban sudah tampil." : ""}
      </p>

      <div className="sticky bottom-[calc(3.6875rem+max(0.5rem,env(safe-area-inset-bottom)))] mt-auto flex flex-col gap-2 bg-background pt-2 pb-3 md:bottom-0 md:pb-6">
        <AskForm busy={busy} onAsk={handleAsk} />
        <p className="text-[13px] text-muted-foreground">Setiap pertanyaan dijawab terpisah, jadi sebutkan topiknya.</p>
      </div>
    </div>
  );
}
