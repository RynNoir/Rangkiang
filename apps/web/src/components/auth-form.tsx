"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, GraduationCap, Presentation } from "lucide-react";
import { RangkiangMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { controlClass, Field } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { api } from "@/lib/client-api";
import { cn } from "@/lib/utils";

type Role = "guru" | "siswa";

const ROLES: { id: Role; label: string; hint: string; icon: typeof Presentation }[] = [
  { id: "siswa", label: "Siswa", hint: "Gabung kelas dengan kode, latih peranmu.", icon: GraduationCap },
  { id: "guru", label: "Guru", hint: "Buat acara, bagi peran, nilai latihan.", icon: Presentation },
];

/** Form masuk / daftar. Setelah berhasil, diarahkan ke beranda sesuai peran akun. */
export function AuthForm({ mode, demo = false }: { mode: "masuk" | "daftar"; demo?: boolean }) {
  const [role, setRole] = useState<Role>("siswa");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"form" | Role | null>(null);
  const register = mode === "daftar";

  async function signIn(path: string, body: object, by: "form" | Role) {
    setBusy(by);
    setError(null);
    try {
      const res = await api<{ role: Role }>(path, { method: "POST", body });
      const next = new URLSearchParams(window.location.search).get("kode");
      // Navigasi penuh, bukan router: state form (termasuk sandi) dan cache halaman sesi lama ikut dibuang.
      window.location.replace(res.role === "guru" ? "/" : next ? `/siswa?kode=${encodeURIComponent(next)}` : "/siswa");
    } catch (err) {
      setError((err as Error).message);
      setBusy(null);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (register) signIn("/api/auth/register", { role, displayName, username, password }, "form");
    else signIn("/api/auth/login", { username, password }, "form");
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {register && (
        <fieldset>
          <legend className="mb-2 font-medium">Saya mendaftar sebagai</legend>
          <div className="grid grid-cols-2 gap-3">
            {ROLES.map((r) => {
              const on = role === r.id;
              const Icon = r.icon;
              return (
                <label
                  key={r.id}
                  className={cn(
                    "relative flex cursor-pointer flex-col gap-1 rounded-xl border-[1.5px] p-3.5 transition-all",
                    on ? "border-primary bg-peach shadow-[0_8px_20px_-10px_rgb(201_71_14/0.6)]" : "border-border bg-card hover:border-primary/40",
                  )}
                >
                  <input type="radio" name="role" value={r.id} checked={on} onChange={() => setRole(r.id)} className="peer sr-only" />
                  <span className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-semibold">
                      <Icon className="size-5 text-primary" aria-hidden="true" /> {r.label}
                    </span>
                    <span className={cn("grid size-5 place-items-center rounded-full border-2", on ? "border-primary" : "border-input")} aria-hidden="true">
                      {on && <span className="size-2.5 rounded-full bg-primary" />}
                    </span>
                  </span>
                  <span className="text-[13px] leading-snug text-muted-foreground">{r.hint}</span>
                  <span className="pointer-events-none absolute inset-0 rounded-xl peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring" />
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {register && (
        <Field label="Nama lengkap" hint="Nama ini yang dilihat guru dan teman sekelas.">
          {(p) => <input {...p} value={displayName} onChange={(e) => setDisplayName(e.target.value)} required minLength={2} maxLength={60} autoComplete="name" className={cn(controlClass(), "min-h-12 bg-card")} />}
        </Field>
      )}
      <Field label="Nama pengguna" hint={register ? "Huruf kecil, angka, titik, atau garis bawah. Contoh: rina.putri" : undefined}>
        {(p) => (
          <input
            {...p}
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase())}
            required
            minLength={3}
            maxLength={32}
            autoCapitalize="none"
            autoComplete="username"
            className={cn(controlClass(), "min-h-12 bg-card")}
          />
        )}
      </Field>
      <Field label="Kata sandi" hint={register ? "Minimal 8 karakter." : undefined}>
        {(p) => (
          <div className="relative">
            <input
              {...p}
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={register ? 8 : 1}
              autoComplete={register ? "new-password" : "current-password"}
              className={cn(controlClass(), "min-h-12 bg-card pr-12")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label="Tampilkan kata sandi"
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-xl text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-ring"
            >
              {showPassword ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
            </button>
          </div>
        )}
      </Field>

      <FormError message={error ?? undefined} />
      <Button type="submit" className="mt-1 w-full" disabled={busy !== null}>
        {busy === "form" ? "Memproses…" : register ? "Buat akun" : "Masuk"}
        {busy !== "form" && <ArrowRight className="size-5" aria-hidden="true" />}
      </Button>
      <p className="text-center text-[15px] text-muted-foreground">
        {register ? "Sudah punya akun? " : "Belum punya akun? "}
        <Link href={register ? "/masuk" : "/daftar"} className="font-semibold text-primary underline-offset-4 hover:underline">
          {register ? "Masuk" : "Daftar"}
        </Link>
      </p>

      {demo && (
        <div className="border-t pt-4">
          <p className="text-center text-[14px] text-muted-foreground">Mau mencoba dulu? Masuk dengan akun demo.</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {ROLES.map((r) => {
              const Icon = r.icon;
              return (
                <Button key={r.id} type="button" variant="outline" className="px-3 whitespace-nowrap" disabled={busy !== null} onClick={() => signIn("/api/auth/demo", { role: r.id }, r.id)}>
                  <Icon className="size-5 text-primary" aria-hidden="true" />
                  {busy === r.id ? "Memproses…" : `${r.label} demo`}
                </Button>
              );
            })}
          </div>
        </div>
      )}
    </form>
  );
}

/** Tata letak halaman masuk/daftar: panel peach dengan alur singkat (desktop) dan kartu form. */
export function AuthScreen({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <main className="min-h-dvh md:grid md:grid-cols-2 md:gap-6 md:p-4">
      {/* Kartu utama: ringkas di HP, setinggi layar dan menempel saat digulir di desktop. */}
      <section className="hero-card m-3 flex flex-col p-6 md:sticky md:top-4 md:m-0 md:h-[calc(100dvh-2rem)] md:self-start md:items-center md:justify-center md:p-12">
        <p className="flex items-center gap-2 text-lg font-semibold md:absolute md:top-10 md:left-12">
          <RangkiangMark className="h-9 w-7 [--primary:#ffffff]" /> Rangkiang
        </p>
        <div
          aria-hidden="true"
          className="absolute top-8 right-8 hidden size-32 place-items-center rounded-full bg-white/15 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] md:grid"
        >
          <RangkiangMark className="h-24 w-16 [--primary:#ffffff]" />
        </div>
        <div className="mt-4 max-w-md md:mt-0 md:text-center">
          <h2 className="text-[24px] leading-tight font-semibold md:text-[34px]">
            Siapkan acara <span className="rounded-md bg-white box-decoration-clone px-1.5 text-primary">adat</span> bersama kelasmu
          </h2>
          <p className="mt-2 text-[15px] md:hidden">Latihan kato sambah untuk guru dan siswa.</p>
          <ol className="mt-8 hidden w-fit flex-col gap-4 text-left text-[15px] md:mx-auto md:flex">
            {["Guru membuat acara dan membagikan kode kelas.", "Siswa membuat akun, lalu bergabung dengan kode.", "Guru membagi peran; siswa berlatih dan mengirim rekaman.", "AI memberi skor awal, guru menetapkan nilai akhir."].map((t, i) => (
              <li key={t} className="flex items-start gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-card text-sm font-semibold text-primary shadow-soft">{i + 1}</span>
                <span className="pt-0.5">{t}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="flex justify-center px-3 pb-10 md:items-center md:px-0 md:py-6">
        <div className="w-full max-w-md rounded-[28px] border border-white bg-card p-6 shadow-bento md:p-10">
          <h1 className="text-[26px] leading-tight font-semibold">{title}</h1>
          <p className="mt-1 mb-6 text-muted-foreground">{subtitle}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
