import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** Pakai `buttonVariants()` pada <Link> bila tindakannya berpindah halaman. */
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none",
  {
    variants: {
      variant: {
        /** Satu per layar, untuk tindakan utama. */
        primary:
          "bg-primary text-primary-foreground shadow-[0_10px_22px_-10px_rgb(201_71_14/0.75)] hover:-translate-y-0.5 hover:bg-[#b83f0b] hover:shadow-[0_14px_26px_-10px_rgb(201_71_14/0.8)]",
        /** Ajakan sekunder yang menonjol, misalnya di dalam banner. */
        ink: "bg-ink text-white shadow-[0_10px_22px_-12px_rgb(20_20_20/0.7)] hover:-translate-y-0.5 hover:bg-ink/85",
        outline: "border-[1.5px] border-border bg-card font-medium text-foreground shadow-soft hover:border-primary/40 hover:text-primary",
        ghost: "hover:bg-peach hover:text-primary",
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
