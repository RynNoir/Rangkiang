import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { ApiError } from "./api";

/** Menempatkan error API di kolomnya, atau di `root` bila berlaku untuk seluruh form. */
export function applyApiError<T extends FieldValues, C, O>(form: UseFormReturn<T, C, O>, error: Error): void {
  let hasFieldError = false;

  if (error instanceof ApiError) {
    for (const field of Object.keys(form.getValues()) as Path<T>[]) {
      const message = error.fieldError(field);
      if (!message) continue;
      form.setError(field, { message }, { shouldFocus: !hasFieldError });
      hasFieldError = true;
    }
  }

  if (!hasFieldError) {
    form.setError("root", {
      message: error instanceof ApiError ? error.message : "Terjadi kesalahan. Silakan coba lagi.",
    });
  }
}
