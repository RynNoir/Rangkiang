import { normalize } from "@/lib/scoring";

/** Tandai kata naskah yang terlewat, berurutan (kata yang sama hanya ditandai sebanyak jumlah terlewatnya). */
export function MissingHighlight({ text, missing }: { text: string; missing: string[] }) {
  const queue = [...missing];
  return (
    <>
      {text.split(/(\s+)/).map((tok, i) => {
        const parts = normalize(tok).split(" ").filter(Boolean);
        const hit = parts.length > 0 && parts.some((p) => queue[0] === p);
        if (hit) parts.forEach((p) => queue[0] === p && queue.shift());
        return hit ? (
          <mark key={i} className="rounded bg-destructive-soft px-0.5 text-destructive">
            {tok}
          </mark>
        ) : (
          <span key={i}>{tok}</span>
        );
      })}
    </>
  );
}
