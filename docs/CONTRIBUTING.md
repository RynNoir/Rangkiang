# Contributing — Pasambahan AI

## Ownership
| Directory | Owner |
|---|---|
| `apps/web` | Person 1 — Frontend |
| `apps/api` | Person 2 — Backend |
| `apps/ai-service` | Person 3 — AI/LLM |
| `packages/api-contracts`, `docs/` | Shared — change only with team agreement |

## Setup sekali per clone
```bash
git clone <YOUR_REPOSITORY_URL>
cd pasambahan-ai
git config core.hooksPath .githooks   # aktifkan hook anti co-author Claude
```

Repo owner membuat `develop` satu kali:
```bash
git checkout -b develop
git push -u origin develop
```

## Alur per task
```bash
git checkout develop
git pull origin develop
git checkout -b feat/fe-foundation      # atau feat/be-foundation, feat/ai-foundation

# kerjakan di direktori milik sendiri (boleh dibantu Claude Code)

git add <file>
git commit -m "feat(fe): setup next.js layout and navigation"
git push -u origin feat/fe-foundation
```
Lalu buat Pull Request ke `develop` dan minta satu teammate me-review.

## Aturan
1. Never work directly on `main`.
2. Satu task = satu branch; PR kecil.
3. PR menuju `develop`, minimal satu reviewer.
4. Never force-push shared branches.
5. Never commit `.env` atau API key.
6. Jangan merge kode yang mematahkan kontrak API.

## Claude Code: commit & push hanya oleh manusia
Agar riwayat GitHub hanya menampilkan akun anggota tim (tanpa logo/avatar Claude sebagai co-author):

- `.claude/settings.json` mematikan atribusi (`attribution.commit = ""`, `includeCoAuthoredBy = false`) dan **memblokir** `git commit`, `git push`, `git merge`, `git rebase`, `gh pr create/merge` untuk Claude.
- `git add` dan pindah branch selalu meminta persetujuan.
- `.githooks/commit-msg` menghapus baris `Co-Authored-By: Claude …` dan "Generated with Claude Code" jika ada yang lolos.
- Claude hanya menyarankan pesan commit; engineer yang commit dan push.

Pengecekan cepat sebelum push:
```bash
git log -5 --format='%an <%ae>%n%b' | grep -iE 'claude|anthropic' && echo "ADA ATRIBUSI AI" || echo "bersih"
```

Catatan: jika suatu saat Claude Code memakai GitHub App/integrasi yang login sebagai bot, jangan beri akses write ke repo ini.

## Commit convention
```
feat(fe): implement assistant chat interface
feat(be): add event generation endpoint
feat(ai): implement cultural graph retrieval
fix(be): handle AI service timeout
docs: update API contract
refactor(ai): separate retrieval and generation
```
