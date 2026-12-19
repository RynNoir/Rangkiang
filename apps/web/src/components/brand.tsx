import { cn } from "@/lib/utils";

/**
 * Siluet rangkiang (lumbung bergonjong). `fill` 0–1 menggambar isi padi dari bawah,
 * dipakai di halaman pengetahuan untuk "mengisi lumbung".
 */
export function RangkiangMark({ fill = 1, className }: { fill?: number; className?: string }) {
  const level = Math.max(0, Math.min(1, fill));
  const top = 30 + (1 - level) * 22;
  return (
    <svg viewBox="0 0 48 64" aria-hidden="true" className={cn("h-10 w-8", className)}>
      <path d="M4 24 C10 22 14 12 24 4 C34 12 38 22 44 24 L40 28 L8 28 Z" fill="var(--primary)" />
      <rect x="10" y="28" width="28" height="24" rx="2" fill="var(--card)" stroke="var(--foreground)" strokeWidth="2" />
      <clipPath id="rangkiang-body">
        <rect x="11" y="29" width="26" height="22" />
      </clipPath>
      <rect x="11" y={top} width="26" height="60" fill="var(--highlight)" clipPath="url(#rangkiang-body)" style={{ transition: "y 400ms ease-out" }} />
      <path d="M12 52 L10 62 M36 52 L38 62 M24 52 L24 62" stroke="var(--foreground)" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 36 L24 40 L32 36" fill="none" stroke="var(--leaf)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
