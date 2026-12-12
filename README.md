# RekonGuard (`prikitiw`) — Tech League 2026 (GDGoC IPB University)

## 1. Project Header
- **Nama Produk:** **`RekonGuard`** — *Agen Auditor Rekonsiliasi & Sengketa Dana Omnichannel Seller*
- **Nama Tim:** `prikitiw`
- **Kompetisi:** Tech League 2026 — Cabang *Software Development* (GDGoC IPB University)
- **Tema:** *"Agentic Era: Human-AI Collaboration in the Digital Economy"*
- **Status Saat Ini:** `Domain Core, 5 Agent Tools, PDF Generator & 180-Order Dataset Ready` *(menuju integrasi API & Web)*
- **Anggota Tim:**
  - **Aldiansyah Fayruz** *(Kapten)* — AI & System Architect + Official Lead
  - **khal** — Backend, API & DevOps Engineer
  - **Nafisah Isbarsani** — Frontend & UI/UX Designer
  - **Khadijah Passa Alkhansa** — Product Manager, Technical Writer & Demo Lead

---

## 2. Key Features
Fondasi sistem dibangun langsung di atas **4 Pilar Wajib Agen AI** pada `packages/agent-core/`:
1. **Beyond Text Generation:** Agen tidak berhenti pada respons teks, melainkan mengeksekusi komputasi terstruktur, validasi argumen, pembacaan/penulisan data, dan pemicu *webhook*.
2. **Reasoning & Task Decomposition:** `GeminiPlannerAdapter` (dengan `RuleBasedFallbackPlanner` deterministik untuk ketahanan demo) memecah instruksi tingkat tinggi menjadi sub-tugas terurut (*step-by-step plan*) beserta rasionalnya.
3. **Tool Calling / Action Execution:** `ToolRegistry` mengelola pendaftaran tool, level risiko (`LOW`, `MEDIUM`, `HIGH`), validasi argumen wajib, dan eksekusi terukur.
4. **Human-in-the-Loop (Approval Gate):** `ApprovalGate` dan `AgentOrchestrator` menghentikan eksekusi secara otomatis sebelum aksi berisiko tinggi (`HIGH`) dijalankan permanen. Manusia dapat memilih **Approve**, **Approve with Edited Arguments**, atau **Reject**, dan setiap keputusan tercatat di *immutable append-only audit log*.

---

## 3. Tech Stack
- **Full-Stack Web & API Terpadu (`apps/web/`):** Next.js 15 (App Router, TypeScript), Tailwind CSS v4 (Design System *Warm Earth Fintech* di [`design-system/MASTER.md`](./design-system/MASTER.md)), Lucide Icons, Zod, Drizzle ORM + PostgreSQL (Neon/Supabase berindeks, dengan fallback *in-memory demo mode* otomatis bila `DATABASE_URL` kosong), REST API v1 terstruktur (`/api/v1/*`) — **1 deploy di Vercel**.
- **Agent Core (`packages/agent-core/`):** Node.js 24 ESM (nol dependensi eksternal), Gemini `generateContent` REST Adapter + Deterministic Fallback Planner, Pure JS PDF 1.4 Generator, `node:test` runner.
- **Arsitektur & Dokumentasi (`docs/`):** Mermaid Architecture, Team Workflow, Submission Checklist, AI & License Log, Ideation Dossier, serta Panduan Wawancara & Google Form ([`docs/RESEARCH_AND_GFORM.md`](./docs/RESEARCH_AND_GFORM.md)).

---

## 4. System Prerequisites
- **Node.js:** `>= 20.0.0` (teruji pada `v24.20.0`)
- **npm:** `>= 10.0.0` (teruji pada `11.19.0`)
- **Git:** versi terbaru untuk alur kerja kolaborasi cabang (`main`, `dev`, `feat/*`)

---

## 5. Environment Variables
Salin `.env.example` menjadi `.env` sebelum menjalankan layanan penuh.

| Variabel | Wajib | Nilai Contoh | Keterangan |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | Tidak | `development` | Lingkungan eksekusi aplikasi |
| `APP_PORT` | Tidak | `3000` | Port server *frontend* |
| `API_PORT` | Tidak | `4000` | Port server *backend* API |
| `DATABASE_URL` | Ya (saat API aktif) | `postgresql://...` | String koneksi basis data |
| `AI_PROVIDER` | Tidak | `gemini` | Penyedia model penalaran agen |
| `GEMINI_API_KEY` | Opsional* | `AIza...` | Kunci API Gemini (*fallback* aktif jika kosong) |
| `GEMINI_MODEL` | Tidak | `gemini-2.5-flash` | Model Gemini untuk *task decomposition* |
| `AGENT_OFFLINE_FALLBACK` | Tidak | `true` | Mengaktifkan *RuleBasedFallbackPlanner* saat luring/gagal |
| `WEBHOOK_DISPATCH_URL` | Tidak | `http://localhost:4000/api/webhooks/mock-receiver` | Target *webhook* untuk uji eksekusi aksi |
| `DEMO_MODE` | Tidak | `true` | Mode aman dengan data sintetis/*open data* |

*\*Catatan: Unit test `packages/agent-core` berjalan 100% luring tanpa `GEMINI_API_KEY`.*

---

## 6. Getting Started
```bash
# 1. Clone repositori
git clone https://github.com/FayruzAldi/prikitiw.git
cd prikitiw

# 2. Install seluruh dependensi monorepo
npm install

# 3. Siapkan environment variables (opsional jika pakai Demo Mode)
cp .env.example .env

# 4. Jalankan unit & integration test Agent Core (9/9 test)
npm test

# 5. Jalankan aplikasi web & API terpadu secara lokal (http://localhost:3100)
npm run dev
```

> **Panduan Deploy 1-Klik di Vercel:** Buat proyek Vercel baru dari repo `FayruzAldi/prikitiw`, atur **Root Directory** ke `apps/web` (atau biarkan monorepo otomatis mendeteksi `@prikitiw/web`), lalu tambahkan `DATABASE_URL` & `GEMINI_API_KEY` bila perlu. Tanpa `DATABASE_URL` pun aplikasi tetap berjalan 100% di *Demo Mode*.

---

## 7. Usage Example
Contoh penggunaan `AgentOrchestrator` untuk menjalankan alur multi-langkah dan berhenti di *Human-in-the-Loop Approval Gate*:

```javascript
import { readFileSync } from 'node:fs';
import { createRekonGuardOrchestrator } from './packages/agent-core/src/index.js';

const orderCsv = readFileSync('./packages/agent-core/data/sample-week-w49/order_report_shopee_w49.csv', 'utf8');
const settlementCsv = readFileSync('./packages/agent-core/data/sample-week-w49/settlement_report_shopee_w49.csv', 'utf8');

const { orchestrator, store } = createRekonGuardOrchestrator();

// 1. Mulai audit 180 resi -> berhenti otomatis di Physical-Truth Approval Gate
const paused = await orchestrator.startRun({
  goal: 'Audit rekonsiliasi minggu W49',
  context: { storeName: 'Langkah Lokal Bandung', auditPeriod: '1-7 Des 2026', orderCsv, settlementCsv },
});
// paused.status === 'AWAITING_APPROVAL' (20 anomali terdeteksi, 0 side-effect sebelum approval)

// 2. Manusia mengecualikan 1 retur yang sudah tiba di gudang, menyunting nominal, lalu APPROVE
const completed = await orchestrator.resumeAfterDecision({
  runId: paused.runId,
  approvalId: paused.pendingApproval.approvalId,
  decision: 'APPROVE',
  actor: 'Raka (Owner)',
  editedArgs: {
    excludedOrderIds: ['2612W49-RET-0161'],
    approvalNote: '1 retur ternyata baru tiba di gudang, 19 kasus lainnya valid diajukan.',
  },
});
// store.disputeLedger.length === 19, store.adjustmentJournals.length === 1, store.generatedPdfs.length === 1
```

---

## 8. Demo Credentials
Aplikasi dapat langsung diuji oleh Dewan Juri tanpa login menggunakan **4 skenario data contoh 1-klik** (`Toko Sepatu Bandung — 180 resi`, `Uji Cepat — 25 resi`, `TikTok Shop Format Inggris — 15 resi`, `Laporan Bersih — 10 resi`) maupun dengan mengunggah 2 file CSV dari folder `test-csv/`.

- **Live App URL:** `https://prikitiw-rekonguard.vercel.app`
- **Akses Demo:** Langsung buka URL di atas tanpa login (1-Klik Demo aktif penuh).

---

## 9. License & Acknowledgments
- **Lisensi Proyek:** [MIT License](./LICENSE)
- **Pengakuan & Deklarasi Alat:** Seluruh pustaka pihak ketiga, aset, dan penggunaan alat bantu AI dicatat secara transparan pada [`docs/AI_AND_LICENSE_LOG.md`](./docs/AI_AND_LICENSE_LOG.md) sesuai ketentuan Surat Pernyataan Orisinalitas Tech League 2026.
- **Penyelenggara:** GDGoC IPB University — Tech League 2026.
