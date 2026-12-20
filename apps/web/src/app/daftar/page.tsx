import { AuthForm, AuthScreen } from "@/components/auth-form";

export const metadata = { title: "Daftar" };

export default function RegisterPage() {
  return (
    <AuthScreen title="Buat akun" subtitle="Pilih peranmu, lalu isi nama dan kata sandi.">
      <AuthForm mode="daftar" demo={process.env.DEMO_LOGIN !== "off"} />
    </AuthScreen>
  );
}
