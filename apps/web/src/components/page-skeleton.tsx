/** Skeleton halaman saat data dimuat (PRD §10.2). */
export function PageSkeleton({ label = "Memuat…" }: { label?: string }) {
  return (
    <div className="mx-auto max-w-md px-5 pt-20 md:max-w-2xl" role="status" aria-label={label}>
      <div className="flex flex-col gap-4 motion-safe:animate-pulse">
        <div className="h-8 w-3/4 rounded-lg bg-muted" />
        <div className="h-4 w-1/2 rounded bg-muted" />
        <div className="h-32 rounded-xl bg-muted" />
        <div className="h-20 rounded-xl bg-muted" />
        <div className="h-20 rounded-xl bg-muted" />
      </div>
      <p className="mt-4 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
