import type { Source } from "@/lib/api";
import { VerificationLabel } from "./verification-label";

export function Sources({ sources }: { sources: Source[] }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold md:text-[22px]">Sumber</h2>
      {sources.length === 0 ? (
        <p className="text-muted-foreground">Tidak ada sumber yang ditemukan. Periksa isi budayanya sebelum dipakai.</p>
      ) : (
        <ul className="divide-y">
          {sources.map((source, index) => (
            <li key={index} className="flex flex-col gap-1 py-3 md:flex-row md:items-center md:justify-between md:gap-6">
              <span className="min-w-0 wrap-break-word">
                {source.document_title}
                {source.page != null && <span className="text-muted-foreground">, halaman {source.page}</span>}
              </span>
              <span className="shrink-0">
                <VerificationLabel status={source.verification_status} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
