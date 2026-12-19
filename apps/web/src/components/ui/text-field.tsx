"use client";

import { CircleAlert, Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";

type TextFieldProps = Omit<React.ComponentProps<"input">, "id"> & {
  label: string;
  hint?: string;
  error?: string;
};

export function TextField({ label, hint, error, type = "text", className, ...props }: TextFieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";
  const note = error ?? hint;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && visible ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          className={cn(
            "h-13 w-full rounded-lg border-[1.5px] border-input bg-background px-4 text-base placeholder:text-muted-foreground",
            isPassword && "pr-14",
            error && "border-destructive",
            className,
          )}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            aria-label="Tampilkan kata sandi"
            aria-pressed={visible}
            onClick={() => setVisible((value) => !value)}
            className="absolute inset-y-0 right-0 flex w-13 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
          >
            {visible ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
          </button>
        )}
      </div>
      {note && (
        <p
          id={`${id}-note`}
          className={cn("flex items-start gap-1.5 text-sm", error ? "text-destructive" : "text-muted-foreground")}
        >
          {error && <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
          {note}
        </p>
      )}
    </div>
  );
}
