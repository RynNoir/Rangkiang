# Pasambahan AI: Frontend

Next.js (App Router), TypeScript strict, Tailwind, dan pola shadcn/ui. Gaya tampilan: [`DESIGN.md`](DESIGN.md). Kontrak API: [`openapi.yaml`](../../packages/api-contracts/openapi.yaml).

## Menjalankan
Butuh Node.js 24.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Buka `http://localhost:3000`. Port ini harus dipakai karena backend hanya mengizinkan alamat itu.

## Data contoh atau backend
- `NEXT_PUBLIC_API_MOCK=true`: memakai [`src/lib/api/mock.ts`](src/lib/api/mock.ts). Cara memicu kondisi gagal tertulis di awal berkas itu.
- `NEXT_PUBLIC_API_MOCK=false`: memanggil Laravel di `NEXT_PUBLIC_API_BASE_URL`.

### Menyambungkan ke Laravel
1. Nyalakan Laravel sesuai [`apps/api/README.md`](../api/README.md), termasuk `php artisan db:seed` untuk akun demo.
2. Di `.env.local`, set `NEXT_PUBLIC_API_MOCK=false`, lalu jalankan ulang `npm run dev`.
3. Buka `http://localhost:3000`, bukan `127.0.0.1`, karena alamat itu yang diizinkan CORS.

Bila muncul "could not find driver", aktifkan `extension=pdo_pgsql` dan `extension=pgsql` di `php.ini`. Permintaan ke AI dibatasi 10 kali per menit untuk tiap akun.

Halaman memanggil fungsi dari `@/lib/api`, tidak pernah `fetch` langsung. Setiap respons diperiksa dengan Zod.

## Pemeriksaan
```bash
npm run lint
npm run typecheck
npm test
npm run build
```
