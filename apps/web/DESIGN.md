# Pasambahan AI: Panduan Desain

Acuan tampilan untuk semua halaman di `apps/web`. Status: arah desain disetujui Frontend Engineer pada 19 Desember 2026.

- Mockup: https://claude.ai/artifact/MGx7oGfmZjLBzZH6MWt2jw (halaman "Desain terpilih"; pemilik perlu membagikannya agar anggota tim lain bisa membuka)
- Batasan tetap: `docs/PRD.md` §9 dan `apps/web/CLAUDE.md`

## 1. Arah desain

**Buku pegangan guru berpita marawa.** Minimalis, mobile first, dan didominasi putih.

1. **Putih dulu.** Latar selalu putih. Pisahkan isi dengan jarak dan garis tipis, bukan kartu berwarna.
2. **Ponsel dulu.** Rancang di lebar 390 px, lalu perluas ke desktop.
3. **Satu pita marawa per layar.** Pita adalah satu-satunya hiasan budaya yang berulang.
4. **Satu tombol kuning per layar,** untuk tindakan utama.
5. **Sumber selalu terlihat.** Status verifikasi tidak boleh disembunyikan di balik klik atau hover.

Penggunanya guru. Kesan ramah anak datang dari ilustrasi, huruf yang besar, sudut membulat, dan kalimat pendek, bukan dari maskot atau banyak warna.

## 2. Warna

| Token | Hex | Dipakai untuk |
|---|---|---|
| `background` | `#FFFFFF` | Latar semua halaman |
| `foreground` | `#1F1A17` | Teks utama, ikon, menu aktif |
| `muted-foreground` | `#5C5551` | Teks pendukung, menu tidak aktif |
| `primary` | `#F5C21B` | Tombol utama, garis tab aktif |
| `primary-foreground` | `#1F1A17` | Tulisan di atas kuning |
| `border` | `#E6E2DE` | Garis pemisah |
| `input` | `#857C76` | Garis tepi kolom isian |
| `highlight` | `#FFF0B3` | Penanda kutipan dari sumber |
| `destructive` | `#A61C28` | Error dan pelanggaran constraint |
| `ring` | `#3D4F9F` | Garis fokus keyboard |

Warna pita, dari kiri ke kanan: `#1F1A17`, `#A61C28`, `#F5C21B`.

Aturan:
- **Jangan** memakai kuning untuk teks atau ikon di atas putih karena kontrasnya terlalu rendah.
- **Jangan** memakai tulisan putih di atas kuning.
- Merah hanya untuk error, pita, dan ilustrasi. Tidak untuk tombol biasa.
- Garis kuning pada tab aktif selalu disertai teks hitam dan `aria-selected`, karena garisnya saja kurang kontras.

Contoh variabel CSS. Sesuaikan formatnya dengan versi Tailwind dan shadcn/ui yang dipasang:

```css
:root {
  --background: #ffffff;
  --foreground: #1f1a17;
  --muted-foreground: #5c5551;
  --primary: #f5c21b;
  --primary-foreground: #1f1a17;
  --border: #e6e2de;
  --input: #857c76;
  --highlight: #fff0b3;
  --destructive: #a61c28;
  --ring: #3d4f9f;
  --verified: #1e6b3c;
  --unverified: #8a5300;
  --ai-creative: #3d4f9f;
  --radius: 12px;
}
```

## 3. Label verifikasi

Selalu memakai ikon **dan** teks, tidak pernah warna saja.

| Status | Teks | Warna | Bentuk |
|---|---|---|---|
| Terverifikasi | "Terverifikasi" | `#1E6B3C` | Ikon centang, tanpa bingkai |
| Belum terverifikasi | "Belum terverifikasi" | `#8A5300` | Ikon tanda seru, tanpa bingkai |
| Kreasi AI | "Kreasi AI, bukan ungkapan adat" | `#3D4F9F` | Ikon kilau, bingkai putus-putus |

Hijau hanya dipakai untuk status "Terverifikasi" dan daun pisang pada ilustrasi.

PRD §6.3 mewajibkan label Kreasi AI berbunyi "AI-generated creative expression — not verified traditional Petatah-Petitih." Teks Indonesia di atas adalah versi usulan dan perlu disetujui tim sebelum dipakai.

## 4. Tipografi

Font: **Poppins** (400, 500, 600).

| Peran | Ponsel | Desktop | Ketebalan |
|---|---|---|---|
| Judul halaman | 28 px | 40 px | 600 |
| Judul pertanyaan | 24 px | Belum ditentukan | 600 |
| Judul bagian | 18 px | 22 px | 600 |
| Ungkapan adat | 25 px | Belum ditentukan | 500 |
| Teks isi | 16–17 px | 16–18 px | 400 |
| Teks pendukung | 14 px | 14 px | 400 |
| Label menu bawah | 13 px | - | 400, aktif 600 |

- Ukuran terkecil 13 px. Jarak baris teks isi 1,55–1,7.
- Panjang baris bacaan paling banyak sekitar 70 karakter.
- Pakai huruf kalimat biasa, tanpa judul berhuruf kapital semua.

## 5. Jarak dan bentuk

- Tepi layar: 24 px di ponsel, sampai 64 px di desktop.
- Jarak antarbagian: 22 px di ponsel, 44 px di desktop.
- Lebar isi maksimum di desktop: 960 px.
- Sudut: 12 px untuk tombol dan kolom isian, 8 px untuk label.
- Target sentuh minimal 44 px. Tombol utama dan kolom isian setinggi 52 px.
- Tanpa bayangan, gradient, atau glassmorphism.

## 6. Komponen

| Komponen | Aturan |
|---|---|
| **Pita marawa** | Tiga garis vertikal sama lebar, ujung bawah berlekuk, menempel di tepi atas. Ponsel sekitar 21 × 76 px, desktop 18 × 64 px di sebelah nama aplikasi. Hiasan saja, jadi `aria-hidden`. |
| **Tombol utama** | Kuning, tulisan hitam 16 px/600. Selebar layar di ponsel. |
| **Tombol kedua** | Putih dengan garis tepi hitam 1,5 px. |
| **Navigasi** | Ponsel: menu bawah berisi Beranda, Tanya, Acara, Petatah. Desktop: menu samping putih. Yang aktif berwarna hitam dan tebal. |
| **Halaman detail** | Di ponsel, menu bawah diganti bar tindakan: "Simpan acara" dan ikon ekspor. Ada tombol kembali di atas. |
| **Tab** | Garis bawah 3 px, kuning jika aktif. |
| **Daftar** | Baris dengan garis tipis. Judul di atas, keterangan di bawahnya, angka di kanan. |
| **Tabel** | Hanya di desktop. Di ponsel berubah menjadi daftar, tanpa geser ke samping. Angka rata kanan. |
| **Kutipan** | Latar `highlight` pada kalimat yang punya sumber. |
| **Sumber** | Judul, halaman jika tersedia, lalu label verifikasi. |

## 7. Pola halaman

| Halaman | Susunan ponsel |
|---|---|
| Beranda | Sapaan, ilustrasi, tombol "Buat rencana acara", terakhir dibuka |
| Tanya BAM | Pertanyaan sebagai judul, jawaban, sumber, pertanyaan lanjutan, kolom tanya di bawah |
| Hasil acara | Judul, tiga ringkasan pemeriksaan, lalu tab Rundown, Kelompok, Anggaran, Naskah, dan sumber |
| Petatah-petitih | Tema, pilihan "Dari sumber" atau "Kreasi AI", ungkapan, label, arti, sumber |

Tanya BAM tidak memakai gelembung chat, agar tidak terlihat seperti template chatbot.

## 8. Keadaan layar

Belum ada di mockup. Aturan awalnya:
- **Memuat:** skeleton yang mengikuti bentuk isi. Untuk pembuatan acara, tampilkan keterangan proses.
- **Kosong:** satu kalimat dan satu tombol untuk memulai.
- **Error:** ikon dan teks merah yang menjelaskan masalah serta cara memperbaikinya.
- **Constraint gagal:** tampil di ringkasan atas, misalnya "Kurang Rp150.000", dengan arahan bagian yang perlu diubah.

## 9. Bahasa

- Kalimat pendek dan aktif. Tombol menyebut hasilnya: "Simpan acara", bukan "Kirim".
- Sapa pengguna dengan "Anda".
- Harga dari AI selalu disebut estimasi.
- Jangan menampilkan judul sumber, nomor halaman, atau statistik karangan.

## 10. Ilustrasi

Gambar datar dengan garis tepi hitam dan warna marawa: enam anak makan dari satu dulang, dilihat dari atas. Pakai di Beranda dan layar kosong saja.

## 11. Yang belum diputuskan

- [ ] Validator budaya: urutan warna marawa dan kelayakannya sebagai hiasan antarmuka.
- [ ] Validator budaya: cara duduk, pakaian, dan hidangan pada ilustrasi.
- [ ] Tim: teks akhir label Kreasi AI.
- [ ] Mockup form input acara.
- [ ] Mockup login, daftar, riwayat, dan pengaturan.
- [ ] Versi desktop Tanya BAM dan Petatah-petitih.
- [ ] Generator Pasambahan (PRD §6.4).
- [ ] Logo. Sementara memakai nama aplikasi di sebelah pita.
