import { AuthForm, AuthScreen } from "@/components/auth-form";

export const metadata = { title: "Masuk" };

export default function LoginPage() {
  return (
    <AuthScreen title="Masuk" subtitle="Untuk guru dan siswa.">
      <AuthForm mode="masuk" demo={process.env.DEMO_LOGIN !== "off"} />
    </AuthScreen>
  );
}
