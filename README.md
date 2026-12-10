# prikitiw — Tech League 2026 (GDGoC IPB University)

## 1. Project Header
- **Nama Tim:** `prikitiw`
- **Kompetisi:** Tech League 2026 — Cabang *Software Development* (GDGoC IPB University)
- **Tema:** *"Agentic Era: Human-AI Collaboration in the Digital Economy"*
- **Status Saat Ini:** `Blueprint & 4-Pillar Agent Core Ready` *(nama produk & modul domain spesifik akan dikunci setelah finalisasi ide bersama tim)*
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
- **Agent Core (`packages/agent-core/`):** Node.js 24 ESM (nol dependensi eksternal), Gemini `generateContent` REST Adapter + Deterministic Fallback Planner, `node:test` runner.
- **Backend & Database (`apps/api/`):** *Slot siap diisi oleh Backend Engineer (khal)* — kontrak endpoint tersedia di [`apps/api/README.md`](./apps/api/README.md).
- **Frontend & UI/UX (`apps/web/`):** *Slot siap diisi oleh Frontend & UI/UX Designer (Nafisah)* — kontrak komponen HITL tersedia di [`apps/web/README.md`](./apps/web/README.md).
- **Arsitektur & Dokumentasi (`docs/`):** Mermaid Architecture, Team Workflow, Submission Checklist, AI & License Log, serta Ideation Dossier.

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

# 2. Siapkan environment variables (Windows PowerShell / Linux / macOS)
cp .env.example .env

# 3. Jalankan unit test Agent Core (4 Pilar Agen AI)
node --test packages/agent-core/tests/*.test.js
```

---

## 7. Usage Example
Contoh penggunaan `AgentOrchestrator` untuk menjalankan alur multi-langkah dan berhenti di *Human-in-the-Loop Approval Gate*:

```javascript
import {
  AgentOrchestrator,
  ApprovalGate,
  RuleBasedFallbackPlanner,
  ToolRegistry,
  RiskLevel,
} from './packages/agent-core/src/index.js';

const registry = new ToolRegistry();
registry.register({
  name: 'inspect_records',
  description: 'Membaca dan menganalisis data transaksi sintetis',
  riskLevel: RiskLevel.LOW,
  requiredArgs: ['batchId'],
  async execute({ batchId }) {
    return { batchId, anomaliesFound: 2 };
  },
});

registry.register({
  name: 'dispatch_external_action',
  description: 'Mengirim aksi eksternal berisiko tinggi (butuh persetujuan manusia)',
  riskLevel: RiskLevel.HIGH,
  requiredArgs: ['targetId', 'amount'],
  async execute({ targetId, amount }) {
    return { dispatched: true, targetId, amount };
  },
});

const planner = new RuleBasedFallbackPlanner(({ context }) => ({
  goalSummary: 'Audit batch dan kirim tindak lanjut',
  reasoning: 'Periksa anomali terlebih dahulu, lalu ajukan persetujuan sebelum eksekusi eksternal.',
  steps: [
    { id: 'step-1', title: 'Audit data', toolName: 'inspect_records', args: { batchId: context.batchId }, rationale: 'Mengumpulkan bukti awal' },
    { id: 'step-2', title: 'Kirim aksi eksternal', toolName: 'dispatch_external_action', args: { targetId: 'TX-01', amount: 150000 }, rationale: 'Tindak lanjut nominal temuan' },
  ],
}));

const orchestrator = new AgentOrchestrator({
  toolRegistry: registry,
  approvalGate: new ApprovalGate(),
  planner,
});

// 1. Mulai eksekusi -> berhenti otomatis sebelum step-2 (HIGH risk)
const paused = await orchestrator.startRun({ goal: 'Audit mingguan', context: { batchId: 'BATCH-01' } });
// paused.status === 'AWAITING_APPROVAL'

// 2. Manusia menyetujui (opsional: menyunting parameter) -> step-2 dieksekusi
const completed = await orchestrator.resumeAfterDecision({
  runId: paused.runId,
  approvalId: paused.pendingApproval.approvalId,
  decision: 'APPROVE',
  actor: 'Aldiansyah',
  editedArgs: { amount: 145000 },
  note: 'Nominal disesuaikan setelah cek bukti manual',
});
```

---

## 8. Demo Credentials
> **Status:** *Menunggu Live Deployment (`apps/web` & `apps/api`).*  
> Saat aplikasi sudah di-deploy, bagian ini wajib berisi tautan aktif serta akun demo (atau akses *one-click demo* tanpa login) untuk smoke test Dewan Juri hingga minimal **19 Januari 2027 pukul 23.59 WIB**.

- **Live App URL:** `TBD`
- **Demo Account Email:** `TBD`
- **Demo Account Password:** `TBD`

---

## 9. License & Acknowledgments
- **Lisensi Proyek:** [MIT License](./LICENSE)
- **Pengakuan & Deklarasi Alat:** Seluruh pustaka pihak ketiga, aset, dan penggunaan alat bantu AI dicatat secara transparan pada [`docs/AI_AND_LICENSE_LOG.md`](./docs/AI_AND_LICENSE_LOG.md) sesuai ketentuan Surat Pernyataan Orisinalitas Tech League 2026.
- **Penyelenggara:** GDGoC IPB University — Tech League 2026.
