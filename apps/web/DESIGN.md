# Rangkiang: Panduan Desain

Arah desain mengikuti PRD v3 §10. Ditetapkan 19 Desember 2026 tanpa referensi visual tambahan, karena pengembang meminta pekerjaan diselesaikan. Ganti lewat skill `design-intake` bila ada referensi baru.

## Prinsip
- Mobile first, basis 360 × 640. Aksi utama di sepertiga bawah (`BottomAction`).
- Maksimal 3 isian per layar; sisanya chip, stepper, kartu, atau tempel teks.
- Target sentuh ≥ 44 px, teks isi ≥ 16 px, teks kato sambah 18–20 px.
- Tanpa gradient berlebihan, glassmorphism, atau emoji.
- Sumber dan label "Perlu dikonfirmasi" selalu terlihat. Skor selalu disertai "Perkiraan, belum menjadi alat ukur resmi".

## Warna (`src/app/globals.css`)
| Token | Hex | Dipakai untuk |
|---|---|---|
| `background` | `#FBF6EE` | Latar krem |
| `card` | `#FFFFFF` | Kartu |
| `foreground` | `#2B2118` | Teks utama |
| `muted-foreground` | `#66574A` | Teks pendukung |
| `primary` | `#A8492A` | Terakota: tombol utama, ikon aktif (teks putih 5,6:1) |
| `leaf` / `leaf-soft` | `#3F6B3A` / `#E3ECDC` | Hijau daun: "Tepat", "Siap" |
| `warning` / `warning-soft` | `#8A5A00` / `#FBEDD0` | "Hampir", "Perlu dikonfirmasi" |
| `destructive` / `destructive-soft` | `#A3261F` / `#F8E1DE` | "Ulangi", kata terlewat, error |
| `highlight` | `#F7E2BF` | Ungkapan adat, gelembung siswa |
| `ring` | `#2F5D8A` | Fokus keyboard |

Status selalu memakai ikon dan teks, tidak hanya warna.

## Tipografi
Poppins 400/500/600. Judul halaman 26 px, judul kartu 18 px, isi 16–17 px, teks naskah 18 px dengan jarak baris 2.

## Komponen
- `RangkiangMark`: siluet lumbung bergonjong. `fill` menggambar isi padi ("mengisi lumbung" di halaman pengetahuan).
- `Shell` + `BottomAction`: kepala ringkas dengan tombol kembali, dan aksi utama di bawah.
- `StatusBadge`, `LevelBadge`, `NeedsConfirm`, `SourceRef`, `Estimate`: label di `src/components/labels.tsx`.
- `ScoreRing`: cincin skor 800 ms. `MissingHighlight`: menandai kata terlewat di teks naskah.

## Animasi (Motion)
Kartu beranda stagger 80 ms. Kartu pengetahuan muncul satu per satu (400 ms) sambil mengisi lumbung. Gelembung AI mengetik 600 ms. Kartu peran "dibagikan" dengan angka count-up. Chip nama berpindah dengan layout animation saat ditukar. Gelembung dialog masuk dari sisi pembicara. Hasil giliran naik dengan ikon spring. `MotionConfig reducedMotion="user"` dan CSS mematikan animasi bila pengguna memilih reduced motion.
