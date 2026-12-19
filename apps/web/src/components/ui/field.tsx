"use client";

import { CircleAlert } from "lucide-react";
import { useId } from "react";
import { cn } from "@/lib/utils";

export type FieldProps = { label: string; hint?: string; error?: string };

type ControlProps = { id: string; "aria-invalid"?: true; "aria-describedby"?: string };

/** Gaya dasar semua kolom isian. */
export function controlClass(error?: string): string {
  return cn(
    "w-full rounded-lg border-[1.5px] border-input bg-background px-4 text-base placeholder:text-muted-foreground",
    error && "border-destructive",
  );
}

/** Label, petunjuk, dan pesan error yang terhubung ke satu kolom isian. */
export function Field({ label, hint, error, children }: FieldProps & { children: (props: ControlProps) => React.ReactNode }) {
  const id = useId();
  const note = error ?? hint;

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": note ? `${id}-note` : undefined,
      })}
      {note && (
        <p
          id={`${id}-note`}
          className={cn("flex items-start gap-1.5 text-sm", error ? "text-destructive" : "text-muted-foreground")}
        >
          {error && <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
          {note}
        </p>
      )}
    </div>
  );
}

export function TextareaField({ label, hint, error, className, ...props }: FieldProps & Omit<React.ComponentProps<"textarea">, "id">) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => <textarea rows={3} className={cn(controlClass(error), "py-3", className)} {...control} {...props} />}
    </Field>
  );
}

export function SelectField({ label, hint, error, className, children, ...props }: FieldProps & Omit<React.ComponentProps<"select">, "id">) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => (
        <select className={cn(controlClass(error), "h-13 px-2.5", className)} {...control} {...props}>
          {children}
        </select>
      )}
    </Field>
  );
}
