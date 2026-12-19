"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { clearToken, getMe, logout } from "@/lib/api";

export function Account() {
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: getMe });
  const signOut = useMutation({
    mutationFn: logout,
    // Tetap keluar di perangkat ini walaupun server tidak terjangkau.
    onSettled: () => {
      clearToken();
      queryClient.clear();
    },
  });

  return (
    <div className="flex flex-col items-start gap-6">
      {me.isPending && <div role="status" aria-label="Memuat akun" className="h-12 w-56 rounded-md bg-muted" />}
      {me.isError && <FormError message={me.error.message} />}
      {me.data && (
        <div>
          <p className="font-medium">{me.data.name}</p>
          <p className="text-sm text-muted-foreground">{me.data.email}</p>
        </div>
      )}
      <Button variant="outline" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
        {signOut.isPending ? "Sedang keluar…" : "Keluar"}
      </Button>
    </div>
  );
}
