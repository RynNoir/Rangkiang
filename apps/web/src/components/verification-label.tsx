import { CircleAlert, CircleCheck, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUS = {
  verified: { text: "Terverifikasi", icon: CircleCheck, className: "text-verified" },
  unverified: { text: "Belum terverifikasi", icon: CircleAlert, className: "text-unverified" },
  ai_generated: {
    text: "Kreasi AI, bukan ungkapan adat",
    icon: Sparkles,
    className: "rounded-md border-[1.5px] border-dashed border-ai-creative px-2.5 py-1 text-ai-creative",
  },
} as const;

/** `text` menggantikan teks bawaan bila API mengirim label yang wajib ditampilkan. */
export function VerificationLabel({ status, text }: { status: keyof typeof STATUS; text?: string | null }) {
  const { text: defaultText, icon: Icon, className } = STATUS[status];

  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm font-medium", className)}>
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      {text ?? defaultText}
    </span>
  );
}
