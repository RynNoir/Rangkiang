# Database

Satu PostgreSQL 17 dari [`infra/docker-compose.yml`](../infra/docker-compose.yml). Skema tabel (PRD §6.3) ditulis di
`apps/web/src/db/schema.ts` dan dipasang dengan Drizzle.

## Menyiapkan
```bash
docker compose -f infra/docker-compose.yml up -d --wait
cd apps/web
npm run db:migrate     # memasang migrasi dari apps/web/drizzle
```
Data demo tidak perlu di-seed: tombol **Siswa demo** / **Guru demo** di halaman masuk membuat akun `siswa.demo` dan `guru.demo` beserta satu kelas Makan Bajamba saat pertama dipakai.
Perubahan skema: ubah `schema.ts`, lalu `npm run db:generate` untuk membuat file migrasi baru. Jangan menyunting migrasi lama.

## Alamat koneksi lokal
`DATABASE_URL=postgresql://rangkiang:rangkiang@127.0.0.1:5432/rangkiang` (lihat `apps/web/.env.example`).
Bila port 5432 terpakai, set `POSTGRES_PORT` sebelum menjalankan Docker dan sesuaikan `DATABASE_URL`.

## Menghapus data
`docker compose -f infra/docker-compose.yml down -v` menghapus seluruh isi database lokal.
