import { cn } from "@/lib/utils";

/** Pita marawa, satu per layar dan menempel di tepi atas. Hiasan saja. */
export function MarawaRibbon({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "grid h-19 w-5.25 shrink-0 grid-cols-3 [clip-path:polygon(0_0,100%_0,100%_100%,50%_84%,0_100%)]",
        className,
      )}
    >
      <div className="bg-marawa-black" />
      <div className="bg-marawa-red" />
      <div className="bg-marawa-yellow" />
    </div>
  );
}
