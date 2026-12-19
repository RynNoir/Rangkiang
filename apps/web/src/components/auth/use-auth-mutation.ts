import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import { setToken, type AuthToken } from "@/lib/api";
import { applyApiError } from "@/lib/form-errors";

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
    onError: (error) => applyApiError(form, error),
  });
}
