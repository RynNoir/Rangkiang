# Rangkiang: Pedoman Desain

Pedoman ini wajib dibaca sebelum mengubah UI di `apps/web`. Skill `design-intake` dan `frontend-design` memakai file ini sebagai brief. Bila sebuah layar butuh sesuatu yang belum tercakup, sepakati dulu dengan pengembang, lalu tambahkan ke file ini.

## Arah dan referensi
- **Ditetapkan:** 19 Desember 2026 oleh pengembang. Menggantikan palet terakota PRD v3 §10.1.
- **Referensi:** shot Dribbble "AI study buddy" (cdn.dribbble.com, userupload 47762861). Yang diambil hanya bahasa visualnya; konten, ilustrasi 3D, dan mereknya tidak.
- **Rasa:** aplikasi belajar yang hangat dan ringan. Latar hampir putih, kartu pastel per kategori, satu warna aksen oranye, dan tombol berbentuk pil.
- **Identitas Minang:** lewat logo `RangkiangMark` dan isi (kato sambah bersumber), bukan lewat ornamen. Nama atau makna motif tidak boleh ditulis sebagai fakta tanpa sumber.

## Warna
Nilai diambil dari piksel referensi, lalu oranye digelapkan seperlunya agar lolos WCAG AA. Token ada di `src/app/globals.css`.

| Token | Hex | Pemakaian | Kontras |
|---|---|---|---|
| `background` | `#FAF9F4` | Latar halaman (putih hangat) | — |
| `card` | `#FFFFFF` | Kartu, bilah nav, tombol ikon | — |
| `foreground` | `#1A1A1A` | Teks utama | 16,5:1 |
| `muted-foreground` | `#6B6B6B` | Teks pendukung, ikon nav tidak aktif | 5,1:1 |
| `muted` | `#F2F0EA` | Skeleton, hover | — |
| `border` | `#ECEAE3` | Garis kartu yang sangat halus | — |
| `primary` | `#C9470E` | Tombol utama, tab aktif, kata aksen di judul | putih 4,8:1 |
| `fab` | `#EA580C` | Isi FAB bulat (ikon saja, tanpa teks) | ikon putih 3,6:1 |
| `glow` | `#FF7F25` | Oranye terang referensi: hanya untuk glow, bayangan, dan dekorasi. **Jangan dipakai di belakang teks.** | putih 2,5:1 |
| `ink` | `#141414` | Tombol gelap sekunder (seperti tombol "Upgrade" di referensi) | putih 18:1 |
| `peach` | `#FCE9DC` | Kartu hero, lintasan segmented control, ungkapan adat (`highlight`) | primary 4,4:1 (teks ≥ 18 px tebal) |
| `lavender` | `#DED1E8` | Kartu kategori 1 (Batagak Panghulu) | teks `#5B3E8A` 5,8:1 |
| `leaf-soft` (mint) | `#DBE8CD` | Status "Tepat" / "Siap", kartu kategori 2 | `leaf #3F6B3A` 4,9:1 |
| `warning-soft` (mentega) | `#FAF0CB` | Status "Hampir" / "Perlu dikonfirmasi", kartu kategori 3 (Makan Bajamba) | `warning #8A5A00` 5,2:1 |
| `sky` | `#D6ECF5` | Ubin angka netral (jumlah siswa) | teks `#1F5F7A` 5,8:1 |
| `destructive` / `-soft` | `#B42318` / `#FDE7E4` | "Ulangi", kata terlewat, error | — |
| `ring` | `#2F5D8A` | Fokus keyboard | — |

Aturan warna:
- Satu aksen saja: oranye. Hijau, kuning, dan merah hanya untuk status.
- Pastel dipakai sebagai **isi** kartu atau ubin, bukan sebagai warna teks.
- Status selalu memakai ikon dan teks, tidak hanya warna.
- Gradasi hanya satu per layar, untuk banner ajakan (mentega `#FAF0CB` ke `glow` `#FF7F25`), dan teks di atasnya harus gelap.

## Bentuk dan bayangan
- **Radius:** kartu besar 20 px (`rounded-xl`), ubin dan tombol ikon kotak 14 px (`rounded-lg`), chip 8 px (`rounded-md`), tombol teks dan segmented control berbentuk pil (`rounded-full`).
- **Bayangan:** lembut dan lebar, misalnya `0 6px 24px rgb(26 26 26 / 0.06)`. Garis kartu hampir tak terlihat.
- **FAB:** bayangan oranye `0 8px 20px rgb(255 127 37 / 0.45)` dan cincin latar 5 px agar terlihat "melayang".

## Tipografi
Poppins 400/500/600.
- Judul halaman 24–26 px semibold. Boleh memakai satu kata aksen berwarna `primary`, misalnya "Dasbor **Guru**".
- Judul kartu 16–18 px medium. Isi 16 px. Teks pendukung 13–15 px.
- Angka statistik 20 px semibold `tabular-nums`, dua digit (`07`).
- Teks kato sambah 18 px dengan jarak baris 2.

## Komponen

### Tombol
| Varian | Rupa | Kapan |
|---|---|---|
| `primary` | Pil oranye `primary`, teks putih, bayangan `shadow-glow`; naik 1 px saat hover, mengecil 0,98 saat ditekan | Satu tindakan utama per layar |
| `ink` | Pil hitam `ink`, teks putih, ikon panah ↗ di kanan | Ajakan sekunder yang menonjol di dalam banner |
| `outline` | Pil putih, garis halus, bayangan tipis | Tindakan sekunder (salin, CSV, keluar) |
| `ghost` | Tanpa latar | Tindakan tersier |
| `icon` | Kotak putih 44 px `rounded-lg` dengan garis halus | Tombol kepala halaman (kembali, menu) |
| Bulat aksen | Lingkaran oranye 44 px dengan ikon ↗ atau kirim | Di pojok kanan bawah kartu fitur |

Target sentuh minimal 44 px untuk semua tombol.

### Navigasi (guru dan siswa)
Satu komponen `AppNav` dengan varian `guru` dan `siswa`, dibungkus `AppFrame`.
- **HP (< 768 px):** bilah bawah putih yang melayang, `rounded-2xl`, dengan bayangan lembut.
  - Guru: Beranda, Acara, FAB "Buat" bulat di tengah, Kesiapan, Rekaman.
  - Siswa: Beranda, FAB "Gabung" di tengah, Latihan.
  - Item aktif berwarna oranye dengan pil `primary/12` di belakang ikon. Label teks 12 px tetap ditampilkan.
- **Desktop (≥ 768 px):** rel ikon kiri selebar 88 px: logo, FAB "Buat", lalu ubin ikon putih 44 px dengan label di bawahnya. Ubin aktif terisi `primary`.
  - Bilah atas: judul dan tagline di kiri; chip pengguna (inisial, nama, peran, username) dan tombol "Keluar" di kanan.
  - Konten duduk di panel `rounded-xl` berlatar `background` di atas kanvas abu hangat.
- `BottomAction` di HP duduk di atas bilah nav. Variabel CSS `--nav-b` dan `--nav-l` di `AppFrame` mengatur jaraknya.

### Ubin angka (`StatTile`)
Kartu putih berisi angka di kotak pastel (`sky`, `lavender`, `leaf-soft`, atau `warning-soft`) dan label 1–2 baris. Angka selalu hasil hitungan kode dari database, tidak pernah contoh atau angka palsu.

### Kartu kategori
Seluruh kartu berisi pastel per jenis acara:
- Batagak Panghulu: `lavender`.
- Makan Bajamba: `warning-soft`.
- Babako: `leaf-soft`.
- Batagak Rumah: `sky`.

Warna ini disimpan di `EVENT_TONE` (`src/lib/labels.ts`).

Isi kartu dari atas ke bawah: chip nama acara (putih 60 %), judul, lalu meta abu-abu. Tombol ikon kecil putih di kanan bawah. Pengganti rating bintang di referensi adalah `LevelBadge` atau skor. Rating tidak boleh dibuat-buat.

### Segmented control
Lintasan `peach` berbentuk pil. Segmen aktif adalah pil `primary` dengan teks putih, dan perpindahannya dianimasikan dengan `layoutId`.

### Kartu bento
Dipakai untuk informasi acara (halaman Pengetahuan acara dan hasil cari acara). Mengikuti gaya bento: kartu luar putih ke abu sangat muda (`BENTO`), sudut 28 px, garis putih, bayangan lebar `shadow-bento`. Isi kartu ada di panel putih yang melayang (`FLOAT`, sudut 20 px, `shadow-float`). Judul dengan ikon oranye dan deskripsi satu baris ada di bawah panel. Oranye hanya sebagai aksen: ikon, nomor tahap, tombol bulat panah, dan bayangan oranye tipis saat hover. Saat hover kartu naik 4 px (hanya bila gerak tidak dikurangi). Grid dua kolom mulai `md` (hasil cari mulai `sm`), satu kolom di mobile; kartu berisi panjang membentang dua kolom. Kelasnya di `components/guru/knowledge.tsx`.

### Kartu hero (kartu utama)
Satu per halaman: beranda guru dan siswa, kartu peran siswa, kartu kode kelas, panel halaman masuk/daftar. Pakai utilitas `hero-card` (`globals.css`), jangan menulis ulang warnanya.
- Isi `primary` dengan cahaya `fab` di pojok kanan atas, jadi tampak seoranye tombol tambah. Teks selalu putih penuh (4,8:1 di atas `primary`); jangan memakai `text-muted-foreground` atau putih transparan untuk teks.
- Volume: sorot putih tipis di tepi atas, bayangan dalam di bawah, tepi bawah oranye gelap 5 px, dan bayangan oranye lebar. Sudut 28 px.
- Kata aksen di judul: pil putih dengan teks `primary` (`box-decoration-clone`). `RangkiangMark` di dalamnya memakai atap putih (`[--primary:#ffffff]`).
- Panel di dalam kartu hero memakai `bg-card text-foreground shadow-float`; tombol `outline` tetap putih dengan teks gelap.

### Baris daftar
Kartu putih berisi ikon di lingkaran `muted`, judul dan subjudul, lalu chevron di kanan. Tinggi minimal 56 px.

### Label wajib
- `StatusBadge`, `LevelBadge`, `NeedsConfirm`, `SourceRef`, dan `Estimate` ada di `src/components/labels.tsx`.
- Label sumber dan "Perlu dikonfirmasi" selalu terlihat.
- Skor selalu disertai "Perkiraan, belum menjadi alat ukur resmi".

## Gerak (Motion)
- Kartu beranda muncul berurutan, 80 ms per kartu.
- Pil nav aktif berpindah dengan `layoutId` dalam 250 ms. FAB mengecil ke 95 % saat ditekan.
- Kartu pengetahuan muncul satu per satu (400 ms) sambil mengisi lumbung.
- Chip nama berpindah dengan layout animation saat peran ditukar.
- Ikon hasil giliran naik dengan efek spring.
- `MotionConfig reducedMotion="user"` dan CSS mematikan animasi bila pengguna memilih reduced motion.

## Jangan
- Teks di atas oranye terang `#FF7F25`.
- Glassmorphism, emoji, ilustrasi 3D atau maskot buatan AI, dan angka contoh.
- Lebih dari satu gradasi per layar.
- Mengandalkan warna saja untuk status.
