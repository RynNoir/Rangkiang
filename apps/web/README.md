# apps/web

Aplikasi Rangkiang (Next.js full stack). Panduan setup ada di [README utama](../../README.md); aturan kerja di [CLAUDE.md](CLAUDE.md); desain di [DESIGN.md](DESIGN.md).

## Alur
- **Akun:** `/daftar` (guru atau siswa, username + sandi) dan `/masuk`. Sesi disimpan di tabel `sessions`; `src/proxy.ts` mengarahkan guru ke `/` dan siswa ke `/siswa`. Masuk dan keluar memakai navigasi penuh agar state form dan cache halaman sesi lama terbuang. Tombol **Siswa demo** / **Guru demo** (`POST /api/auth/demo`, `src/lib/demo.ts`) membuat `siswa.demo` dan `guru.demo` sekali (sandi acak, satu kelas Makan Bajamba, siswa sudah berperan) lalu langsung masuk; matikan dengan `DEMO_LOGIN=off`.
- **Guru:** `/` tulis acara yang ingin dibuat (AI hanya memilih dari data acara sekolah; acara di luar data mendapat saran acara serupa) → `/acara/[slug]` pengetahuan → `/acara/[slug]/buat` (tulis keunikan acara; AI mengusulkan 2 nama kegiatan dalam bahasa Indonesia, terinspirasi nama acara nyata dari internet di `data/name-ideas.json` dan wajib memuat nama acara; guru memakai salah satu, menolak keduanya, atau menulis sendiri; templat bila AI gagal; nama dan keunikan bisa diubah lagi lewat tombol pensil di `/kelas/[id]`) → `/kelas/[id]`: bagikan kode, tunggu siswa bergabung, susun peran dari siswa yang sudah masuk, lalu "Bagikan peran". Pantau di `/kesiapan`, dengar rekaman di `/rekaman`, beri nilai akhir di `/kelas/[id]/siswa/[studentId]`.
- **Siswa:** `/siswa` masukkan kode kelas → tunggu peran → `/siswa/kelas/[studentId]` latihan per giliran (rekam suara atau ketik). Rekaman dikirim ke guru.
- **Naskah:** setiap giliran tampil dengan arti bahasa Indonesia (`meaning_id`, berlabel "arti bebas (AI)" karena ketiga buku sumber tidak memuat terjemahan) dan sumber naskahnya (judul, tahun, halaman, tautan Wikisource). `check:data` menolak giliran tanpa arti atau asal arti.

## Acara
Empat acara, semua teksnya dari sumber terdaftar (`data/sources.json`) dan dicek verbatim oleh `npm run check:data`:
- Batagak Panghulu (simulasi) dan Makan Bajamba.
- Babako dan Batagak Rumah, dari *Pedoman Parsambahan dan Pidato Adat Minangkabau* (1961).

Setiap giliran dipotong pendek (paling banyak sekitar 20 kata) tanpa mengubah teks sumber.

## Rekaman
Audio disimpan di Postgres (`recordings.audio`, paling besar 2 MB, paling lama 90 detik). Bila `GEMINI_API_KEY` diisi, Gemini mentranskripsi audio dan kode menghitung skor kesesuaian kalimat. Tanpa kunci, status rekaman "menunggu" dan guru mendengarkan sendiri. Nilai akhir selalu dari guru.

Batas permintaan (memori satu proses): login 10 per 15 menit per IP+nama, unggah rekaman 30 per 10 menit per siswa, cari acara 30 per 10 menit per guru, usulan nama 20 per 10 menit per guru, masuk demo 30 per 10 menit per IP.

## Penilaian (MVP)
Latihan hanya menilai **kesesuaian kalimat**: kalimat siswa dibandingkan dengan kalimat naskah setelah dinormalisasi (huruf kecil, tanpa tanda baca, varian ejaan disamakan).
- **Status giliran:** "tepat" untuk skor ≥ 85, "hampir" untuk ≥ 60, selain itu "ulangi".
- **Skor peran:** rata-rata skor terbaik per giliran. Giliran inti berbobot ×2.
- **Tingkat:** "Siap" bila skor ≥ 80 dan semua giliran dicoba.

Kuis arti dan tahap latihan lain (PRD §7) ditunda.

## Tanpa Gemini
Bila `GEMINI_API_KEY` kosong, kartu makna memakai catatan bersumber dan evaluasi siswa memakai template kode. Aplikasi tetap berjalan penuh.
