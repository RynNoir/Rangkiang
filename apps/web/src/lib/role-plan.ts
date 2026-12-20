import type { Role } from "./events";

export interface PlanEntry {
  role_id: string;
  count: number;
  reason: string;
}

export interface RolePlan {
  entries: PlanEntry[];
  /** Peran wajib yang tidak kebagian siswa: harus dirangkap (PRD §2.4). */
  shortfall: string[];
}

export interface Assignment {
  name: string;
  role_id: string;
  is_backup: boolean;
}

const PESERTA = "peserta";

/** Peran penampung sisa siswa (dan siswa yang bergabung setelah peran dibagi). */
export function restRoleId(roles: Role[]): string {
  return (roles.find((r) => r.id === PESERTA) ?? roles.find((r) => !r.required) ?? roles[roles.length - 1]).id;
}

/** Urutan prioritas PRD §2.5: berbicara (wajib), peran wajib lain, lalu sisanya. Peserta selalu terakhir. */
function priority(r: Role): number {
  if (r.id === PESERTA) return 3;
  if (r.speaks && r.required) return 0;
  if (r.required) return 1;
  return 2;
}

function byPriority(roles: Role[]): Role[] {
  return roles.map((r, i) => ({ r, i })).sort((a, b) => priority(a.r) - priority(b.r) || a.i - b.i).map((x) => x.r);
}

/**
 * Usulan jumlah siswa per peran, dihitung kode (PRD §2.5, §9). Total selalu sama dengan studentCount
 * bila acara punya peran "peserta"; tanpa itu sisa siswa jatuh ke peran opsional pertama.
 */
export function planRoles(roles: Role[], studentCount: number): RolePlan {
  if (!Number.isInteger(studentCount) || studentCount < 1) throw new RangeError("studentCount harus bilangan bulat ≥ 1");
  const count = new Map(roles.map((r) => [r.id, 0]));
  let left = studentCount;
  const take = (id: string, n: number) => {
    const got = Math.min(n, left);
    count.set(id, count.get(id)! + got);
    left -= got;
    return got;
  };

  const shortfall: string[] = [];
  for (const r of byPriority(roles).filter((r) => r.required)) {
    if (take(r.id, Math.max(r.min, 1)) < Math.max(r.min, 1)) shortfall.push(r.id);
  }
  for (const r of roles.filter((r) => r.speaks && r.backup)) take(r.id, 1);
  take(restRoleId(roles), left);

  const entries = byPriority(roles).map((r) => {
    const n = count.get(r.id)!;
    return { role_id: r.id, count: n, reason: reasonFor(r, n) };
  });
  return { entries, shortfall };
}

function reasonFor(r: Role, n: number): string {
  if (n === 0) return r.required ? "Belum kebagian siswa; perlu dirangkap peran lain." : "Opsional; tambah bila perlu.";
  if (r.speaks && n > 1) return `${n} siswa agar ada ${n - 1} cadangan bila pembicara utama berhalangan.`;
  if (r.speaks) return "Peran berbicara; belum ada cadangan.";
  if (r.id === PESERTA) return "Sisa siswa ikut sebagai peserta.";
  if (r.required) return "Peran wajib dalam pelaksanaan.";
  return "Peran pendukung.";
}

/** Pelanggaran rencana dari guru; kosong berarti sah. */
export function checkPlan(roles: Role[], entries: { role_id: string; count: number }[], studentCount: number): string[] {
  const errors: string[] = [];
  const known = new Set(roles.map((r) => r.id));
  for (const e of entries) {
    if (!known.has(e.role_id)) errors.push(`Peran "${e.role_id}" tidak ada di acara ini.`);
    if (!Number.isInteger(e.count) || e.count < 0) errors.push(`Jumlah untuk "${e.role_id}" tidak sah.`);
  }
  const total = entries.reduce((n, e) => n + e.count, 0);
  if (total !== studentCount) errors.push(`Total ${total} tidak sama dengan jumlah siswa ${studentCount}.`);
  return errors;
}

/**
 * Bagi nama ke peran sesuai rencana, urut prioritas. Pada peran berbicara, siswa pertama
 * menjadi pembicara utama (min) dan sisanya cadangan.
 */
export function assignStudents(names: string[], roles: Role[], entries: PlanEntry[]): Assignment[] {
  const counts = new Map(entries.map((e) => [e.role_id, e.count]));
  const out: Assignment[] = [];
  let i = 0;
  for (const r of byPriority(roles)) {
    const n = counts.get(r.id) ?? 0;
    for (let k = 0; k < n && i < names.length; k++, i++) {
      out.push({ name: names[i], role_id: r.id, is_backup: r.speaks && k >= Math.max(r.min, 1) });
    }
  }
  return out;
}
