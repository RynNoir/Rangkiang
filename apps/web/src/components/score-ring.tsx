"use client";

import { motion } from "motion/react";

/** Cincin skor yang terisi (PRD §10.2, 800 ms). */
export function ScoreRing({ score, size = 88 }: { score: number; size?: number }) {
  const r = 36;
  const c = 2 * Math.PI * r;
  const color = score >= 80 ? "var(--leaf)" : score >= 60 ? "var(--warning)" : "var(--destructive)";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 88 88" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="44" cy="44" r={r} fill="none" stroke="var(--muted)" strokeWidth="8" />
        <motion.circle
          cx="44"
          cy="44"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - score / 100) }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-2xl font-semibold tabular-nums" aria-label={`Skor ${score} dari 100`}>
        {score}
      </span>
    </div>
  );
}
