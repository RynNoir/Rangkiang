"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "./button";

/** Papan klip hanya tersedia di HTTPS atau localhost, jadi kegagalan diberitahukan. */
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 3000);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  const Icon = status === "copied" ? Check : Copy;

  return (
    <Button variant="outline" size="sm" onClick={copy}>
      <Icon aria-hidden="true" className="size-4.5" />
      <span aria-live="polite">{{ idle: label, copied: "Tersalin", failed: "Gagal menyalin" }[status]}</span>
    </Button>
  );
}
