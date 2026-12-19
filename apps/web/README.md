# apps/web

Aplikasi Rangkiang (Next.js full stack). Panduan setup ada di [README utama](../../README.md); aturan kerja di [CLAUDE.md](CLAUDE.md); desain di [DESIGN.md](DESIGN.md).

## Alur
- **Guru:** `/` pilih acara → `/acara/[slug]` pengetahuan → `/acara/[slug]/buat` → `/kelas/[id]` (jumlah siswa, usulan peran, tempel nama, lalu kode kelas, kesiapan, dan laporan) → `/kelas/[id]/siswa/[studentId]` laporan dan nilai guru.
- **Siswa:** `/masuk` kode kelas → `/k/[code]` pilih nama → `/k/[code]/[studentId]` peran dan latihan.

## Penilaian (MVP)
Latihan hanya menilai **kesesuaian kalimat**: kalimat siswa dibandingkan dengan kalimat naskah setelah dinormalisasi (huruf kecil, tanpa tanda baca, varian ejaan disamakan).
- **Status giliran:** "tepat" untuk skor ≥ 85, "hampir" untuk ≥ 60, selain itu "ulangi".
- **Skor peran:** rata-rata skor terbaik per giliran. Giliran inti berbobot ×2.
- **Tingkat:** "Siap" bila skor ≥ 80 dan semua giliran dicoba.

Kuis arti dan tahap latihan lain (PRD §7) ditunda.

## Tanpa Gemini
Bila `GEMINI_API_KEY` kosong, kartu makna memakai catatan bersumber dan evaluasi siswa memakai template kode. Aplikasi tetap berjalan penuh.
