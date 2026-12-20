export function RowsSkeleton({ label, rows }: { label: string; rows: number }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-3 motion-safe:animate-pulse">
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="h-14 rounded-md bg-muted" />
      ))}
    </div>
  );
}

/** Mengikuti bentuk halaman hasil: judul, keterangan, lalu isi. */
export function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-7 pt-8 md:pt-0">
      <div className="h-9 w-3/4 rounded-md bg-muted" />
      <div className="h-5 rounded-md bg-muted" />
      <RowsSkeleton label="Memuat" rows={5} />
    </div>
  );
}
