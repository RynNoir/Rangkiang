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

/**
 * Arti jabatan/peran untuk siswa (PRD §4: ditulis tim, ditampilkan sebagai "arti bebas").
 * Hanya peran yang artinya jelas; peran lain cukup memakai `task` dari data acara.
 */
export const ROLE_ABOUT: Record<string, string> = {
  "juru-sambah-pangka": "Juru sambah adalah juru bicara yang menyampaikan pasambahan (pidato adat yang berbalas). Si pangka atau sipangkalan adalah pihak tuan rumah yang mengadakan acara.",
  "juru-sambah-alek": "Juru sambah adalah juru bicara yang menyampaikan pasambahan (pidato adat yang berbalas). Si alek adalah pihak tamu yang diundang.",
  "juru-sambah-bako": "Bako adalah keluarga pihak ayah si anak. Juru sambah bako berbicara atas nama keluarga ayah yang datang mengantar.",
  "juru-sambah-anak": "Pihak anak adalah keluarga di rumah si anak yang menyambut kedatangan bako. Juru sambahnya menjawab dan menerima.",
  anak: "Anak yang menjadi pusat acara babako. Ia diantar oleh keluarga pihak ayahnya (bako).",
  "rombongan-bako": "Anggota keluarga pihak ayah yang ikut mengantar anak. Nama mereka disebut oleh juru sambah.",
  bako: "Bako adalah keluarga pihak ayah.",
  "niniak-mamak": "Niniak mamak adalah para tetua dan pemimpin adat dalam kaum. Mereka dihormati dan diajak bermufakat.",
  "calon-panghulu": "Panghulu adalah pemimpin kaum yang bergelar datuak. Di sekolah peran ini hanya simulasi dan tidak memakai gelar sungguhan.",
  "bundo-kanduang": "Bundo kanduang adalah perempuan yang dituakan dalam kaum, lambang ibu yang bijaksana di Minangkabau.",
};
