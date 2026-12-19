"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useForm, useWatch, type FieldValues, type UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { SelectField, TextareaField } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { RowsSkeleton } from "@/components/ui/skeleton";
import { Tabs } from "@/components/ui/tabs";
import { TextField } from "@/components/ui/text-field";
import { generateExpression, type ExpressionInput, type ExpressionResult as Result } from "@/lib/api";
import { EDUCATION_LEVELS } from "@/lib/event-form";
import { LANGUAGES, pasambahanFormSchema, petatahFormSchema, type PasambahanFormValues, type PetatahFormValues } from "@/lib/expression-form";
import { applyApiError } from "@/lib/form-errors";
import { queryKeys } from "@/lib/query-keys";
import { ExpressionResult } from "./expression-result";

export function Generator() {
  return (
    <Tabs
      label="Jenis naskah"
      tabs={[
        { label: "Petatah-petitih", content: <PetatahGenerator /> },
        { label: "Pasambahan", content: <PasambahanGenerator /> },
      ]}
    />
  );
}

const MODES = [
  { value: "verified", label: "Dari sumber", hint: "Ungkapan yang sudah diperiksa validator." },
  { value: "creative", label: "Kreasi AI", hint: "Disusun AI dengan rujukan sumber. Perlu Anda periksa." },
] as const;

function PetatahGenerator() {
  const form = useForm<PetatahFormValues, unknown, ExpressionInput>({
    resolver: zodResolver(petatahFormSchema),
    defaultValues: { context: "", mode: "verified", purpose: "", education_level: "", language: "Minangkabau" },
  });
  const generate = useGenerate(form);
  const { errors } = form.formState;
  const creative = useWatch({ control: form.control, name: "mode" }) === "creative";
  const submit = form.handleSubmit((input) => generate.mutate(input));

  function tryCreative() {
    form.setValue("mode", "creative");
    void submit();
  }

  return (
    <div className="flex flex-col gap-8 pt-6">
      <form noValidate onSubmit={submit} className="flex max-w-xl flex-col gap-5">
        <TextField label="Tema" placeholder="Contoh: kebersamaan" error={errors.context?.message} {...form.register("context")} />
        <fieldset>
          <legend className="pb-1 font-medium">Asal ungkapan</legend>
          <div className="divide-y border-y">
            {MODES.map((mode) => (
              <label key={mode.value} className="flex min-h-14 cursor-pointer items-start gap-3 py-3">
                <input type="radio" value={mode.value} className="mt-0.5 size-5 shrink-0 accent-foreground" {...form.register("mode")} />
                <span>
                  <span className="block font-medium">{mode.label}</span>
                  <span className="block text-sm text-muted-foreground">{mode.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {creative && (
          <>
            <TextField
              label="Tujuan (opsional)"
              placeholder="Contoh: membuka acara kelas"
              error={errors.purpose?.message}
              {...form.register("purpose")}
            />
            <div className="grid grid-cols-2 gap-4">
              <SelectField label="Jenjang (opsional)" error={errors.education_level?.message} {...form.register("education_level")}>
                <option value="">Semua</option>
                {EDUCATION_LEVELS.map((level) => (
                  <option key={level}>{level}</option>
                ))}
              </SelectField>
              <LanguageField error={errors.language?.message} {...form.register("language")} />
            </div>
          </>
        )}
        <FormError message={errors.root?.message} />
        <Button type="submit" disabled={generate.isPending} className="md:self-start">
          {creative ? "Buat ungkapan" : "Cari ungkapan"}
        </Button>
      </form>
      <Output
        pending={generate.isPending}
        pendingText={generate.variables?.mode === "creative" ? "Sedang membuat ungkapan…" : "Sedang mencari ungkapan…"}
        result={generate.data}
      >
        {generate.data?.verification_status === "not_found" && (
          <Button variant="outline" onClick={tryCreative} className="md:self-start">
            Buat dengan kreasi AI
          </Button>
        )}
      </Output>
    </div>
  );
}

function PasambahanGenerator() {
  const form = useForm<PasambahanFormValues, unknown, ExpressionInput>({
    resolver: zodResolver(pasambahanFormSchema),
    defaultValues: { context: "", purpose: "", speaker_role: "", audience: "", length: "medium", language: "Minangkabau" },
  });
  const generate = useGenerate(form);
  const { errors } = form.formState;

  return (
    <div className="flex flex-col gap-8 pt-6">
      <form noValidate onSubmit={form.handleSubmit((input) => generate.mutate(input))} className="flex max-w-xl flex-col gap-5">
        <p className="text-muted-foreground">
          AI menyusun draf dari sumber yang tersedia. Urutan adatnya perlu diperiksa guru atau praktisi sebelum dipakai.
        </p>
        <TextareaField
          label="Acara"
          rows={2}
          placeholder="Contoh: pembukaan Makan Bajamba kelas V"
          error={errors.context?.message}
          {...form.register("context")}
        />
        <TextField label="Tujuan (opsional)" placeholder="Contoh: menyambut tamu" error={errors.purpose?.message} {...form.register("purpose")} />
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
          <TextField
            label="Pembicara (opsional)"
            placeholder="Contoh: ketua kelas"
            error={errors.speaker_role?.message}
            {...form.register("speaker_role")}
          />
          <TextField
            label="Pendengar (opsional)"
            placeholder="Contoh: orang tua siswa"
            error={errors.audience?.message}
            {...form.register("audience")}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <SelectField label="Panjang" error={errors.length?.message} {...form.register("length")}>
            <option value="short">Pendek</option>
            <option value="medium">Sedang</option>
            <option value="long">Panjang</option>
          </SelectField>
          <LanguageField error={errors.language?.message} {...form.register("language")} />
        </div>
        <FormError message={errors.root?.message} />
        <Button type="submit" disabled={generate.isPending} className="md:self-start">
          Buat draf
        </Button>
      </form>
      <Output pending={generate.isPending} pendingText="Sedang menyusun draf…" result={generate.data} />
    </div>
  );
}

function useGenerate<T extends FieldValues>(form: UseFormReturn<T, unknown, ExpressionInput>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: generateExpression,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.history }),
    onError: (error) => applyApiError(form, error),
  });
}

function LanguageField(props: Omit<React.ComponentProps<typeof SelectField>, "label" | "children">) {
  return (
    <SelectField label="Bahasa" {...props}>
      {LANGUAGES.map((language) => (
        <option key={language}>{language}</option>
      ))}
    </SelectField>
  );
}

type OutputProps = { pending: boolean; pendingText: string; result?: Result; children?: React.ReactNode };

/** Hasil di bawah form. Digulirkan ke layar saat mulai diproses, karena di ponsel letaknya di luar layar. */
function Output({ pending, pendingText, result, children }: OutputProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (pending) ref.current?.scrollIntoView({ block: "start" });
  }, [pending]);

  if (!pending && !result) return null;
  return (
    <section ref={ref} aria-label="Hasil" className="flex min-h-[70dvh] scroll-mt-6 flex-col gap-6 border-t pt-6">
      {pending ? (
        <>
          <p className="text-muted-foreground">{pendingText}</p>
          <RowsSkeleton label={pendingText} rows={3} />
        </>
      ) : (
        result && (
          <>
            <ExpressionResult result={result} />
            {children}
          </>
        )
      )}
    </section>
  );
}
