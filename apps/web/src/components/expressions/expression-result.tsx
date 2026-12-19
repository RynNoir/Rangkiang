import { Sources } from "@/components/sources";
import { CopyButton } from "@/components/ui/copy-button";
import { VerificationLabel } from "@/components/verification-label";
import type { ExpressionResult as Result } from "@/lib/api";
import { draftCopyText, expressionCopyText } from "@/lib/expression-form";

export function ExpressionResult({ result }: { result: Result }) {
  const { expressions, pasambahan_draft: draft, notice } = result;
  // Keterangan wajib tampil, tetapi tidak perlu diulang bila sudah menjadi label ungkapan atau draf.
  const showNotice = notice && !draft && !expressions.some((row) => row.label === notice);

  return (
    <div className="flex flex-col gap-6">
      {showNotice && <p>{notice}</p>}
      {!notice && !draft && expressions.length === 0 && <p>Ungkapan tidak ditemukan dalam sumber.</p>}

      {expressions.length > 0 && (
        <div className="divide-y">
          {expressions.map((row, index) => (
            <section key={index} className="flex flex-col items-start gap-4 py-6 first:pt-0">
              <p className="max-w-[30ch] text-[25px] leading-snug font-medium wrap-anywhere whitespace-pre-line">{row.text}</p>
              <VerificationLabel status={row.verification_status} text={row.label} />
              <dl className="flex max-w-[70ch] flex-col gap-3">
                <Item label="Arti" value={row.meaning} />
                <Item label="Tafsir" value={row.interpretation} />
                <Item label="Digunakan saat" value={row.usage_context} />
                {row.source && (
                  <Item
                    label="Sumber"
                    value={row.source.page == null ? row.source.document_title : `${row.source.document_title}, halaman ${row.source.page}`}
                  />
                )}
              </dl>
              <CopyButton text={expressionCopyText(row)} label="Salin ungkapan" />
            </section>
          ))}
        </div>
      )}

      {draft && (
        <div className="flex flex-col items-start gap-5">
          <VerificationLabel status="ai_generated" text={notice} />
          <dl className="flex max-w-[70ch] flex-col gap-5">
            <Item label="Pembukaan" value={draft.opening} />
            <Item label="Isi" value={draft.main_script} />
            <Item label="Penutup" value={draft.closing} />
            <Item label="Penjelasan" value={draft.explanation} />
          </dl>
          <CopyButton text={draftCopyText(draft, notice)} label="Salin draf" />
        </div>
      )}

      {result.sources.length > 0 && <Sources sources={result.sources} />}
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div>
      <dt className="font-semibold">{label}</dt>
      <dd className="wrap-anywhere whitespace-pre-line">{value}</dd>
    </div>
  );
}
