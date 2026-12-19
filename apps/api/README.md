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
API tersedia di `http://localhost:8000/api/v1`, health check di `/up`.

## Mode AI service
- `AI_SERVICE_MOCK=true`: data contoh bertanda `[MOCK]`, tanpa memanggil FastAPI.
- `AI_SERVICE_MOCK=false`: memanggil `AI_SERVICE_URL` dengan `Authorization: Bearer <AI_SERVICE_TOKEN>`.

API key Gemini hanya ada di AI service, tidak di sini.

## Test
```bash
php artisan test          # SQLite in-memory
vendor/bin/pint --test    # gaya kode
```
Untuk menguji di PostgreSQL, set environment variable `DB_CONNECTION=pgsql`, `DB_DATABASE=pasambahan_test`, `DB_USERNAME`, dan `DB_PASSWORD` sebelum menjalankan test. Jangan arahkan ke database `pasambahan`, karena test mengosongkan tabelnya.
