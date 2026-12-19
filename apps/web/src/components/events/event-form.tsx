"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";
import { useForm, useWatch, type FieldErrors } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { SelectField, TextareaField } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { TextField } from "@/components/ui/text-field";
import { ApiError, type EventInput } from "@/lib/api";
import { EDUCATION_LEVELS, EMPTY_EVENT_FORM, eventFormSchema, OPTIONAL_FIELDS, type EventFormValues } from "@/lib/event-form";
import { formatDuration, formatNumber, parseInteger } from "@/lib/format";
import { applyApiError } from "@/lib/form-errors";

export function EventForm({ error, onSubmit }: { error: Error | null; onSubmit: (input: EventInput) => void }) {
  const form = useForm<EventFormValues, unknown, EventInput>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: EMPTY_EVENT_FORM,
  });
  const optionalRef = useRef<HTMLDetailsElement>(null);
  const { errors } = form.formState;
  const duration = parseInteger(useWatch({ control: form.control, name: "duration_minutes" }));

  // Dijalankan setelah form tampil kembali, karena kolom yang tersembunyi tidak bisa menerima fokus.
  useEffect(() => {
    if (!error) return;
    if (error instanceof ApiError) openOptional(optionalRef.current, (field) => Boolean(error.fieldError(field)));
    applyApiError(form, error);
  }, [error, form]);

  function handleInvalid(invalid: FieldErrors<EventFormValues>) {
    openOptional(optionalRef.current, (field) => Boolean(invalid[field]));
  }

  return (
    <form
      noValidate
      onSubmit={(event) => form.handleSubmit(onSubmit, handleInvalid)(event)}
      className="flex max-w-xl flex-col gap-5"
    >
      <TextField label="Acara" placeholder="Contoh: Makan Bajamba" error={errors.event_type?.message} {...form.register("event_type")} />
      <div className="grid grid-cols-2 gap-4">
        <SelectField label="Jenjang" error={errors.education_level?.message} {...form.register("education_level")}>
          <option value="">Pilih</option>
          {EDUCATION_LEVELS.map((level) => (
            <option key={level}>{level}</option>
          ))}
        </SelectField>
        <TextField label="Kelas" placeholder="Contoh: V" error={errors.class?.message} {...form.register("class")} />
        <TextField label="Jumlah siswa" inputMode="numeric" placeholder="90" error={errors.participants?.message} {...form.register("participants")} />
        <TextField
          label="Durasi (menit)"
          inputMode="numeric"
          placeholder="180"
          hint={duration && duration >= 60 ? `Sama dengan ${formatDuration(duration)}` : undefined}
          error={errors.duration_minutes?.message}
          {...form.register("duration_minutes")}
        />
      </div>
      <TextField
        label="Anggaran (rupiah)"
        inputMode="numeric"
        placeholder="2.000.000"
        error={errors.budget?.message}
        {...form.register("budget", {
          onBlur: (event: React.FocusEvent<HTMLInputElement>) => {
            const value = parseInteger(event.target.value);
            if (value !== null) form.setValue("budget", formatNumber(value));
          },
        })}
      />
      <TextareaField
        label="Tujuan acara"
        placeholder="Contoh: Mengenalkan tradisi dan nilai kebersamaan"
        error={errors.objective?.message}
        {...form.register("objective")}
      />

      <details ref={optionalRef} className="group border-y">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between font-medium [&::-webkit-details-marker]:hidden">
          Tambah detail (opsional)
          <ChevronDown aria-hidden="true" className="size-5 group-open:rotate-180" />
        </summary>
        <div className="flex flex-col gap-5 pt-1 pb-6">
          <TextField label="Nama sekolah" error={errors.school_name?.message} {...form.register("school_name")} />
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
            <TextField label="Tanggal" type="date" error={errors.event_date?.message} {...form.register("event_date")} />
            <TextField label="Tempat" placeholder="Contoh: Aula sekolah" error={errors.location?.message} {...form.register("location")} />
          </div>
          <TextareaField
            label="Perlengkapan yang sudah ada"
            hint="Tulis satu perlengkapan per baris."
            error={errors.available_equipment?.message}
            {...form.register("available_equipment")}
          />
          <TextareaField
            label="Kebutuhan lain"
            placeholder="Contoh: ada siswa yang alergi kacang"
            error={errors.additional_requirements?.message}
            {...form.register("additional_requirements")}
          />
        </div>
      </details>

      <FormError message={errors.root?.message} />
      <Button type="submit" className="w-full md:w-auto md:self-start">
        Buat rencana
      </Button>
    </form>
  );
}

/** Membuka bagian opsional bila ada kolom yang salah di dalamnya. Harus sebelum fokus dipindahkan ke kolom itu. */
function openOptional(details: HTMLDetailsElement | null, hasError: (field: (typeof OPTIONAL_FIELDS)[number]) => boolean) {
  if (details && OPTIONAL_FIELDS.some(hasError)) details.open = true;
}
