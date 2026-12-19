# Database

Satu PostgreSQL 17 dengan pgvector, dijalankan dari [`infra/docker-compose.yml`](../infra/docker-compose.yml), berisi dua schema terpisah (PRD 5.3).

| Schema | Pemilik | Migrasi |
|---|---|---|
| `app` | Backend Engineer | `apps/api/database/migrations` (Laravel) |
| `knowledge` | AI Engineer | `apps/ai-service/db/migrations` (SQL) |

Jangan mengubah schema milik orang lain tanpa koordinasi.

## Menyiapkan
Dari folder utama repo:
```bash
docker compose -f infra/docker-compose.yml run --rm knowledge-migrate   # menyalakan postgres dan memasang schema knowledge
cd apps/api
php artisan migrate                                                     # memasang tabel schema app
php artisan db:seed                                                     # opsional: akun dan riwayat demo
```
Semua perintah aman diulang. Setelah ada file migrasi baru di `apps/ai-service/db/migrations`, jalankan lagi perintah pertama. File yang sudah terpasang dicatat di `public.knowledge_migrations` dan dilewati, jadi perubahan skema harus berupa file baru, bukan suntingan file lama.

## Alamat koneksi lokal
| Service | Pengaturan di `.env` |
|---|---|
| `apps/api` | sudah sesuai dengan `.env.example` |
| `apps/ai-service` | `KNOWLEDGE_DATABASE_URL=postgresql://pasambahan:pasambahan@127.0.0.1:5432/pasambahan` |

Bila port 5432 sudah terpakai, set `POSTGRES_PORT` sebelum menjalankan Docker, lalu sesuaikan kedua `.env`.

## Menghapus data
- `php artisan migrate:fresh` menghapus semua isi schema `app`. Schema `knowledge` tidak tersentuh.
- `docker compose -f infra/docker-compose.yml down -v` menghapus **kedua schema**, termasuk hasil ingest dan embedding.
