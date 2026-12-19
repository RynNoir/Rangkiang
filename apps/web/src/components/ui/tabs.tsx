"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";

export type Tab = { label: string; content: React.ReactNode };

export function tabClass(active: boolean): string {
  return cn(
    "-mb-px min-h-12 cursor-pointer border-b-[3px] border-transparent text-[15px] md:text-base",
    active ? "border-primary font-semibold" : "text-muted-foreground hover:text-foreground",
  );
}

/** Tab dengan navigasi panah kiri/kanan, Home, dan End. */
export function Tabs({ label, tabs }: { label: string; tabs: Tab[] }) {
  const id = useId();
  const [active, setActive] = useState(0);

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const last = tabs.length - 1;
    const next = {
      ArrowRight: active === last ? 0 : active + 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;

    event.preventDefault();
    setActive(next);
    event.currentTarget.querySelectorAll<HTMLElement>("[role=tab]")[next].focus();
  }

  return (
    <div>
      <div role="tablist" aria-label={label} onKeyDown={handleKeyDown} className={cn("flex border-b md:justify-start md:gap-8", tabs.length > 2 ? "justify-between" : "gap-8")}>
        {tabs.map((tab, index) => (
          <button
            key={tab.label}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-controls={`${id}-panel-${index}`}
            aria-selected={index === active}
            tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)}
            className={tabClass(index === active)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, index) => (
        <div
          key={tab.label}
          role="tabpanel"
          id={`${id}-panel-${index}`}
          aria-labelledby={`${id}-tab-${index}`}
          tabIndex={0}
          hidden={index !== active}
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
