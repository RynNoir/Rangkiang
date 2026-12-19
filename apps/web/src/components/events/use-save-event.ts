import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { saveEvent } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

/** Menyimpan rencana lalu membuka halaman acaranya. `onSaved` berjalan bersamaan dengan pindah halaman. */
export function useSaveEvent(onSaved?: () => void) {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: saveEvent,
    onSuccess: (event) => {
      queryClient.setQueryData(queryKeys.event(event.id), event);
      void queryClient.invalidateQueries({ queryKey: queryKeys.history });
      startTransition(() => {
        router.replace(`/assistant/event-planner/${event.id}`);
        onSaved?.();
      });
    },
  });
}
