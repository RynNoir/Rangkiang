# Catatan kontrak API backend

Kontrak lengkap ada di [`packages/api-contracts/openapi.yaml`](../../../packages/api-contracts/openapi.yaml). Statusnya masih **draf** sampai FE, BE, dan AI setuju. Berkas ini hanya mencatat keputusan di baliknya.

## Keputusan
- **Nama field mengikuti AI service** (`apps/ai-service/app/schemas.py`), karena constraint engine sudah memakainya.
- **Simpan event memakai `generation_id`**, bukan isi rencana dari klien, supaya hasil validasi dan status verifikasi tidak bisa diubah di browser.
- **Rencana yang gagal validasi tetap dikirim** dengan HTTP 200 dan `validation.passed: false`. Frontend harus menampilkan `validation.violations`. Rencana ini tetap bisa disimpan.
- **Teks buatan AI tidak pernah `verified`.** Pada mode `creative`, ungkapan hanya boleh `unverified` bila menyertakan sumber; selain itu backend menetapkan `ai_generated`. `label` dan `notice` selalu terisi.
- **Pasambahan tanpa `mode` dianggap `creative`**, karena hasilnya berupa draf.
- **Batas waktu ke AI service 200 detik**, karena satu rencana event bisa memakai tiga panggilan Gemini dengan batas 60 detik. Laravel tidak mengulang request.
- **Data milik pengguna lain dijawab 404**, bukan 403.

## Perlu diputuskan
1. Apakah chat perlu konteks percakapan. Saat ini tiap pertanyaan berdiri sendiri.
2. Apakah rencana bisa diedit setelah disimpan, dan siapa yang menangani ekspor.
