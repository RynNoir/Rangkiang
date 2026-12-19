# Pasambahan AI

Cultural Intelligence Engine untuk pendidikan Budaya Alam Minangkabau (BAM). Hackathon MVP.

- Product requirements: [`docs/PRD.md`](docs/PRD.md)
- Aturan kerja & Git: [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md)
- Instruksi Claude Code: [`CLAUDE.md`](CLAUDE.md), skills di [`.claude/skills/`](.claude/skills/)

## Struktur
| Folder | Isi | Owner |
|---|---|---|
| `apps/web` | Next.js | Frontend |
| `apps/api` | Laravel | Backend |
| `apps/ai-service` | FastAPI + Gemini | AI/LLM |
| `packages/api-contracts` | OpenAPI & schemas | Bersama |

## Mulai
```bash
git config core.hooksPath .githooks
cp .env.example .env
```
Branch pertama: `feat/fe-foundation`, `feat/be-foundation`, `feat/ai-foundation` (dari `develop`).
