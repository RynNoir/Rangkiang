# Rangkiang

Latihan kato sambah dan kesiapan acara adat untuk siswa. Hackathon MVP (PRD v3.0).

- Product requirements: [`docs/PRD.md`](docs/PRD.md) (versi lama di [`docs/archive/`](docs/archive/))
- Aturan kerja & Git: [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md)
- Database: [`docs/DATABASE.md`](docs/DATABASE.md)
- Sumber teks adat: [`docs/sources/pasambahan-agam.md`](docs/sources/pasambahan-agam.md)
- Instruksi Claude Code: [`CLAUDE.md`](CLAUDE.md)

## Struktur
| Folder | Isi |
|---|---|
| `apps/web` | Aplikasi Next.js full stack: UI, Route Handlers API, Drizzle, Gemini |
| `apps/web/data` | Data acara, naskah kato sambah, dan registri sumber (JSON) |
| `infra` | PostgreSQL lokal (Docker) |
| `docs` | PRD, catatan sumber, panduan |

## Mulai
```bash
docker compose -f infra/docker-compose.yml up -d --wait
cd apps/web
cp .env.example .env.local      # isi GEMINI_API_KEY
npm install
npm run db:migrate && npm run db:seed
npm run dev                     # http://localhost:3000
```
