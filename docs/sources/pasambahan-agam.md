# Sumber teks dan pelaksanaan acara (PRD §4.1)

Registri yang dibaca aplikasi: [`apps/web/data/sources.json`](../../apps/web/data/sources.json).
Cuplikan halaman sumber teks (untuk cek verbatim): [`apps/web/data/source-texts/`](../../apps/web/data/source-texts/).
Hasil pencarian 19 Desember 2026.

| ID | Status | Dipakai untuk | Tautan |
|---|---|---|---|
| `hakimy-pegangan` | Dipakai | Batagak Panghulu, unit *sambah manyampaikan maksud* (Bab II, hlm. 138-141) | [min.wikisource](https://min.wikisource.org/wiki/Buku:Pegangan_Penghulu,_Bundo_Kanduang,_dan_Pidato_Alua_Pasambahan_Adat_di_Minangkabau.pdf) |
| `tuntunan-alur` | Dipakai | Makan Bajamba, unit *sambah makan* ("2. Alur Minum - Makan", hlm. 11-13) | [min.wikisource](https://min.wikisource.org/wiki/Buku:Tuntunan_Alur_Persembahan_dan_Pidato_Adat_Minangkabau.pdf) |
| `pedoman-parsambahan` | Kandidat | "Parsambahan mamintak djamu makan" (hlm. 7) | [min.wikisource](https://min.wikisource.org/wiki/Buku:Pedoman_Parsambahan_dan_Pidato_Adat_Minangkabau.pdf) |
| `magek-2019` | Dipakai | Pelaksanaan Makan Bajamba, peran, perlengkapan | [JOM FISIP UNRI](https://jom.unri.ac.id/index.php/JOMFSIP/article/download/24813/24029) |
| `kototangah-2021` | Dipakai | Urutan Makan Bajamba, juaro, parabuang | [Ethnography ISI Padangpanjang](https://journal.isi-padangpanjang.ac.id/index.php/Ethno/article/view/2229) |
| `kurai-intan-rajo-bagindo` | Kandidat, perlu izin | Batagak Panghulu versi Luhak Agam | [Repositori UNP](https://repository.unp.ac.id/id/eprint/16628/) |
| `narasumber-agam` | Belum ada | Kedua acara, audio | — |
| `padanggantiang-2012` | Belum ditemukan | Cadangan teks Makan Bajamba (Tanah Datar) | — |

## Catatan

- **Wikisource.** Tiga buku pasambahan diunggah Balai Bahasa Provinsi Sumatera Barat ke Commons dengan label domain publik. Transkripsinya ada di Wikisource bahasa Minangkabau (`min.wikisource.org`). Halaman yang dipakai berstatus "Sah", artinya sudah diuji baca dua kali. Halaman `id.wikisource.org` hanya memuat 2 halaman per buku.
- **Hakimy.** Buku ini terbit 2004, jadi label domain publik perlu dikonfirmasi sebelum aplikasi dipakai publik.
- **Teks verbatim.** Teks giliran disalin apa adanya dari transkripsi, termasuk salah ketik seperti "bakehDatuak" dan "Dr. Maruhun". Satu-satunya perubahan adalah menyambung kata yang terpenggal di akhir baris cetak ("manyam-/bah", "manyabuik-/kan", "ditam-/bah"). `npm run check:data` memeriksa setiap giliran terhadap cuplikan halaman.
- **Peran pidato Batagak Panghulu.** Pembicara pidato tidak diberi label di sumber. Aplikasi menetapkannya sebagai si alek karena jawabannya berlabel "Jawab dari urang sipangkalan". Data menandainya `role_confirmed: false` sampai dikonfirmasi.
- **Arti.** Semua arti ungkapan ditulis AI (`meaning_origin: "ai"`) dan tampil sebagai "arti bebas". Sumber tidak menyertakan terjemahan.
- **Skripsi Kurai.** PDF di repositori UNP hanya 17 halaman dan tidak memuat lampiran naskah.
