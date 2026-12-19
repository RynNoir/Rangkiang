export const LEVEL_GROUP_LABEL = { "sd-fase-c": "SD Fase C", smp: "SMP VII–IX" } as const;

export const CLASS_LEVELS = [
  { id: "sd-fase-c", label: "SD Fase C", group: "sd-fase-c" },
  { id: "smp-7", label: "SMP VII", group: "smp" },
  { id: "smp-8", label: "SMP VIII", group: "smp" },
  { id: "smp-9", label: "SMP IX", group: "smp" },
] as const;

export type ClassLevel = (typeof CLASS_LEVELS)[number]["id"];

export function classLevelLabel(id: string): string {
  return CLASS_LEVELS.find((l) => l.id === id)?.label ?? id;
}

/** Warna kartu per jenis acara (DESIGN.md: kartu kategori). */
export const EVENT_TONE: Record<string, string> = { "makan-bajamba": "bg-warning-soft", "batagak-panghulu": "bg-lavender", babako: "bg-leaf-soft", "batagak-rumah": "bg-sky" };
