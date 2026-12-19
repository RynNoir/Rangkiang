import { VerificationLabel } from "@/components/verification-label";
import type { EventPlan } from "@/lib/api";
import { formatDuration, formatNumber, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

/*
 * Di ponsel kepala tabel dan kolom tambahan disembunyikan, lalu isinya ditulis di bawah kolom utama,
 * sehingga tabel terbaca sebagai daftar dan tidak perlu digeser ke samping.
 */
const WIDE = "hidden md:table-cell";

type Column = { label: string; wide?: boolean; right?: boolean };

function Table({ caption, columns, children }: { caption: string; columns: Column[]; children: React.ReactNode }) {
  return (
    <table className="w-full">
      <caption className="sr-only">{caption}</caption>
      <thead className="max-md:sr-only">
        <tr className="border-b text-sm text-muted-foreground">
          {columns.map(({ label, wide, right }) => (
            <th key={label} scope="col" className={cn("py-3 pr-4 text-left font-normal last:pr-0", wide && WIDE, right && "text-right")}>
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y">{children}</tbody>
    </table>
  );
}

function Cell({ className, ...props }: React.ComponentProps<"td">) {
  return <td className={cn("py-3.5 pr-4 align-top wrap-anywhere last:pr-0", className)} {...props} />;
}

function Detail({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

function Empty() {
  return <p className="py-6 text-muted-foreground">Rencana ini tidak memuat bagian ini.</p>;
}

export function Rundown({ rows }: { rows: EventPlan["rundown"] }) {
  if (rows.length === 0) return <Empty />;
  return (
    <Table
      caption="Rundown acara"
      columns={[{ label: "Waktu" }, { label: "Kegiatan" }, { label: "Durasi", wide: true }, { label: "Penanggung jawab", wide: true }]}
    >
      {rows.map((row, index) => (
        <tr key={index}>
          <Cell className="w-22 md:w-48">
            <span className="font-medium">{row.start_time}</span>
            <span className="max-md:sr-only"> sampai {row.end_time}</span>
            <Detail className="md:hidden">{formatDuration(row.duration_minutes)}</Detail>
          </Cell>
          <Cell>
            <p className="font-medium">{row.activity}</p>
            <Detail>{row.description}</Detail>
            <Detail className="md:hidden">Penanggung jawab: {row.person_in_charge}</Detail>
          </Cell>
          <Cell className={cn(WIDE, "w-32")}>{formatDuration(row.duration_minutes)}</Cell>
          <Cell className={cn(WIDE, "w-44")}>{row.person_in_charge}</Cell>
        </tr>
      ))}
    </Table>
  );
}

export function StudentGroups({ groups }: { groups: EventPlan["student_groups"] }) {
  if (groups.length === 0) return <Empty />;
  return (
    <Table caption="Kelompok siswa" columns={[{ label: "Kelompok dan tugas" }, { label: "Perlengkapan", wide: true }, { label: "Jumlah", right: true }]}>
      {groups.map((group, index) => {
        const equipment = group.equipment.join(", ");
        return (
          <tr key={index}>
            <Cell>
              <p className="font-medium">{group.group_name}</p>
              <Detail>{group.responsibility}</Detail>
              {equipment && <Detail className="md:hidden">Perlengkapan: {equipment}</Detail>}
            </Cell>
            <Cell className={cn(WIDE, "w-2/5")}>{equipment || "Tidak ada"}</Cell>
            <Cell className="w-24 text-right whitespace-nowrap">{formatNumber(group.student_count)} siswa</Cell>
          </tr>
        );
      })}
    </Table>
  );
}

type PricedRow = { item: string; quantity: number; price: number; subtotal: number; notes?: string };

function PriceTable({ caption, rows }: { caption: string; rows: PricedRow[] }) {
  return (
    <Table
      caption={caption}
      columns={[
        { label: "Barang" },
        { label: "Jumlah", wide: true, right: true },
        { label: "Harga satuan", wide: true, right: true },
        { label: "Subtotal", right: true },
      ]}
    >
      {rows.map((row, index) => (
        <tr key={index}>
          <Cell>
            <p>{row.item}</p>
            {row.notes && <Detail>{row.notes}</Detail>}
            <Detail className="md:hidden">
              {formatNumber(row.quantity)} × {formatRupiah(row.price)}
            </Detail>
          </Cell>
          <Cell className={cn(WIDE, "w-24 text-right")}>{formatNumber(row.quantity)}</Cell>
          <Cell className={cn(WIDE, "w-36 text-right")}>{formatRupiah(row.price)}</Cell>
          <Cell className="w-32 text-right whitespace-nowrap md:w-36">{formatRupiah(row.subtotal)}</Cell>
        </tr>
      ))}
    </Table>
  );
}

export function BudgetPanel({ budget, equipment }: Pick<EventPlan, "budget" | "equipment">) {
  const totals = [
    ["Total estimasi", formatRupiah(budget.total)],
    ["Anggaran Anda", formatRupiah(budget.available)],
    [budget.remaining < 0 ? "Kurang" : "Sisa", formatRupiah(Math.abs(budget.remaining))],
  ];

  // Anggaran biasanya disusun dari daftar perlengkapan yang sama, jadi barang yang sudah tercantum tidak diulang.
  const notes = new Map(equipment.map((row) => [row.item, row.notes]));
  const budgeted = new Set(budget.items.map((row) => row.item));
  const others = equipment.filter((row) => !budgeted.has(row.item));

  return (
    <div className="flex flex-col gap-6">
      <div>
        {budget.items.length === 0 ? (
          <Empty />
        ) : (
          <PriceTable caption="Rincian anggaran" rows={budget.items.map((row) => ({ ...row, price: row.unit_cost, notes: notes.get(row.item) }))} />
        )}
        <dl className="border-t">
          {totals.map(([label, value], index) => (
            <div
              key={label}
              className={cn("flex justify-between gap-4 pt-3", index === 2 && "font-semibold", index === 2 && budget.remaining < 0 && "text-destructive")}
            >
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {others.length > 0 && (
        <section>
          <h3 className="font-semibold">Perlengkapan lain</h3>
          <PriceTable caption="Perlengkapan lain" rows={others.map((row) => ({ ...row, price: row.unit_price }))} />
        </section>
      )}
      <Detail>Semua harga adalah estimasi AI. Cek harga setempat sebelum berbelanja.</Detail>
    </div>
  );
}

const SCRIPT_TITLES: Record<EventPlan["cultural_scripts"][number]["kind"], string> = {
  opening: "Pembukaan",
  mc: "Pembawa acara",
  cultural_introduction: "Pengantar budaya",
  petatah_petitih: "Petatah-petitih",
  closing: "Penutup",
};

export function Scripts({ scripts }: { scripts: EventPlan["cultural_scripts"] }) {
  if (scripts.length === 0) return <Empty />;
  return (
    <div className="divide-y">
      {scripts.map((script, index) => (
        <section key={index} className="flex flex-col gap-2 py-5">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <h3 className="font-semibold">{SCRIPT_TITLES[script.kind]}</h3>
            <VerificationLabel status={script.verification_status} />
          </div>
          <p className="max-w-[70ch] wrap-anywhere whitespace-pre-line">{script.content}</p>
          <Detail>{script.source ? `Sumber: ${script.source}` : "Tanpa sumber"}</Detail>
        </section>
      ))}
    </div>
  );
}
