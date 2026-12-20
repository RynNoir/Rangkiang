import { AppFrame } from "@/components/app-frame";

export default function GuruLayout({ children }: { children: React.ReactNode }) {
  return <AppFrame variant="guru">{children}</AppFrame>;
}
