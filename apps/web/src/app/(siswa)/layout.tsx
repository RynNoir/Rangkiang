import { AppFrame } from "@/components/app-frame";

export default function SiswaLayout({ children }: { children: React.ReactNode }) {
  return <AppFrame variant="siswa">{children}</AppFrame>;
}
