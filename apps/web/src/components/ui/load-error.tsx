import { Button } from "./button";
import { FormError } from "./form-error";

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <FormError message={message} />
      <Button variant="outline" onClick={onRetry}>
        Coba lagi
      </Button>
    </div>
  );
}
