"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { controlClass, Field, type FieldProps } from "./field";

export function TextField({
  label,
  hint,
  error,
  type = "text",
  className,
  ...props
}: FieldProps & Omit<React.ComponentProps<"input">, "id">) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";

  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => (
        <div className="relative">
          <input
            type={isPassword && visible ? "text" : type}
            className={cn(controlClass(error), "h-13", isPassword && "pr-14", className)}
            {...control}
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
      )}
    </Field>
  );
}
