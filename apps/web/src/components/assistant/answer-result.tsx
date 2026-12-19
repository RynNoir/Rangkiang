import { CircleAlert } from "lucide-react";
import { Sources } from "@/components/sources";
import type { AssistantAnswer } from "@/lib/api";
import { QuestionList } from "./question-list";

/** `onAsk` mengubah pengetahuan terkait menjadi pertanyaan lanjutan yang bisa dipilih. */
export function AnswerResult({ answer, onAsk }: { answer: AssistantAnswer; onAsk?: (question: string) => void }) {
  const related = [...new Set(answer.related_entities)];
  const found = answer.confidence_label === "source_supported";

  return (
    <div className="flex flex-col gap-6">
      {!found && (
        <p className="flex items-center gap-2 font-semibold text-unverified">
          <CircleAlert aria-hidden="true" className="size-5 shrink-0" />
          Tidak ditemukan dalam sumber
        </p>
      )}
      <p className="max-w-[70ch] text-[17px] wrap-anywhere whitespace-pre-line">{answer.answer}</p>
      {found && <Sources sources={answer.sources} />}
      {related.length > 0 &&
        (onAsk ? (
          <QuestionList
            title="Pertanyaan lanjutan"
            questions={related.map((entity) => `Jelaskan ${entity} dalam budaya Minangkabau.`)}
            onAsk={onAsk}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Terkait: {related.join(", ")}</p>
        ))}
    </div>
  );
}
