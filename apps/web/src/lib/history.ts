import type { GenerationType, History } from "./api";

export const HISTORY_FILTERS: { label: string; type?: GenerationType }[] = [
  { label: "Semua" },
  { label: "Acara", type: "event_plan" },
  { label: "Tanya", type: "assistant_query" },
  { label: "Petatah", type: "expression" },
];

export function historyTypeLabel({ type, input }: Pick<History, "type" | "input">): string {
  if (type === "event_plan") return "Rencana acara";
  if (type === "assistant_query") return "Tanya BAM";
  return input.type === "pasambahan" ? "Pasambahan" : "Petatah-petitih";
}

/** Isian asli pengguna sebagai judul. Bentuk `input` tidak dijamin kontrak, jadi ada cadangannya. */
export function historyTitle(entry: Pick<History, "type" | "input">): string {
  const key = { event_plan: "event_type", assistant_query: "question", expression: "context" }[entry.type];
  const value = entry.input[key];
  return typeof value === "string" && value.trim() ? value : historyTypeLabel(entry);
}

/** Rencana yang sudah disimpan dibuka sebagai acara, bukan sebagai riwayat. */
export function historyHref({ id, event_id }: Pick<History, "id" | "event_id">): string {
  return event_id === null ? `/history/${id}` : `/assistant/event-planner/${event_id}`;
}
