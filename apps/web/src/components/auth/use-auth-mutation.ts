import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { ApiError, setToken, type AuthToken } from "@/lib/api";

/** Masuk atau daftar. Setelah token tersimpan, GuestOnly mengarahkan pengguna ke beranda. */
export function useAuthMutation<T extends FieldValues>(
  action: (input: T) => Promise<AuthToken>,
  form: UseFormReturn<T>,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: action,
    onSuccess: ({ token }) => {
      // Data pengguna sebelumnya tidak boleh terlihat oleh pengguna baru.
      queryClient.clear();
      setToken(token);
    },
    onError: (error) => {
      let hasFieldError = false;
      if (error instanceof ApiError) {
        for (const field of Object.keys(form.getValues()) as Path<T>[]) {
          const message = error.fieldError(field);
          if (!message) continue;
          form.setError(field, { message }, { shouldFocus: !hasFieldError });
          hasFieldError = true;
        }
      }
      if (hasFieldError) return;
      form.setError("root", {
        message: error instanceof ApiError ? error.message : "Terjadi kesalahan. Silakan coba lagi.",
      });
    },
  });
}
