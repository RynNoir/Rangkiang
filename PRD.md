# PRODUCT REQUIREMENTS DOCUMENT (PRD)

# PASAMBAHAN AI
**Cultural Intelligence Engine for Minangkabau Education**

| Item | Value |
|---|---|
| Version | 1.0 |
| Project Type | Hackathon MVP |
| Target Platform | Responsive Web Application |
| Primary Users | Guru BAM / Muatan Lokal Keminangkabauan |
| Development Team | 3 Engineers |
| Primary Language | Bahasa Indonesia |
| Primary AI Provider | Gemini API |

---

## 1. Executive Summary

Pasambahan AI merupakan platform AI untuk membantu guru dalam mengakses, memahami, mengajarkan, dan menerapkan pengetahuan Budaya Alam Minangkabau (BAM).

Produk ini menggabungkan **Cultural Knowledge Retrieval**, **Knowledge Graph**, **GraphRAG**, dan **Constraint-Aware Generation** untuk menghasilkan jawaban serta rekomendasi kegiatan yang memiliki dasar pengetahuan budaya dan dapat diperiksa sumbernya.

Pasambahan AI bukan chatbot budaya generik. Sistem dirancang untuk memahami keterkaitan antara tradisi, nilai adat, materi pembelajaran, Petatah-Petitih, dan kegiatan budaya sekolah.

### 1.1 Core Product

MVP memiliki dua fitur utama.

**Feature A — AI BAM Knowledge & Event Assistant**

Satu asisten AI dengan dua kemampuan:

1. **Knowledge Assistant**
   - Menjawab pertanyaan seputar BAM.
   - Menjelaskan tradisi, adat, seni, dan filosofi Minangkabau.
   - Menampilkan referensi sumber.
   - Menghubungkan pengetahuan dengan materi pembelajaran.
2. **Cultural Event Planner**
   - Menyusun konsep kegiatan budaya.
   - Memetakan kegiatan dengan materi/kurikulum BAM.
   - Membuat rundown.
   - Membagi tugas siswa.
   - Membuat daftar perlengkapan dan kebutuhan.
   - Menghitung estimasi anggaran.
   - Membuat checklist dan evaluasi kegiatan.

**Feature B — Petatah-Petitih & Pasambahan Generator**

- Menghasilkan rekomendasi Petatah-Petitih berdasarkan konteks.
- Menjelaskan makna dan penggunaannya.
- Menyusun draft naskah pembukaan dan sambutan.
- Membantu menyusun draft Alua Pasambahan berdasarkan referensi.
- Menampilkan sumber dan status validasi.

### 1.2 Unique Selling Proposition

1. **Cultural Knowledge Graph** — representasi hubungan antarpengetahuan budaya.
2. **GraphRAG** — pengambilan konteks berdasarkan hubungan pengetahuan dan semantic retrieval.
3. **Constraint-Aware Generation** — pemeriksaan hasil AI berdasarkan aturan, sumber, dan kebutuhan kegiatan.

> Sistem tidak boleh mengklaim ungkapan AI sebagai Petatah-Petitih autentik tanpa sumber yang dapat diperiksa.

---

## 2. Problem Statement

Guru BAM menghadapi beberapa masalah:

1. Pengetahuan budaya tersebar dalam buku, modul, dokumen, dan sumber lokal.
2. Guru membutuhkan waktu untuk mencari materi yang sesuai dengan kebutuhan pembelajaran.
3. Persiapan kegiatan budaya sekolah memerlukan perencanaan manual.
4. Informasi budaya di internet belum tentu memiliki sumber atau konteks yang tepat.
5. Penggunaan AI generik berisiko menghasilkan informasi adat yang tidak akurat.
6. Dokumentasi pengetahuan dan kegiatan budaya belum terintegrasi.

Pasambahan AI bertujuan mengurangi pekerjaan manual tersebut dengan AI yang memahami konteks budaya dan menyediakan referensi.

---

## 3. Product Goals

### 3.1 Primary Goals
- Membuat satu pusat pengetahuan digital BAM.
- Menyediakan AI assistant dengan jawaban berbasis sumber.
- Membantu guru menyusun kegiatan budaya.
- Menyediakan generator Petatah-Petitih dan Pasambahan.
- Memperkenalkan pendekatan AI yang memperhatikan konteks dan autentisitas budaya.

### 3.2 Non-Goals (tidak termasuk MVP)
- Computer vision / image recognition benda budaya.
- Speech recognition.
- Aplikasi mobile native.
- Marketplace sanggar, social media.
- Sistem manajemen sekolah lengkap.
- Integrasi WhatsApp dan Google Calendar.
- Fine-tuning foundation model.
- Multi-agent orchestration yang kompleks.

---

## 4. User Persona

### Primary Persona: Guru BAM
**Karakteristik:** mengajar BAM atau Muatan Lokal Keminangkabauan; membutuhkan sumber materi yang mudah ditemukan; mengelola pembelajaran dan kegiatan budaya; membutuhkan dokumen kegiatan yang dapat diedit.

**Kebutuhan:** bertanya tentang materi budaya; memperoleh referensi relevan; membuat rencana kegiatan; menghasilkan naskah budaya; memeriksa hasil AI sebelum digunakan.

### Secondary Persona: Cultural Knowledge Validator
**Karakteristik:** guru senior, akademisi, atau praktisi budaya yang memahami konteks budaya Minangkabau.

**Kebutuhan:** memeriksa sumber; memberi status validasi; menandai informasi yang tidak tepat.

> MVP cukup menyediakan mekanisme metadata validasi dan data awal yang dikurasi. Portal validator lengkap bukan prioritas.

---

## 5. System Architecture

### 5.1 Technology Stack

| Layer | Teknologi |
|---|---|
| Frontend | Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, React Hook Form, Zod, TanStack Query / native fetch |
| Backend | Laravel, Laravel Sanctum, REST API, PostgreSQL, Laravel migrations, API Resource / DTO |
| AI Service | Python 3.12+, FastAPI, Gemini API, Gemini Embedding API, PostgreSQL + pgvector, Pydantic, custom graph traversal, custom constraint validation engine |
| Infrastructure | PostgreSQL, Supabase Storage (jika diperlukan), Docker Compose, GitHub |

### 5.2 Service Architecture

- Frontend berkomunikasi **hanya** dengan Laravel API.
- Laravel adalah backend utama dan penghubung antara frontend, database aplikasi, dan AI service.
- AI Service menangani retrieval, generation, knowledge graph, dan constraint validation.

```
Request:  Frontend -> Laravel API -> AI Service -> PostgreSQL (knowledge schema) -> Gemini API
Response: Gemini / AI Service -> Laravel API -> Frontend
```

> Frontend tidak boleh mengakses Gemini API secara langsung.

### 5.3 Database Ownership

Satu instance PostgreSQL dengan dua schema terpisah:

| Schema | Owner | Tabel |
|---|---|---|
| `app` | Backend Engineer | users, events, event_plans, event_tasks, event_budgets, event_rundowns, generation_history |
| `knowledge` | AI Engineer | documents, document_chunks, cultural_entities, cultural_relationships, cultural_expressions, source_references, validation_records, embeddings |

- Pemisahan schema mencegah konflik migrasi.
- Backend Engineer tidak mengubah schema `knowledge` tanpa koordinasi dengan AI Engineer, dan sebaliknya.

---

## 6. Core Feature Specifications

### FEATURE A: AI BAM Knowledge & Event Assistant

#### 6.1 Knowledge Assistant

**User Flow**
1. Guru membuka halaman AI Assistant.
2. Guru mengetik pertanyaan.
3. Frontend mengirim pertanyaan ke Laravel.
4. Laravel memvalidasi request.
5. Laravel meneruskan request ke AI Service.
6. AI Service melakukan intent classification.
7. AI Service melakukan retrieval dari knowledge base.
8. Graph traversal mengambil hubungan budaya yang relevan.
9. Gemini menghasilkan jawaban.
10. AI Service mengembalikan jawaban beserta sumber.
11. Laravel meneruskan hasil ke frontend.
12. Frontend menampilkan jawaban, sumber, dan metadata.

**Functional Requirements**
- Input pertanyaan menggunakan bahasa Indonesia.
- AI memahami istilah Minangkabau yang tersedia dalam knowledge base.
- Jawaban harus berdasarkan dokumen yang ditemukan.
- Jawaban menampilkan judul sumber dan halaman jika tersedia.
- Sistem dapat menyatakan informasi tidak ditemukan.
- Sistem tidak boleh mengarang sumber.
- Sistem dapat membedakan informasi tervalidasi dan belum tervalidasi.

**Contoh** — Input: *"Apa filosofi Makan Bajamba dalam budaya Minangkabau?"*
Expected output: penjelasan tradisi, nilai budaya terkait, konteks penerapan, referensi dokumen, halaman sumber, status validasi.

#### 6.2 Cultural Event Planner

Event Planner adalah kemampuan khusus dalam AI BAM Knowledge & Event Assistant, bukan aplikasi terpisah.

**Input Form**

| Wajib | Opsional |
|---|---|
| Event name/type | School name |
| Education level / class | Event date |
| Number of participants | Location |
| Available budget | Available equipment |
| Event duration | Additional requirements |
| Event objective | |

**Workflow**
1. Extract user requirements.
2. Identify event category.
3. Retrieve relevant BAM knowledge.
4. Retrieve related cultural entities and relationships.
5. Identify relevant curriculum references.
6. Generate event plan using Gemini.
7. Validate generated output.
8. Calculate budget totals.
9. Validate schedule duration.
10. Validate student distribution.
11. Validate source references.
12. Return structured output.

**Expected Output**

- **A. Event Concept** — nama acara, deskripsi, tujuan, nilai budaya, target pembelajaran.
- **B. Curriculum Mapping** — jenjang, kelas/fase, topik terkait, hubungan dengan tujuan kegiatan, referensi kurikulum jika tersedia. *Sistem tidak boleh membuat klaim kurikulum resmi tanpa sumber.*
- **C. Event Rundown** — activity name, start time, end time, duration, person in charge, description.
- **D. Student Distribution** — group name, number of students, assigned responsibility, required equipment. *Jumlah seluruh anggota kelompok harus sama dengan jumlah peserta.*
- **E. Equipment and Logistics** — item name, quantity, estimated unit price, estimated subtotal, notes.
- **F. Budget** — item, quantity, unit cost, subtotal, total budget, remaining budget. *Total budget dihitung oleh sistem, bukan dipercaya dari jawaban LLM.*
- **G. Cultural Scripts** — opening, MC script, cultural introduction, Petatah-Petitih recommendation, closing. *Setiap ungkapan adat harus memiliki source metadata atau status unverified.*
- **H. Evaluation** — activity completion, student participation, cultural understanding, teacher notes, improvement suggestions.

**Constraint Validation (minimum)**

| # | Constraint | Aturan |
|---|---|---|
| 1 | Budget | Total estimated budget ≤ user budget |
| 2 | Time | Total event duration ≤ available event duration |
| 3 | Participant | Sum(student groups) == total participants |
| 4 | Curriculum | Curriculum mapping harus punya sumber atau ditandai sebagai saran |
| 5 | Cultural authenticity | Ungkapan tradisional harus punya verified source metadata atau ditandai unverified |
| 6 | Missing information | Jika constraint tidak dapat diverifikasi, hasil harus mengungkapkan keterbatasannya |

**Auto-Revision**
- Jika melanggar constraint, AI Service mengirim hasil + daftar error kembali ke tahap generation.
- Gemini diminta memperbaiki bagian yang melanggar; constraint engine memvalidasi ulang.
- **Maksimal dua kali auto-revision.** Jika tetap gagal, tampilkan warning dan minta guru menyesuaikan.
- Jangan membuat infinite retry.

### FEATURE B: Petatah-Petitih & Pasambahan Generator

#### 6.3 Petatah-Petitih Generator

- **Input:** context/situation, purpose, education level, desired language.
- **Output:** expression, Indonesian meaning, cultural interpretation, usage context, source, verification status.

**Generation Modes**
- **Mode 1 — Verified Expression:** mengambil ungkapan yang tersedia dan tervalidasi dalam database.
- **Mode 2 — Creative Expression:** menghasilkan ungkapan baru yang terinspirasi nilai budaya. Output wajib berlabel:
  > "AI-generated creative expression — not verified traditional Petatah-Petitih."

AI tidak boleh mengubah ungkapan kreatif menjadi klaim adat autentik.

#### 6.4 Pasambahan Generator

- **Input:** event context, purpose, speaker role, audience, desired length, language/dialect (jika didukung sumber).
- **Output:** draft opening, draft main script, draft closing, explanation, references, verification status.

Alua Pasambahan diperlakukan secara hati-hati: sistem hanya menyusun draft berdasarkan sumber yang tersedia dan memberi label bahwa urutan adat memerlukan pemeriksaan guru/praktisi.

---

## 7. Advanced AI Engine

### 7.1 Cultural Constraint-Aware GraphRAG
Komponen diferensiasi teknis utama. Pipeline:
1. Document ingestion
2. Text extraction
3. Text chunking
4. Embedding generation
5. Vector indexing
6. Entity extraction
7. Relationship extraction
8. Graph storage
9. Hybrid retrieval
10. Context synthesis
11. Structured generation
12. Constraint validation

### 7.2 Cultural Knowledge Graph
- **Entity examples:** Makan Bajamba, Tari Pasambahan, Alua Pasambahan, Petatah-Petitih, Adat, Nilai budaya, Materi BAM, Sumber dokumen, Praktisi budaya.
- **Relationship examples:** `HAS_CULTURAL_VALUE`, `RELATED_TO`, `HAS_MEANING`, `SUPPORTED_BY`, `APPLIED_IN`, `CAN_BE_TAUGHT_THROUGH`, `VALIDATED_BY`.
- **Metadata wajib setiap relationship:** `source_id`, `confidence`, `verification_status`, `region`, `notes`.

> Jangan otomatis menyimpan relasi hasil generasi AI sebagai fakta terverifikasi.

### 7.3 Retrieval Strategy (hybrid)
- **A. Vector search** — semantic similarity.
- **B. Keyword search** — istilah dan kata spesifik.
- **C. Graph traversal** — menelusuri relasi dari entitas yang ditemukan.
- **D. Context ranking** — menggabungkan hasil berdasarkan relevansi dan kualitas sumber.

Hasil akhir diberikan kepada Gemini sebagai context.

### 7.4 Constraint Engine
Constraint engine **bukan LLM**. Gunakan kode deterministik untuk: budget calculation, participant distribution, duration calculation, required field checking, source verification status, structured output validation.

LLM memahami dan menghasilkan rencana; constraint engine memeriksa hasilnya.

### 7.5 AI Evaluation
Test dataset awal 30–50 pertanyaan yang jawabannya diperiksa manual.

**Metrics:** retrieval relevance, citation accuracy, answer groundedness, cultural correctness (berdasarkan validator), constraint pass rate, event plan completeness.

**Target internal MVP:**
- Citation accuracy ≥ 90% pada dataset uji yang memiliki sumber.
- Participant distribution pass rate = 100%.
- Budget calculation accuracy = 100%.
- Schedule duration validation = 100%.
- Unsupported cultural expressions diberi label yang benar.

> Target tersebut adalah acceptance target internal, bukan klaim hasil yang sudah tercapai.

---

## 8. API Contract

Semua endpoint business berada di Laravel. Detail lengkap di `docs/API-CONTRACT.md` dan `packages/api-contracts/openapi.yaml`.

### 8.1 Authentication
```
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/logout
GET  /api/v1/me
```

### 8.2 Knowledge Assistant — `POST /api/v1/assistant/query`
```json
// Request
{ "question": "Apa filosofi Makan Bajamba?" }

// Response
{
  "success": true,
  "data": {
    "answer": "...",
    "sources": [
      { "document_title": "...", "page": 10, "verification_status": "verified" }
    ],
    "related_entities": [],
    "confidence_label": "source_supported"
  }
}
```

### 8.3 Event Planner — `POST /api/v1/events/generate`
```json
// Request
{
  "event_type": "Makan Bajamba",
  "education_level": "SD",
  "class": "V",
  "participants": 90,
  "duration_minutes": 180,
  "budget": 2000000,
  "objective": "Mengenalkan tradisi dan nilai kebersamaan"
}

// Response
{
  "success": true,
  "data": {
    "event_concept": {},
    "curriculum_mapping": [],
    "rundown": [],
    "student_groups": [],
    "equipment": [],
    "budget": {},
    "cultural_scripts": [],
    "evaluation": {},
    "validation": { "passed": true, "warnings": [] }
  }
}
```

### 8.4 Expression Generator — `POST /api/v1/expressions/generate`
```json
// Request
{ "type": "petatah_petitih", "context": "kebersamaan", "mode": "verified" }

// Response
{
  "success": true,
  "data": { "expressions": [], "sources": [], "verification_status": "verified" }
}
```

### 8.5 AI Service Internal API (Laravel → FastAPI)
```
POST /internal/v1/query
POST /internal/v1/events/generate
POST /internal/v1/expressions/generate
GET  /internal/v1/health
```
- Dilindungi service token / API key.
- Frontend tidak boleh memanggil internal AI service secara langsung.

### 8.6 Standard Error Format
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Budget must be greater than zero",
    "details": {}
  }
}
```

| Status | Arti |
|---|---|
| 200 | Success |
| 201 | Created |
| 400 | Invalid request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not found |
| 422 | Validation error |
| 429 | Rate limit |
| 500 | Server error |
| 503 | AI service unavailable |

---

## 9. Frontend Requirements

### 9.1 Pages
`/login`, `/register`, `/dashboard`, `/assistant`, `/assistant/event-planner`, `/generator`, `/history`, `/settings`

### 9.2 Dashboard
Welcome section, quick actions, recent activity, quick access ke BAM Assistant dan Petatah-Petitih Generator. **Jangan membuat dashboard penuh statistik palsu.**

### 9.3 Assistant Page
Chat interface, message history, loading state, error state, source citation card, related knowledge, suggested follow-up questions.

### 9.4 Event Planner Page
Structured input form, loading/progress state, event plan result, rundown table, group assignment, budget table, cultural references, validation warnings, export document action.

### 9.5 Generator Page
Generator mode selection, context input, output card, meaning & interpretation, source metadata, verification status, copy action.

### 9.6 UI/UX Direction
- Modern educational SaaS; professional and clean.
- Typography: **Poppins**.
- Minimal visual decoration; hindari gradient berlebihan dan glassmorphism.
- Tanpa emoji yang tidak perlu; gunakan ikon yang bermakna.
- Hierarki kuat dan tabel yang mudah dibaca.
- Responsif desktop & mobile; komponen reusable.
- Skeleton loading, empty states, dan error states.
- **Jangan terlihat seperti template chatbot AI generik.**

> **Design intake:** Sebelum mengimplementasikan halaman/komponen UI baru, Frontend Engineer (atau Claude Code) wajib meminta desain atau inspirasi desain (Figma, screenshot, URL referensi, moodboard). Lihat `apps/web/CLAUDE.md`.

---

## 10. Git Strategy & Team Division

Tim terdiri dari tiga engineer yang harus bisa bekerja paralel sejak hari pertama. Detail aturan Git ada di `docs/CONTRIBUTING.md`.

### 10.1 Role Division

**PERSON 1 — FRONTEND ENGINEER** (`apps/web`)
- Ownership: Next.js, UI/UX implementation, API integration, form validation, dashboard, assistant interface, event result rendering, generator interface.
- Tanggung jawab: setup Next.js, reusable UI components, halaman auth, dashboard, chat UI, event planner form, render hasil event terstruktur, integrasi endpoint Laravel, loading/error states, export interaction.
- Tidak memiliki: migrasi DB bisnis, prompt Gemini, Knowledge Graph, retrieval pipeline.

**PERSON 2 — BACKEND ENGINEER** (`apps/api`)
- Ownership: Laravel, authentication, application database, REST API, business logic, event storage, integrasi AI Service.
- Tanggung jawab: setup Laravel, konfigurasi PostgreSQL, auth, schema `app`, endpoint API, request validation, event persistence, integrasi FastAPI, error & API responses, event history.
- Tidak memiliki: Frontend UI, embedding, graph retrieval, prompt engineering Gemini.

**PERSON 3 — AI/LLM ENGINEER** (`apps/ai-service`)
- Ownership: FastAPI, Gemini API, embeddings, RAG, Knowledge Graph, Constraint Engine, AI evaluation.
- Tanggung jawab: setup AI service, konfigurasi Gemini, document ingestion, chunking, embeddings, pgvector retrieval, desain schema knowledge graph, graph traversal, context-aware generation, event planning output, expression generator, constraint validation, evaluation dataset.
- Tidak memiliki: Next.js UI, Laravel authentication, Laravel business database.

### 10.2 Independent Work Boundaries

| Area | FE | BE | AI |
|---|---|---|---|
| UI | Owner | - | - |
| API contract | Consumer | Owner | Internal consumer/provider |
| Auth | Consumer | Owner | - |
| App DB | - | Owner | - |
| Knowledge DB | - | - | Owner |
| Gemini | - | - | Owner |
| GraphRAG | - | - | Owner |
| Event storage | Consumer | Owner | - |
| Event generation | Consumer | Gateway | Owner |
| Constraint engine | - | - | Owner |

Backend berperan sebagai integration gateway.

### 10.3 Monorepo Structure
```
pasambahan-ai/
├── apps/
│   ├── web/            # Person 1 — Next.js
│   ├── api/            # Person 2 — Laravel
│   └── ai-service/     # Person 3 — FastAPI
├── packages/
│   └── api-contracts/
│       ├── openapi.yaml
│       └── schemas/
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── API-CONTRACT.md
│   ├── DATABASE.md
│   ├── AI-EVALUATION.md
│   └── CONTRIBUTING.md
├── infra/
│   └── docker-compose.yml
├── .github/workflows/
├── .claude/            # Konfigurasi & skills Claude Code
├── .env.example
├── .gitignore
└── README.md
```

### 10.4 Branch Strategy
- Main branches: `main`, `develop`.
- Feature: `feat/fe-*`, `feat/be-*`, `feat/ai-*`. Bug: `fix/...`. Docs: `docs/...`.
- Branch pertama: `feat/fe-foundation`, `feat/be-foundation`, `feat/ai-foundation`.

Rules:
1. Never work directly on `main`.
2. Setiap task punya branch sendiri.
3. Pull request menuju `develop`.
4. Minimal satu teammate me-review setiap PR.
5. Never force-push shared branches.
6. Commit kecil dan deskriptif.
7. Never commit `.env` atau API key.
8. Jangan merge kode yang mematahkan kontrak yang disepakati.
9. **Commit, push, dan PR dilakukan oleh engineer manusia, bukan Claude Code** (lihat `CLAUDE.md`).

Commit convention:
```
feat(fe): implement assistant chat interface
feat(be): add event generation endpoint
feat(ai): implement cultural graph retrieval
fix(be): handle AI service timeout
docs: update API contract
refactor(ai): separate retrieval and generation
```

### 10.5 Parallel Development Contract
Sebelum implementasi, buat dan bekukan: API contract, request/response schemas, database ownership, shared naming conventions, error response format.

- Frontend memakai mock JSON sebelum backend siap.
- Backend memakai mocked AI service sebelum LLM siap.
- AI Engineer menguji endpoint via Swagger/Postman/curl tanpa menunggu frontend.

---

## 11. Development Milestones (7-day sprint)

| Hari | All | FE | BE | AI |
|---|---|---|---|---|
| 1 — Foundation | Repo, monorepo, Docker Compose, env, API contract, branch setup | Next.js setup, design system, layout & navigation | Laravel setup, PostgreSQL, auth skeleton | FastAPI setup, koneksi Gemini, draft knowledge schema |
| 2 — Independent Core | | Dashboard, assistant UI, event planner form | Auth, event endpoints, AI gateway skeleton | Ingestion, chunking, embedding, initial vector search |
| 3 — Integration | | API client, chat integration, event result rendering | Integrasi FastAPI, request validation, standardized responses | Graph entity & relationship model, graph traversal |
| 4 — Advanced AI | | Generator UI, citation cards, validation warnings | Event persistence, history endpoints | GraphRAG retrieval, context-aware generation, Petatah-Petitih generator |
| 5 — Event Planning | | Event planner output, budget/rundown tables, export | Event generation endpoint lengkap, simpan event | Event generation, structured output, constraint engine |
| 6 — Testing | | Responsive testing, error/loading state, UI refinement | API integration & auth testing | Retrieval evaluation, constraint tests, cultural source verification |
| 7 — Finalization | E2E testing, bug fixing, demo data, README, architecture diagram, pitch | | | |

> Jangan menambah fitur besar di hari terakhir.

---

## 12. Acceptance Criteria

**Frontend**
- [ ] Users can access authentication.
- [ ] Dashboard renders correctly.
- [ ] User can ask BAM questions.
- [ ] Sources are displayed.
- [ ] User can generate and view event plan sections.
- [ ] User can generate Petatah-Petitih/Pasambahan.
- [ ] Loading and error states work.

**Backend**
- [ ] Authentication works.
- [ ] API validates user input.
- [ ] API communicates with AI service.
- [ ] API stores event history.
- [ ] API returns standardized errors.
- [ ] Internal AI requests are protected.

**AI**
- [ ] Knowledge retrieval works.
- [ ] Graph retrieval returns related context.
- [ ] Answers include real source references.
- [ ] Event output follows the agreed JSON schema.
- [ ] Budget, participant distribution, and schedule duration are validated.
- [ ] Unverified expressions are labelled.
- [ ] Missing sources are disclosed.

**Integration**
- [ ] Frontend does not call Gemini directly.
- [ ] Laravel communicates with FastAPI.
- [ ] All services run locally.
- [ ] Shared API contracts are consistent.
- [ ] End-to-end demo works without manual database manipulation.

---

## 13. Hackathon Judging Alignment

Produk harus menunjukkan lebih dari sekadar chatbot AI.

| Dimensi | Bobot | Bukti demo |
|---|---|---|
| Problem relevance & impact | 25% | Contoh kebutuhan guru dan sumber BAM |
| Technical implementation | 25% | Graph retrieval, pgvector, Gemini structured output, validasi deterministik |
| Innovation | 20% | Relasi budaya + provenance |
| UX & usability | 15% | Guru dapat menyelesaikan satu workflow, sitasi jelas, label verifikasi jelas |
| Completeness & presentation | 15% | Hasil dapat disimpan dan diperiksa, demo end-to-end |

> Bobot persiapan internal, bukan rubrik resmi penyelenggara. Ganti dengan rubrik resmi saat tersedia.

Jangan hanya menampilkan diagram arsitektur. Tunjukkan graph retrieval yang benar-benar berjalan, sumber yang ditemukan, dan satu constraint yang sengaja dibuat gagal lalu diperbaiki.

---

## 14. Demo Scenario

**Main demo** — guru bertanya:
> "Saya ingin membuat kegiatan Makan Bajamba untuk 90 siswa kelas V SD, durasi 3 jam, dengan anggaran Rp2.000.000."

Sistem harus:
1. Memahami request.
2. Mengambil pengetahuan BAM.
3. Mengambil relasi budaya yang relevan.
4. Membuat curriculum mapping.
5. Membuat event concept.
6. Membuat rundown.
7. Membagi 90 siswa.
8. Membuat daftar perlengkapan.
9. Menghitung anggaran.
10. Membuat naskah budaya yang relevan.
11. Memvalidasi hasil.
12. Menampilkan sumber.
13. Memungkinkan guru menyimpan hasil.

**Invalid scenario** — beri anggaran tidak cukup atau durasi mustahil; tunjukkan constraint engine mendeteksi masalah. Ini membuktikan Pasambahan AI tidak sekadar menghasilkan teks, tetapi memeriksa apakah rencana dapat digunakan.

---

## 15. Security & Reliability

- API key di environment variables; jangan pernah ekspos Gemini API key ke browser.
- Lindungi internal AI endpoints.
- Validasi file upload, batasi ukuran, batasi tipe dokumen.
- Validasi semua input user; rate limiting; timeout untuk AI request.
- Tangani error Gemini API; jangan log credential.
- Konten hasil generasi diberi label sebagai AI output.

**Source authenticity**
- Jangan mengarang referensi atau nomor halaman.
- Jangan mengklaim validasi budaya tanpa validator nyata.
- Simpan provenance metadata.
- Ungkapkan jika retrieval tidak memiliki bukti yang cukup.

---

## 16. Future Development (bukan MVP)

Cultural Knowledge Contributor Portal, Cultural Expert Validation Workflow, expanded regional cultural graph, voice-based BAM learning, dialect-aware speech interaction, integrasi Google Docs & Calendar, school archive, teacher collaboration, advanced GraphRAG, cross-region cultural knowledge mapping.

---

## 17. Final Product Definition

Pasambahan AI adalah cultural intelligence platform untuk pendidikan Minangkabau yang menggabungkan:
- BAM Knowledge Assistant
- Cultural Event Planner
- Petatah-Petitih & Pasambahan Generator
- Cultural Constraint-Aware GraphRAG

Nilai inti produk bukan sekadar menghasilkan jawaban AI, melainkan **mengubah pengetahuan budaya menjadi kegiatan pendidikan yang actionable, berbasis sumber, dan sadar konteks**, sambil menjaga pembedaan antara pengetahuan tradisional terverifikasi dan konten hasil AI.

**Prioritas hackathon:** satu demo Makan Bajamba yang utuh, akurat secara sumber, dan lolos validasi teknis. Lebih baik satu workflow benar-benar bekerja daripada banyak fitur yang belum terintegrasi.
