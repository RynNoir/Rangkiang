# Rangkiang

Latihan kato sambah dan kesiapan acara adat Minangkabau untuk guru dan siswa. Hackathon MVP (PRD v3.0).

Rangkiang membantu sekolah menyiapkan acara adat. Guru memilih acara, membagi peran, dan memantau latihan. Siswa berlatih giliran bicaranya dari naskah yang bersumber, lewat rekaman suara atau ketikan. Skor latihan dihitung kode; nilai akhir tetap ditetapkan guru.

**Panduan pengguna (PDF, 5 halaman):** [`Panduan-Pengguna-Rangkiang.pdf`](Panduan-Pengguna-Rangkiang.pdf)

## Fitur

**Guru**
- Cari acara dengan kalimat biasa. AI hanya memilih dari katalog acara sekolah.
- Pengetahuan acara: makna, pelaksanaan, peran, perlengkapan, dan kato sambah kunci.
- Buat acara: tulis keunikannya, lalu pilih satu dari 2 usulan nama yang terinspirasi nama acara nyata. Nama bisa diubah kapan saja.
- Bagikan kode kelas 6 huruf/angka atau tautan gabung.
- Pembagian peran dihitung kode dari jumlah siswa yang sudah bergabung, termasuk cadangan.
- Pantau kesiapan per siswa dan per acara, minta evaluasi AI, ekspor CSV.
- Dengarkan rekaman dan tetapkan nilai akhir.

**Siswa**
- Gabung kelas dengan kode dari guru.
- Lihat peran dan artinya.
- Latihan per giliran: rekam suara (maks. 90 detik) atau ketik. Setiap giliran tampil dengan arti bebas bahasa Indonesia dan sumber naskahnya.

**Acara:** Makan Bajamba, Babako, Batagak Rumah, dan Batagak Panghulu (selalu simulasi). Empat acara, 107 giliran bersumber.

## Aturan budaya dan AI
- Teks kato sambah dan petatah-petitih disalin verbatim dari sumber di [`apps/web/data/sources.json`](apps/web/data/sources.json). `npm run check:data` mencocokkan setiap giliran dengan salinan halaman sumbernya.
- AI tidak menulis, melengkapi, atau "memperbaiki" teks Minangkabau.
- Arti yang ditulis tim atau AI diberi `meaning_origin` dan tampil sebagai "arti bebas".
- Angka (skor, kesiapan, pembagian peran) dihitung kode. AI hanya menulis narasi; keluarannya divalidasi Zod dan diganti templat bila gagal.
- Gemini hanya dipanggil di server. Kunci API tidak pernah sampai ke browser.

## Teknologi
Next.js App Router (TypeScript strict), Tailwind CSS, shadcn/ui, Motion, PostgreSQL + Drizzle ORM, Zod, Google Gemini (`@google/genai`), Vitest.

## Struktur
| Path | Isi |
|---|---|
| `apps/web` | Aplikasi Next.js full stack: UI, Route Handlers API, Drizzle, Gemini |
| `apps/web/data` | Data acara, naskah kato sambah, dan registri sumber (JSON) |
| `infra` | PostgreSQL lokal (Docker) |
| `docs` | PRD, catatan sumber, panduan kerja |
| `Panduan-Pengguna-Rangkiang.pdf` | Panduan singkat untuk guru dan siswa |

## Mulai
Butuh Node.js 20.9 atau lebih baru (dikembangkan dengan Node 22) dan Docker.

```bash
docker compose -f infra/docker-compose.yml up -d --wait
cd apps/web
cp .env.example .env.local      # isi DATABASE_URL dan GEMINI_API_KEY
npm install
npm run db:migrate
npm run dev                     # http://localhost:3000
```

Variabel lingkungan (`apps/web/.env.local`):
- `DATABASE_URL`: koneksi PostgreSQL.
- `GEMINI_API_KEY`: opsional. Tanpa kunci, aplikasi tetap jalan: fitur AI memakai templat bawaan dan rekaman menunggu didengarkan guru.
- `GEMINI_MODEL`: opsional, bawaan `gemini-3.5-flash-lite`.
- `DEMO_LOGIN`: isi `off` untuk menyembunyikan tombol akun demo.

Untuk mencoba cepat, tekan **Siswa demo** atau **Guru demo** di bawah form masuk. Akun dan kelas demo dibuat otomatis saat pertama dipakai.

## Perintah (di `apps/web`)
| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm test` | Tes Vitest (skor, kesiapan, pembagian peran, validator AI, data) |
| `npm run typecheck` · `npm run lint` | Cek tipe dan lint |
| `npm run check:data` | Cek sumber dan teks verbatim semua naskah |
| `npm run build` · `npm start` | Build dan jalankan versi produksi |
| `npm run db:generate` · `npm run db:migrate` | Buat dan pasang migrasi database |

## Dokumen
- Product requirements: [`docs/PRD.md`](docs/PRD.md) (versi lama di [`docs/archive/`](docs/archive/))
- Aturan kerja & Git: [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md)
- Database: [`docs/DATABASE.md`](docs/DATABASE.md)
- Sumber teks adat: [`docs/sources/pasambahan-agam.md`](docs/sources/pasambahan-agam.md)
- Alur teknis aplikasi: [`apps/web/README.md`](apps/web/README.md) · desain: [`apps/web/DESIGN.md`](apps/web/DESIGN.md)
- Instruksi Claude Code: [`CLAUDE.md`](CLAUDE.md)
