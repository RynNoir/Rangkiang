import { CircleAlert } from "lucide-react";

/** Error yang berlaku untuk seluruh form, bukan satu kolom. */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <p role="alert" className="flex items-start gap-2 font-medium text-destructive">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      {message}
    </p>
  );
}
