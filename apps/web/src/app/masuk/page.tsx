import { JoinForm } from "@/components/siswa/join-form";
import { Shell } from "@/components/shell";

export const metadata = { title: "Masuk siswa" };

export default function JoinPage() {
  return (
    <Shell back={{ href: "/", label: "Beranda" }}>
      <h1 className="text-[26px] leading-tight font-semibold">Masuk dengan kode kelas</h1>
      <p className="mt-1 text-muted-foreground">Minta kode 6 huruf dari gurumu.</p>
      <JoinForm />
    </Shell>
  );
}
