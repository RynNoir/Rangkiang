# PRD — RANGKIANG v3.0 (Rombak)
**Latihan Kato Sambah dan Kesiapan Acara Adat untuk Siswa**

> *Rangkiang* adalah lumbung padi di halaman Rumah Gadang. Produk ini menyimpan pengetahuan acara adat dan kato sambah dari sumber asli, lalu membukanya untuk dilatih siswa.

| Item | Nilai |
|---|---|
| Versi | **3.0, rombak dari v2.1** |
| Jenis | Hackathon MVP, **12 jam** |
| Pengembang | **1 orang full stack**, dibantu Claude Code |
| Platform | Web app **mobile-first** (PWA) |
| Pengguna | Guru Keminangkabauan/BAM dan siswanya |
| Acara MVP (fix) | **Batagak Panghulu (simulasi)** dan **Makan Bajamba** |
| Bahasa | UI: Indonesia. Latihan: Minangkabau ragam adat |
| AI | Gemini API (server-side) |

Dokumen ini adalah **instruksi rombak untuk Claude Code**. Bagian §14 berisi urutan pengerjaan. Dokumen lama (v1–v2.1) ada di `docs/archive/`.

---

## 0. Perubahan dari v2.1 (ringkas)
1. **Satu aplikasi full stack** (Next.js) menggantikan Next.js + Laravel + FastAPI. Folder `apps/api` dan `apps/ai-service` dihapus. Data acara dipindah ke `apps/web/data/`.
2. **Alur baru dan minim form:** pilih acara → pengetahuan acara → buat acara (1 layar) → AI bertanya jumlah siswa → AI mengusulkan peran → guru menempel nama siswa → latihan → penilaian AI → guru menetapkan nilai.
3. **Dua acara fix:** Batagak Panghulu (simulasi) dan Makan Bajamba.
4. **Aturan sumber asli:** pelaksanaan dan teks kato sambah/petatah-petitih hanya dari sumber terdaftar (§4).
5. **Animasi** sebagai bagian inti pengalaman (§10).
6. Penilaian MVP **boleh belum akurat** dan diberi label "perkiraan" (§8).

---

## 1. Tujuan

**Tujuan utama:** siswa berlatih berbicara bahasa Minang ragam adat melalui **kato sambah** dan **petatah-petitih** dalam peran nyata sebuah acara adat.

**Hasil untuk guru:** gambaran **kesiapan** tiap siswa dan seluruh kelas untuk mengadakan acara, ditambah **evaluasi** yang bisa dipakai sebagai dasar penilaian guru.

**Prinsip:**
- **Teks adat tidak dikarang AI.** Semua teks kato sambah dan petatah-petitih berasal dari sumber terdaftar.
- **Angka dihitung kode, narasi ditulis AI.**
- **Guru yang memutuskan.** Hasil AI adalah usulan yang dapat diubah guru.

---

## 2. Alur Pengguna

```
1. Pilih acara ──► 2. Pengetahuan acara ──► 3. "Mulai buat acara" (1 layar)
                                                   │
4. AI: "Berapa siswa yang dilibatkan?" ◄───────────┘
        │
5. AI mengusulkan jumlah per peran (guru bisa +/-)
        │
6. Guru menempel daftar nama → peran dibagi otomatis (bisa ditukar)
        │
7. Siswa latihan (5 tahap) ──► 8. Penilaian & evaluasi AI ──► 9. Guru menetapkan nilai
```

### 2.1 Langkah 1: Pilih acara (Beranda)
- Satu pertanyaan: **"Acara apa yang akan diadakan?"**
- Dua kartu besar: **Batagak Panghulu** dan **Makan Bajamba**. Setiap kartu menampilkan jenjang yang cocok dan nagari sumber.
- Tidak ada form.

### 2.2 Langkah 2: Pengetahuan acara (implementasi pertama)
AI menyusun **ringkasan pengetahuan** dari data acara yang dikurasi (§4–5). Ditampilkan sebagai kartu bertahap (stagger reveal):

| Kartu | Isi | Asal data |
|---|---|---|
| Makna acara | 2–3 kalimat untuk guru dan siswa | AI, dari `meaning_notes` data acara |
| Pelaksanaan | Tahap demi tahap, siapa berbicara di tiap tahap | Data acara (bersumber) |
| Peran | Daftar peran, tugas, berbicara atau tidak | Data acara (bersumber) |
| Perlengkapan | Benda simbolik yang disebut sumber | Data acara (bersumber) |
| Kato sambah & petatah-petitih kunci | Daftar unit latihan dan ungkapan inti beserta arti | Data naskah (bersumber) |
| Sumber | Judul, penulis, nagari, status validasi | Registri sumber |

Setiap item yang belum bersumber ditandai **"perlu dikonfirmasi"**. Tombol bawah: **"Mulai buat acara"**.

### 2.3 Langkah 3: Buat acara (satu layar, maksimal 3 isian)
- **Jenjang/kelas:** pilihan chip (SD Fase C / SMP VII–IX).
- **Nama kegiatan:** sudah terisi otomatis (mis. "Simulasi Batagak Panghulu Kelas VIII"), bisa diubah.
- **Tanggal tampil:** opsional.

### 2.4 Langkah 4: AI bertanya jumlah siswa
- Tampilan bergaya percakapan singkat (bukan chatbot penuh): gelembung AI bertanya **"Berapa siswa yang akan dilibatkan?"**, dengan stepper angka besar dan tombol "Lanjut".
- Bila jumlah siswa kurang dari jumlah minimum peran wajib, AI memberi tahu dan menyarankan peran yang bisa dirangkap.

### 2.5 Langkah 5: AI mengusulkan peran
- AI (dengan aturan kode) membagi jumlah siswa ke peran: peran berbicara dulu (plus cadangan), lalu peran wajib lain, lalu peserta.
- Tampil sebagai **kartu peran** dengan angka dan tombol +/-. Total selalu sama dengan jumlah siswa (dijaga kode).
- AI menulis satu kalimat alasan per peran, misalnya "2 juru sambah agar ada cadangan".

### 2.6 Langkah 6: Nama siswa dan pembagian peran
- Satu kotak teks: **tempel daftar nama, satu nama per baris**. Bisa juga tambah satu per satu.
- Kode membagi siswa ke peran sesuai usulan. Guru dapat **menukar** peran dengan mengetuk dua siswa atau dengan drag.
- Hasil: **kode kelas** dan tautan untuk siswa, serta QR code.

### 2.7 Langkah 7: Latihan siswa
- Siswa membuka tautan, memilih namanya, lalu melihat **kartu perannya** dan unit kato sambah yang harus dikuasai.
- Peran yang tidak berbicara mendapat **kartu tugas** (urutan, posisi, apa yang dilakukan) dan kuis singkat pelaksanaan.
- Latihan 5 tahap (§7).

### 2.8 Langkah 8: Penilaian dan evaluasi AI
- Kode menghitung skor dan level kesiapan (§8).
- AI menulis **evaluasi per siswa** (kekuatan, yang perlu diperbaiki, petatah-petitih yang terlewat) dan **ringkasan kesiapan acara**.

### 2.9 Langkah 9: Guru menetapkan nilai
- Guru melihat usulan nilai dan evaluasi AI per siswa, lalu **mengubah atau menyetujui**.
- Nilai yang disetujui menjadi **nilai guru**, dapat diekspor (CSV / tampilan cetak).

---

## 3. Lingkup MVP

**Masuk:** alur §2 lengkap untuk 2 acara, latihan dengan input ketik, suara AI dari file audio, penilaian perkiraan, evaluasi AI, ekspor nilai.

**Opsional (bila waktu cukup):** input suara siswa (STT Gemini), tahap 2 "Tiru per kalimat", gladi berpasangan, QR code.

**Tidak masuk:** login penuh (pakai akun guru demo + kode kelas), fine-tune model suara, acara lain, daerah lain, rundown/anggaran.

---

## 4. Aturan Sumber Asli (wajib)

### 4.1 Registri sumber
Semua teks adat harus menunjuk ke satu entri di `apps/web/data/sources.json`. Kandidat yang sudah diidentifikasi:

| ID | Sumber | Dipakai untuk | Catatan |
|---|---|---|---|
| `hakimy-pegangan` | H. Idrus Hakimy Dt. Rajo Penghulu, *Pegangan Penghulu, Bundo Kanduang, dan Pidato Alua Pasambahan Adat di Minangkabau*, PT Remaja Rosdakarya, 2004. Diunggah Balai Bahasa Provinsi Sumatera Barat ke Wikisource/Commons | **Batagak Panghulu**: teks pidato batagak gala penghulu | Di Commons berlabel domain publik; buku terbitan 2004 sehingga status perlu dikonfirmasi sebelum dipakai publik. Cantumkan atribusi lengkap |
| `kurai-intan-rajo-bagindo` | Naskah Pasambahan Batagak Pangulu karya Intan Rajo Bagindo, Persukuan Koto Manggih, Kurai Limo Jorong, Bukittinggi (lampiran skripsi Dessy Rahmadani, UNP 2013, beserta terjemahan Indonesia) | **Batagak Panghulu**: versi Luhak Agam | Perlu izin; pakai potongan pendek dengan atribusi |
| `magek-2019` | Mita Gustina (2019), *Tradisi Makan Bajamba dalam Alek Perkawinan di Nagari Magek* (Agam) | **Makan Bajamba**: pelaksanaan, peran juaro, posisi pasambahan | Tidak memuat teks pasambahan |
| `kototangah-2021` | Rahmatika, Yulika & Rahmi (2021), *Pergeseran Nilai pada Tradisi Makan Bajamba di Nagari Koto Tangah* (Agam) | **Makan Bajamba**: urutan acara | Tidak memuat teks pasambahan |
| `pedoman-parsambahan` | *Pedoman Parsambahan dan Pidato Adat Minangkabau* (Wikisource) | **Makan Bajamba**: kandidat teks sambah makan | Cek isi, penulis, dan lisensi |
| `tuntunan-alur` | *Tuntunan Alur Persembahan dan Pidato Adat Minangkabau* (Wikisource) | **Makan Bajamba**: kandidat teks sambah makan | Cek isi, penulis, dan lisensi |
| `narasumber-agam` | Rekaman/dikte juru sambah atau niniak mamak Agam | Kedua acara; juga audio | Wajib formulir persetujuan |
| `padanggantiang-2012` | Weni Andresta (2012), naskah pasambahan makan dan minum, Padang Gantiang, **Tanah Datar** | **Cadangan** teks Makan Bajamba | Label wilayah harus "Tanah Datar" |

Daftar lengkap dan URL: `docs/sources/pasambahan-agam.md`.

### 4.2 Aturan impor teks
- Teks dimasukkan **apa adanya** dari sumber (ejaan asli dipertahankan). Ejaan baku boleh disimpan di field terpisah `text_normalized`.
- Setiap giliran menyimpan `source_id`, `page` (jika ada), dan `region`.
- **Arti Indonesia** diambil dari terjemahan sumber bila ada (mis. lampiran terjemahan Kurai). Bila arti ditulis tim/AI, field `meaning_origin` diisi `"tim"` atau `"ai"` dan ditampilkan sebagai "arti bebas".
- AI **tidak boleh** menulis, melengkapi, atau "memperbaiki" teks Minang. Bila teks sumber terpotong, giliran ditandai `incomplete: true`.
- Gunakan command Claude Code `/impor-naskah` (§13) untuk mengubah teks sumber yang ditempel menjadi JSON giliran, tanpa mengubah kata.
- Aplikasi **menolak start** (build check) bila unit yang ditandai `demo: true` masih berisi `ISI_DARI_SUMBER` atau tidak punya `source_id`.

### 4.3 Lingkup teks untuk demo
- **Batagak Panghulu:** satu unit **"sambah manyampaikan maksud"** (6–8 giliran), dipotong dari `kurai-intan-rajo-bagindo` atau `hakimy-pegangan`.
- **Makan Bajamba:** satu unit **"sambah makan"** (6 giliran), dari `narasumber-agam`, `pedoman-parsambahan`/`tuntunan-alur`, atau cadangan `padanggantiang-2012`.
- Unit lain tampil sebagai "segera" dengan kerangka saja.

---

## 5. Pengetahuan Acara (data dikurasi)

### 5.1 Batagak Panghulu (simulasi sekolah, SMP)
- **Pelaksanaan (kerangka; dikonfirmasi dari sumber teks):** pembukaan kerapatan → memaklumkan maksud dan gala → penegasan dan mufakat → penutup.
- **Struktur giliran** (dari kajian naskah Kurai): si pangka mulai dengan pembukaan kata, lalu pernyataan sambah, penyampaian maksud, mengakhiri sambah, penegasan, dan penangguhan. Si alek mulai dengan pembukaan kata, lalu pernyataan sambah, penyampaian ulang maksud, penegasan, jawaban dan mengakhiri sambah, dan penyesuaian.
- **Peran:** calon panghulu, juru sambah si pangka, juru sambah si alek, niniak mamak/panghulu nagari, bako, bundo kanduang (perlu dikonfirmasi), pemain musik adat (opsional; aguang dikenal di Koto Gadang, IV Koto), peserta.
- **Catatan etika:** upacara sakral, sehingga disebut **simulasi** dan tidak memakai gala nyata seseorang.

### 5.2 Makan Bajamba (SD Fase C / SMP)
- **Pelaksanaan** (Magek & Koto Tangah, Agam): pasambahan kedatangan → juaro menghidangkan jamba → pasambahan mempersilakan makan; makan dimulai setelah ada kata sepakat dan niniak mamak tidak menyentuh hidangan sebelum pasambahan → makan sesuai tata cara → pasambahan sesudah makan → doa.
- **Peran:** juru sambah si pangka, juru sambah si alek, niniak mamak, juaro, urang mudo (menuang air/melayani), pembaca doa, peserta.
- **Unit kato sambah (nama kerja):** sambah manunggu, sambah makan, sambah sudah makan.

Data disimpan di `apps/web/data/events/batagak-panghulu.json` dan `makan-bajamba.json` (format §6.2).

---

## 6. Arsitektur dan Data

### 6.1 Stack (solo, 12 jam)
| Bagian | Pilihan |
|---|---|
| App | **Next.js (App Router) + TypeScript strict**, Route Handlers untuk API |
| UI | Tailwind CSS, shadcn/ui, **Motion (framer-motion)**, lucide-react, font Poppins |
| Validasi | Zod di semua input/output API dan output Gemini |
| DB | PostgreSQL (Supabase atau Docker lokal) + **Drizzle ORM** |
| AI | `@google/genai` di server saja; model dari env |
| Skor teks | `fastest-levenshtein` atau fungsi similarity sendiri |
| Audio | File statis `public/audio/<event>/<unit>/<turn>.mp3` |
| TTS (offline) | Script Python opsional `scripts/tts/` (Meta MMS-TTS `min`), hasil di-commit sebagai audio |
| PWA | `next-pwa`/manifest manual, cache audio |

### 6.2 Format data acara (`apps/web/data/events/*.json`)
Pertahankan format v2.1 (`slug`, `region`, `sources`, `stages`, `roles`, `items`, `units[].turns[]`, `expressions`, `validation`) dengan tambahan:
- `meaning_notes`: catatan makna acara (bersumber) untuk bahan kartu "Makna".
- Per giliran: `text_normalized`, `meaning_origin` (`"sumber" | "tim" | "ai"`), `incomplete`, `region`.
- Per unit: `demo: boolean`, `status: "ready" | "soon"`.

### 6.3 Tabel database
```
events_cache (slug, knowledge_json, generated_at)     -- hasil ringkasan pengetahuan AI
classes (id, event_slug, name, level, perform_date, code, created_at)
role_plans (class_id, role_id, count, reason)
students (id, class_id, name, role_id, is_backup)
practice_attempts (id, student_id, unit_id, stage, turn_id, input_text, score, status, missing_keywords, created_at)
quiz_attempts (id, student_id, unit_id, score, created_at)
readiness (student_id, role_score, quiz_score, level, computed_at)
evaluations (student_id, ai_summary_json, ai_suggested_grade, teacher_grade, teacher_note, approved_at)
```

### 6.4 API (Route Handlers, semua di server)
| Method & path | Fungsi |
|---|---|
| `GET /api/events` | Daftar 2 acara |
| `GET /api/events/[slug]/knowledge` | Ringkasan pengetahuan (cache; generate bila belum ada) |
| `POST /api/classes` | Buat acara/kelas (level, name, date) |
| `POST /api/classes/[id]/role-plan` | `{ studentCount }` → usulan jumlah per peran + alasan |
| `PUT /api/classes/[id]/role-plan` | Simpan perubahan +/- guru |
| `POST /api/classes/[id]/students` | `{ names: string[] }` → bagi peran otomatis |
| `PATCH /api/classes/[id]/students/swap` | Tukar peran dua siswa |
| `GET /api/join/[code]` | Data kelas untuk siswa |
| `GET /api/units/[id]` | Giliran + audio + arti |
| `POST /api/practice/turn` | Nilai satu giliran |
| `POST /api/practice/quiz` | Nilai kuis |
| `GET /api/classes/[id]/readiness` | Skor & level |
| `POST /api/classes/[id]/evaluate` | Evaluasi AI per siswa + ringkasan acara |
| `PATCH /api/evaluations/[studentId]` | Guru menetapkan nilai |
| `GET /api/classes/[id]/export` | CSV nilai |

Format error: `{ "success": false, "error": { "code", "message", "details" } }`.

---

## 7. Latihan (5 tahap)

| Tahap | Apa yang terjadi | Dinilai? |
|---|---|---|
| 1. Kenali | Dialog unit diputar (audio), teks dan arti tampil, petatah-petitih ditandai | Tidak |
| 2. Tiru per kalimat (opsional) | Audio satu kalimat, siswa mengulang | Ringan |
| 3. Main peran berteks | AI memerankan pihak lawan (teks naskah + audio), siswa mengetik/mengucapkan gilirannya dengan teks terlihat | Ya |
| 4. Isi rumpang | Teks tampil, kata kunci dan petatah-petitih dikosongkan | Ya |
| 5. Simulasi | Tanpa teks; 1 petunjuk kata awal per giliran (mengurangi skor) | Ya (dasar kesiapan) |

- Tahap berikutnya terbuka bila rata-rata skor tahap sebelumnya ≥ 70 (guru bisa membuka semua).
- Setelah tahap 5: **kuis arti** 3 soal (dari `meaning_id` dan `expressions`).
- Kalimat AI dalam peran **selalu** diambil dari data naskah, tidak pernah di-generate.
- Peran tanpa dialog: kartu tugas + kuis pelaksanaan 3 soal (urutan tahap, apa yang dilakukan peran itu).

---

## 8. Penilaian (perkiraan untuk MVP)

### 8.1 Skor giliran (kode)
```ts
score = round(0.6 * similarity(normalize(said), normalize(expected)) + 0.4 * keywordCoverage)
status = score >= 85 ? "tepat" : score >= 60 ? "hampir" : "ulangi"
```
`normalize`: huruf kecil, hapus tanda baca, rapikan spasi, peta varian ejaan (`data/lexicon/variants.json`).

### 8.2 Kesiapan
- Skor unit = rata-rata berbobot (giliran inti ×2).
- Skor peran = skor terbaik tiap unit × faktor tahap (Simulasi 1,0; Rumpang 0,9; Berteks 0,8).
- Level: **Belum siap** (< 60) · **Hampir siap** (60–79 atau belum Simulasi) · **Siap** (≥ 80 di Simulasi dan kuis ≥ 70) · **Siap tampil** (Siap + guru menandai sudah gladi).
- Acara **siap** bila setiap peran wajib yang berbicara punya ≥ 1 siswa Siap dan ≥ 1 cadangan minimal Hampir siap.

### 8.3 Label kejujuran
Semua skor bertanda **"Perkiraan, belum menjadi alat ukur resmi"**. Rubrik penilaian yang lebih kredibel (dari guru BAM/juru sambah) ditambahkan setelah hackathon.

---

## 9. Peran AI dan Prompt

| Tugas | Model | Input | Output (Zod) | Larangan |
|---|---|---|---|---|
| Ringkasan pengetahuan | Gemini Flash | data acara (tanpa teks naskah penuh) | `{ meaning, stage_summaries[], role_summaries[], key_expressions_intro }` | Menambah tahap/peran/benda/teks Minang |
| Usulan jumlah per peran | **Kode** + Gemini Flash-Lite untuk alasan | jumlah siswa, data peran | `{ role_id, count, reason }[]` | Total ≠ jumlah siswa (dicek kode) |
| Catatan pelatih per giliran | Gemini Flash-Lite | status, skor, kata terlewat, arti | ≤ 2 kalimat Indonesia | Menulis ulang teks Minang |
| Evaluasi siswa | Gemini Flash | skor, riwayat latihan, kata terlewat | `{ strengths[], improve[], missed_expressions[], suggested_grade, note }` | Mengubah angka; nama/ungkapan di luar input |
| Ringkasan kesiapan acara | Gemini Flash | hasil §8.2 | `{ headline, role_findings[], students_to_support[], three_day_plan[] }` | Sama seperti di atas |

Aturan umum:
- Output Gemini selalu divalidasi Zod. Bila gagal: ulang maksimal 2 kali, lalu fallback ke template berbasis kode.
- **Validator angka:** setiap angka dalam teks AI harus ada di input; nama siswa dan `role_id` harus ada di input.
- `suggested_grade` dihitung kode dari skor (mis. skala 0–100); AI hanya menjelaskannya.
- Prompt sistem dasar:
  ```
  Kamu membantu guru Keminangkabauan. Gunakan HANYA data JSON yang diberikan.
  Jangan menambah peran, tahap, perlengkapan, kato sambah, atau petatah-petitih.
  Jangan menulis kalimat bahasa Minang baru; kutip hanya yang ada di input.
  Jangan mengubah angka. Jika data berlabel confirmed=false, sebut "perlu dikonfirmasi".
  Jawab dalam JSON sesuai schema.
  ```

### 9.1 Suara
- **Suara AI:** prioritas rekaman penutur asli (`audio.native`), lalu MMS-TTS `min` hasil script offline (`audio.tts`), lalu tanpa suara. Label "Suara dibuat AI" untuk TTS.
- **Suara siswa (opsional):** rekam di browser → `POST /api/practice/turn` dengan audio → Gemini transkripsi apa adanya (tanpa diberi teks naskah) → dinilai kode. Label "uji coba".

---

## 10. Desain dan Animasi (mobile-first)

### 10.1 Prinsip layout
- Basis 360×640; aksi utama di sepertiga bawah; bottom navigation (Guru: Beranda · Acara · Kesiapan; Siswa: Peranku · Latihan · Hasil).
- Target sentuh ≥ 44 px; teks isi ≥ 16 px; teks kato sambah 18–20 px.
- Poppins; palet tenang terinspirasi rangkiang dan ukiran (tanah liat/terakota, hijau daun, krem). Tanpa gradient berlebihan dan glassmorphism.
- Maksimal **3 isian** per layar; selebihnya chip, stepper, kartu, atau tempel teks.
- Sebelum membangun UI, jalankan skill `design-intake` dan minta inspirasi desain.

### 10.2 Animasi (Motion / framer-motion)
| Momen | Animasi | Durasi |
|---|---|---|
| Pindah layar | Slide + fade horizontal (shared layout) | 220–280 ms |
| Beranda: dua kartu acara | Muncul bergantian (stagger 80 ms), kartu terpilih membesar menjadi header halaman pengetahuan (`layoutId`) | 300 ms |
| Pengetahuan acara | Kartu "mengisi lumbung": muncul dari bawah satu per satu, ikon rangkiang terisi bertahap sesuai jumlah kartu yang dibuka | 400 ms per kartu |
| AI bertanya | Gelembung AI muncul dengan indikator mengetik 3 titik (maks 600 ms), lalu teks | 600 ms |
| Usulan peran | Kartu peran "dibagikan" seperti kartu dari tumpukan; angka bergulir (count-up) | 500 ms |
| Pembagian nama | Chip nama terbang ke kartu peran (layout animation) | 350 ms |
| Latihan | Gelembung dialog masuk dari sisi pembicara; gelombang suara berdenyut saat audio diputar/merekam | real-time |
| Hasil giliran | Bottom sheet naik; ikon status (centang/lingkar/ulang) dengan spring ringan; kata terlewat disorot bergantian | 300 ms |
| Kesiapan | Cincin skor terisi; indikator acara berubah warna bertahap; saat semua peran siap, animasi ukiran sederhana mekar (bukan confetti) | 800 ms |

Aturan:
- Hormati `prefers-reduced-motion`: ganti dengan fade sederhana atau tanpa animasi.
- Animasi hanya `transform` dan `opacity`; tidak menghalangi input; tidak lebih dari 800 ms.
- Skeleton loading saat AI bekerja, dengan teks status singkat ("Menyusun pengetahuan dari sumber…").

### 10.3 Layar
**Guru:** Beranda (2 kartu) → Pengetahuan (kartu bertahap + tombol "Mulai buat acara") → Buat acara (1 layar) → Percakapan jumlah siswa → Usulan peran (kartu +/-) → Tempel nama & tukar peran → Kode kelas/QR → Dasbor kesiapan → Evaluasi & nilai.

**Siswa:** Masuk (kode → pilih nama) → Peranku (kartu peran + unit) → Latihan (dialog, tombol mikrofon besar di bawah tengah + tombol ketik) → Ringkasan.

---

## 11. Acceptance Criteria
- [ ] Beranda hanya berisi pertanyaan acara dan dua kartu; tampil rapi di 360 px.
- [ ] Halaman pengetahuan menampilkan makna, pelaksanaan, peran, perlengkapan, kato sambah, dan sumber; item tanpa sumber berlabel.
- [ ] Buat acara cukup satu layar dengan maksimal 3 isian.
- [ ] Setelah guru memasukkan jumlah siswa, usulan per peran muncul dan totalnya selalu benar.
- [ ] Guru menempel nama; peran terbagi otomatis dan bisa ditukar.
- [ ] Siswa berlatih satu unit demo per acara; AI membalas hanya dengan teks naskah dan memutar audio.
- [ ] Setiap giliran mendapat status dan kata terlewat; label "perkiraan" terlihat.
- [ ] Dasbor menampilkan level per siswa, per peran, dan status acara.
- [ ] Evaluasi AI per siswa muncul; angka sama dengan dasbor; guru bisa mengubah dan menyetujui nilai; ekspor CSV berfungsi.
- [ ] Semua teks Minang di aplikasi punya `source_id`; build gagal bila unit demo kosong.
- [ ] Animasi berjalan halus di HP kelas menengah dan mati saat reduced motion.
- [ ] API key Gemini hanya di server.

---

## 12. Demo (3 menit)
1. Guru memilih **Batagak Panghulu**; kartu pengetahuan "mengisi lumbung" beserta sumbernya.
2. "Mulai buat acara" → pilih SMP VIII → AI bertanya jumlah siswa → **12** → kartu peran dibagikan.
3. Tempel 12 nama → chip terbang ke peran → tampil kode kelas.
4. HP siswa: **juru sambah si alek** → Main peran berteks pada *sambah manyampaikan maksud* → AI (si pangka) bersuara → satu giliran "hampir" dengan kata terlewat disorot → ulang → "tepat".
5. Guru membuka Kesiapan → "Evaluasi AI" → evaluasi per siswa → guru mengubah satu nilai dan menyetujui → ekspor.
6. Tutup dengan kartu sumber (penulis naskah, nagari) dan rencana rubrik penilaian bersama juru sambah.

---

## 13. Command Claude Code yang perlu dibuat
- `/impor-naskah <event> <unit> <source_id>`: menerima teks sumber yang ditempel, memecahnya menjadi giliran (peran pangka/alek sesuai penanda di teks), menyimpan **tanpa mengubah kata**, mengisi `source_id`/`page`, dan menandai `meaning_origin`. Bila peran giliran tidak jelas, tanyakan ke pengguna, jangan menebak.
- `/cari-sumber <topik>` (sudah ada): riset kandidat sumber.

---

## 14. Rencana Rombak untuk Claude Code (urutan kerja, 12 jam)

| Jam | Tugas | Selesai bila |
|---|---|---|
| 0–0,5 | Baca PRD ini, `CLAUDE.md`, dan struktur repo. Scaffold sudah dirombak: hanya `apps/web` (data di `apps/web/data/`). Usulkan struktur folder Next.js ke pengguna | Struktur disetujui pengguna |
| 0,5–1,5 | Setup Next.js + Tailwind + shadcn + Motion + Drizzle + Zod; env; skema DB; seed guru demo | `pnpm dev` jalan, migrasi sukses |
| 1,5–2 | Loader data acara + build check sumber (§4.2) + `/impor-naskah` | Build gagal bila unit demo kosong |
| 2–3,5 | Beranda + Pengetahuan acara (API knowledge + cache) + animasi kartu | Alur langkah 1–2 jalan |
| 3,5–5 | Buat acara, percakapan jumlah siswa, usulan peran (+/-), tempel nama, tukar peran, kode kelas | Alur langkah 3–6 jalan |
| 5–7,5 | Halaman siswa + latihan tahap 1, 3, 4, 5 + skor giliran + audio | Latihan unit demo jalan di HP |
| 7,5–8,5 | Kuis arti, kesiapan (§8.2), dasbor | Level kesiapan tampil benar |
| 8,5–9,5 | Evaluasi AI + validator angka + persetujuan nilai guru + ekspor CSV | Alur langkah 8–9 jalan |
| 9,5–10,5 | Polish animasi, reduced motion, skeleton, empty/error state, PWA cache audio | Lolos cek di 360 px |
| 10,5–11,5 | Opsional: STT Gemini, tahap 2, QR. Uji end-to-end dengan data demo | Demo §12 lancar |
| 11,5–12 | README, catatan sumber, persiapan pitch | |

**Data yang harus disiapkan pengguna (paralel, jam 0–2):** teks satu unit per acara dari sumber §4.1, arti, 2–4 kata kunci per giliran, dan rekaman audio (opsional).

---

## 15. Etika dan Keamanan
- Tidak mengarang teks adat, sumber, nama validator, atau peran.
- Atribusi penulis naskah dan sumber tampil di aplikasi.
- Rekaman narasumber dan siswa hanya dengan persetujuan; rekaman siswa tidak disimpan secara default.
- Data siswa minimal (nama tampilan, kelas).
- Batagak Panghulu disebut simulasi; tidak memakai gala nyata.

---

## 16. Setelah Hackathon
Rubrik penilaian bersama juru sambah/guru BAM, validator portal, fine-tune suara Minang Agam dengan rekaman berizin, Malam Bainai dan Manjapuik Marapulai, login guru, sinkronisasi offline penuh.