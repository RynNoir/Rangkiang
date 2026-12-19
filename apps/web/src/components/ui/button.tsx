import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** Pakai `buttonVariants()` pada <Link> bila tindakannya berpindah halaman. */
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        /** Satu per layar, untuk tindakan utama. */
        primary: "bg-primary text-primary-foreground hover:bg-primary/90",
        /** Ajakan sekunder yang menonjol, misalnya di dalam banner. */
        ink: "bg-ink text-white hover:bg-ink/85",
        outline: "border-[1.5px] border-border bg-card font-medium shadow-soft hover:bg-muted",
        ghost: "hover:bg-muted",
      },
      size: {
        default: "min-h-13 px-6 text-base",
        sm: "min-h-11 px-4.5 text-[15px]",
        icon: "size-11 shrink-0 rounded-lg border bg-card",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);

export function Button({
  className,
  variant,
  size,
  type = "button",
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
