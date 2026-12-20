# Contributing — Rangkiang

Satu aplikasi full stack di `apps/web`, dikerjakan satu pengembang dengan bantuan Claude Code (PRD v3.0 §0).

## Alur per task
```bash
git checkout develop
git pull origin develop
git checkout -b feat/<nama-task>

# kerjakan task (boleh dibantu Claude Code)

git add <file>
git commit -m "feat(web): tambah usulan peran"
git push -u origin feat/<nama-task>
```
Lalu buat Pull Request ke `develop`.

## Aturan
1. Jangan bekerja langsung di `main`.
2. Satu task = satu branch; PR kecil.
3. Jangan force-push branch bersama.
4. Jangan commit `.env` atau API key.
5. Teks adat hanya dari sumber terdaftar; `npm run check:data` harus lolos (PRD §4).

## Claude Code dan atribusi
Commit dan PR hanya menampilkan akun pengembang. Claude tidak boleh menambahkan `Co-Authored-By: Claude`,
"Generated with Claude Code", atau atribusi AI lain. Pengecekan cepat sebelum push:
```bash
git log -5 --format='%an <%ae>%n%b' | grep -iE 'claude|anthropic' && echo "ADA ATRIBUSI AI" || echo "bersih"
```

## Commit convention
```
feat(web): add knowledge cards page
feat(data): import sambah makan from Tuntunan Alur
fix(web): keep role plan total equal to student count
docs: update source notes
```
