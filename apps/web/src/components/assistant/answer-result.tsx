import { CircleAlert } from "lucide-react";
import { Sources } from "@/components/sources";
import type { AssistantAnswer } from "@/lib/api";

export function AnswerResult({ answer }: { answer: AssistantAnswer }) {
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
      {answer.related_entities.length > 0 && (
        <p className="text-sm text-muted-foreground">Terkait: {answer.related_entities.join(", ")}</p>
      )}
    </div>
  );
}
