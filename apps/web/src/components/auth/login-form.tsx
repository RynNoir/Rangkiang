"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { TextField } from "@/components/ui/text-field";
import { login, type LoginInput } from "@/lib/api";
import { loginInputSchema } from "@/lib/api/schemas";
import { useAuthMutation } from "./use-auth-mutation";

export function LoginForm() {
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginInputSchema),
    defaultValues: { email: "", password: "" },
  });
  const { mutate, isPending } = useAuthMutation(login, form);
  const { errors } = form.formState;

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[28px] leading-tight font-semibold">Masuk</h1>
        <p className="text-muted-foreground">Lanjutkan menyiapkan kegiatan dan materi BAM Anda.</p>
      </div>
      {/* method="post" mencegah kata sandi masuk ke URL bila form dikirim sebelum JavaScript siap. */}
      <form method="post" noValidate onSubmit={form.handleSubmit((input) => mutate(input))} className="flex flex-col gap-5">
        <FormError message={errors.root?.message} />
        <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...form.register("email")} />
        <TextField
          label="Kata sandi"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...form.register("password")}
        />
        <Button type="submit" disabled={isPending} className="w-full">
          {isPending ? "Sedang masuk…" : "Masuk"}
        </Button>
      </form>
      <p>
        Belum punya akun?{" "}
        <Link href="/register" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Daftar
        </Link>
      </p>
    </>
  );
}
