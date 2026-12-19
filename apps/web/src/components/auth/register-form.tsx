"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { TextField } from "@/components/ui/text-field";
import { register, type RegisterInput } from "@/lib/api";
import { registerInputSchema } from "@/lib/api/schemas";
import { useAuthMutation } from "./use-auth-mutation";

export function RegisterForm() {
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerInputSchema),
    defaultValues: { name: "", email: "", password: "" },
  });
  const { mutate, isPending } = useAuthMutation(register, form);
  const { errors } = form.formState;

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[28px] leading-tight font-semibold">Daftar</h1>
        <p className="text-muted-foreground">Buat akun untuk menyimpan rencana acara dan riwayat Anda.</p>
      </div>
      {/* method="post" mencegah kata sandi masuk ke URL bila form dikirim sebelum JavaScript siap. */}
      <form method="post" noValidate onSubmit={form.handleSubmit((input) => mutate(input))} className="flex flex-col gap-5">
        <FormError message={errors.root?.message} />
        <TextField label="Nama" autoComplete="name" error={errors.name?.message} {...form.register("name")} />
        <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...form.register("email")} />
        <TextField
          label="Kata sandi"
          type="password"
          autoComplete="new-password"
          hint="Minimal 8 karakter."
          error={errors.password?.message}
          {...form.register("password")}
        />
        <Button type="submit" disabled={isPending} className="w-full">
          {isPending ? "Sedang mendaftar…" : "Daftar"}
        </Button>
      </form>
      <p>
        Sudah punya akun?{" "}
        <Link href="/login" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Masuk
        </Link>
      </p>
    </>
  );
}
