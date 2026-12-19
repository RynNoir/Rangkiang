"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowUp } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { controlClass } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { cn } from "@/lib/utils";

const schema = z.object({
  question: z.string().trim().min(3, "Tulis pertanyaan minimal 3 karakter.").max(1000, "Pertanyaan maksimal 1.000 karakter."),
});

/** Selama jawaban ditunggu, pertanyaan berikutnya boleh ditulis tetapi belum bisa dikirim. */
export function AskForm({ busy, onAsk }: { busy: boolean; onAsk: (question: string) => void }) {
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { question: "" } });
  const error = form.formState.errors.question?.message;

  // Pertanyaan juga bisa dikirim dari daftar contoh, jadi pesan salah di kolom ini sudah tidak berlaku.
  useEffect(() => {
    if (busy) form.clearErrors();
  }, [busy, form]);

  const submit = form.handleSubmit(({ question }) => {
    if (busy) return;
    form.reset();
    onAsk(question);
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-2">
      <div id="question-error">
        <FormError message={error} />
      </div>
      <div className="flex items-end gap-2">
        <textarea
          rows={1}
          aria-label="Pertanyaan"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "question-error" : undefined}
          placeholder="Tulis pertanyaan"
          enterKeyHint="send"
          className={cn(controlClass(error), "field-sizing-content max-h-40 min-h-13 resize-none py-3")}
          onKeyDown={(event) => {
            // Enter mengirim, Shift+Enter membuat baris baru.
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            void submit();
          }}
          {...form.register("question")}
        />
        <Button type="submit" size="icon" aria-label="Kirim pertanyaan" disabled={busy}>
          <ArrowUp aria-hidden="true" className="size-5.5" />
        </Button>
      </div>
    </form>
  );
}
