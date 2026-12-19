# Pasambahan API (Laravel)

Backend utama dan penghubung frontend dengan AI service. Aturan produk: [`docs/PRD.md`](../../docs/PRD.md). Detail endpoint: [`docs/API-PROPOSAL.md`](docs/API-PROPOSAL.md).

## Kebutuhan
PHP 8.3+ dengan ekstensi `pdo_pgsql` dan `pgsql`, Composer, dan Docker.

## Menjalankan
```bash
docker compose -f ../../infra/docker-compose.yml up -d --wait
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan serve
```
API tersedia di `http://localhost:8000/api/v1`, health check di `/up`. Untuk memasang schema `knowledge` milik AI service di database yang sama, lihat [`docs/DATABASE.md`](../../docs/DATABASE.md).

## Data demo
```bash
php artisan db:seed
```
Membuat akun `guru.demo@example.com` (password `demo-pasambahan`) beserta riwayat: satu pertanyaan, rencana Makan Bajamba untuk 90 siswa dengan anggaran Rp2.000.000, rencana yang sama dengan anggaran Rp500.000 yang gagal validasi, satu contoh ungkapan, dan satu draf pasambahan. Semua isinya bertanda `[MOCK]`, bukan pengetahuan budaya nyata. Aman dijalankan berulang, dan ditolak di production.

## Mode AI service
- `AI_SERVICE_MOCK=true`: data contoh bertanda `[MOCK]`, tanpa memanggil FastAPI.
- `AI_SERVICE_MOCK=false`: memanggil `AI_SERVICE_URL` dengan `X-Service-Token: <AI_SERVICE_TOKEN>`.

API key Gemini hanya ada di AI service, tidak di sini.

### Memakai AI service asli
1. Siapkan schema `knowledge` sesuai [`docs/DATABASE.md`](../../docs/DATABASE.md), lalu isi datanya sesuai [`apps/ai-service/README.md`](../ai-service/README.md).
2. Salin `apps/ai-service/.env.example` ke `.env`, lalu isi `GEMINI_API_KEY` dan `AI_SERVICE_TOKEN`.
3. Di `apps/api/.env`, set `AI_SERVICE_MOCK=false` dan `AI_SERVICE_TOKEN` yang sama.
4. Dari folder utama repo, nyalakan AI service lewat Docker, tanpa memasang Python:
```bash
docker compose -f infra/docker-compose.yml --profile ai up -d --build --wait
```
Jalankan lagi perintah itu setelah kode atau `.env` AI service berubah. Log: `docker compose -f infra/docker-compose.yml --profile ai logs ai-service`. Untuk mematikannya saja, ganti `logs` dengan `stop`.

## Test
```bash
php artisan test          # SQLite in-memory
vendor/bin/pint --test    # gaya kode
```
Untuk menguji di PostgreSQL, set environment variable `DB_CONNECTION=pgsql`, `DB_DATABASE=pasambahan_test`, `DB_USERNAME`, dan `DB_PASSWORD` sebelum menjalankan test. Jangan arahkan ke database `pasambahan`, karena test mengosongkan tabelnya.
