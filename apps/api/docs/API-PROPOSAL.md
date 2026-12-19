# Usulan kontrak API backend

Status: **usulan, perlu persetujuan FE, BE, dan AI.** Setelah disetujui, pindahkan ke `packages/api-contracts/openapi.yaml`. Bagian bertanda **[baru]** belum ditulis di PRD.

Base URL: `/api/v1`. Selain register dan login, semua endpoint butuh `Authorization: Bearer <token>`.

## Endpoint
| Method | Path | Keterangan |
|---|---|---|
| POST | `/auth/register` | `name`, `email`, `password` (min. 8). Respons 201: `user`, `token`, `token_type` |
| POST | `/auth/login` | `email`, `password`. Respons sama dengan register |
| POST | `/auth/logout` | Mencabut token yang dipakai |
| GET | `/me` | Data pengguna |
| POST | `/assistant/query` | PRD §8.2 |
| POST | `/events/generate` | PRD §8.3, ditambah `generation_id` **[baru]** |
| POST | `/events` **[baru]** | `{ "generation_id": 1 }`. 201 jika baru, 200 jika sudah pernah disimpan |
| GET | `/events` **[baru]** | Daftar event tersimpan, tanpa `plan` |
| GET | `/events/{id}` **[baru]** | Input event dan `plan` (bentuk sama dengan hasil generate) |
| POST | `/expressions/generate` | PRD §8.4 |
| GET | `/history` **[baru]** | Riwayat tanpa `output`. Filter `type`: `assistant_query`, `event_plan`, `expression` |
| GET | `/history/{id}` **[baru]** | Riwayat beserta `output` |

Daftar memakai `page` dan `per_page` (maks. 50), dengan `meta`: `current_page`, `last_page`, `per_page`, `total`.

Penyimpanan event memakai `generation_id`, bukan isi rencana dari klien, supaya hasil validasi dan status verifikasi tidak bisa diubah di browser.

## Field request opsional **[baru]**
- `/events/generate`: `school_name`, `event_date` (`YYYY-MM-DD`), `location`, `available_equipment` (daftar teks), `additional_requirements`.
- `/expressions/generate`: `purpose`, `education_level`, `language`, `speaker_role`, `audience`, `length`.
- `mode` (`verified` atau `creative`) wajib untuk `petatah_petitih`, opsional untuk `pasambahan`.

## Isi rencana event **[baru]**
Backend menolak respons AI service yang tidak memenuhi bentuk ini. Rupiah berupa bilangan bulat.

| Bagian | Field |
|---|---|
| `rundown[]` | `activity_name`, `start_time` dan `end_time` (`HH:MM`), `duration_minutes`, `person_in_charge`, `description` |
| `student_groups[]` | `group_name`, `number_of_students`, `assigned_responsibility`, `required_equipment[]` |
| `budget` | `items[]` (`item`, `quantity`, `unit_cost`, `subtotal`), `total_budget`, `remaining_budget` |
| `validation` | `passed`, `warnings[]` |

`event_concept`, `curriculum_mapping`, `equipment`, `cultural_scripts`, dan `evaluation` wajib ada, tetapi isinya belum diperiksa. Contoh bentuknya ada di `app/Services/Ai/MockAiService.php`.

## Label ungkapan **[baru]**
Untuk mode `creative` dan semua `pasambahan`, backend selalu menetapkan `verification_status: "unverified"` serta menambah `label`, apa pun jawaban AI service.

## AI service (Laravel ke FastAPI)
- Path sesuai PRD §8.5, body sama dengan request frontend.
- Header `Authorization: Bearer <AI_SERVICE_TOKEN>` **[baru]**.
- Respons sukses: `{ "success": true, "data": { ... } }`.
- Batas waktu bawaan 90 detik, termasuk auto-revision. Laravel tidak mengulang request.

## Error
Format sesuai PRD §8.6.

| Status | `code` |
|---|---|
| 401 | `UNAUTHORIZED`, `INVALID_CREDENTIALS` |
| 404 | `NOT_FOUND` (termasuk data milik pengguna lain) |
| 422 | `VALIDATION_ERROR` (`details` berisi pesan per field) |
| 429 | `RATE_LIMITED` |
| 500 | `SERVER_ERROR` |
| 503 | `AI_SERVICE_UNAVAILABLE`, `AI_SERVICE_INVALID_RESPONSE` |

Batas per menit: login dan register 10 per IP, endpoint AI 10 per pengguna, lainnya 120.

## Perlu diputuskan
1. Nilai resmi `verification_status` dan `confidence_label`.
2. Apakah chat perlu konteks percakapan (`conversation_id`). Saat ini tiap pertanyaan berdiri sendiri.
3. Apakah rencana bisa diedit setelah disimpan, dan siapa yang menangani ekspor.
