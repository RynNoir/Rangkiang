import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Bagian yang bisa dibuka dan ditutup. */
export function Disclosure({ title, className, children, ...props }: React.ComponentProps<"details"> & { title: string }) {
  return (
    <details className={cn("group border-y", className)} {...props}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between font-medium [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown aria-hidden="true" className="size-5 group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-5 pt-1 pb-6">{children}</div>
    </details>
  );
}
