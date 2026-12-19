import { ChevronRight } from "lucide-react";

export function QuestionList({ title, questions, onAsk }: { title: string; questions: string[]; onAsk: (question: string) => void }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-semibold">{title}</h3>
      <ul className="divide-y border-y">
        {questions.map((question) => (
          <li key={question}>
            <button
              type="button"
              onClick={() => onAsk(question)}
              className="flex min-h-13 w-full cursor-pointer items-center justify-between gap-4 py-2.5 text-left hover:underline"
            >
              <span className="min-w-0 wrap-anywhere">{question}</span>
              <ChevronRight aria-hidden="true" className="size-4.5 shrink-0 text-muted-foreground" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
