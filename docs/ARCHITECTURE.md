# Arsitektur Sistem `RekonGuard` & 4 Pilar Agen AI — Tim `prikitiw`
**Produk Terkunci:** **`RekonGuard`** — *Agen Auditor Rekonsiliasi & Sengketa Dana Omnichannel Seller*  
**Penanggung Jawab:** Aldiansyah Fayruz (*AI & System Architect + Official Lead*)  
**Target Penggunaan:** Referensi implementasi tim & bahan baku **Bab D (Rancangan Teknis)** Proposal Teknis Tech League 2026.

---

## 1. Pemetaan 4 Pilar Wajib Agen AI ke Komponen Kode `RekonGuard`

| Pilar Wajib (Bobot 25% Preliminary) | Komponen Kode (`packages/agent-core/`) | Mekanisme Nyata pada `RekonGuard` |
| :--- | :--- | :--- |
| **1. Beyond Text Generation** | `csvParser.js`, `reconciliationEngine.js`, `pdfGenerator.js`, `rekonTools.js` | Agen mem-parsing 2 CSV ekspor *marketplace*, menghitung selisih rupiah & SLA 14 hari secara deterministik, menyusun jurnal penyesuaian akuntansi berimbang (`Debit === Credit`), menerbitkan **PDF 1.4 Paket Banding**, dan mengirim *webhook* tiket. |
| **2. Reasoning & Task Decomposition** | `src/planner.js` (`createRekonGuardFallbackPlanner`, `GeminiPlannerAdapter`) | Memecah instruksi *"Audit minggu W49"* menjadi 5 sub-tugas berantai (`parse_and_map_csv` → `reconcile_orders_and_settlement` → `prioritize_sla_disputes` → `generate_dispute_package` → `commit_dispute_and_journal`). |
| **3. Tool Calling / Action Execution** | `src/toolRegistry.js` + `src/domain/reconcile/rekonTools.js` | 5 *Domain Tools* terklasifikasi risiko (`LOW`, `MEDIUM`, `HIGH`) dengan validasi argumen wajib dan *runtime* pengukuran durasi. |
| **4. Human-in-the-Loop (Physical-Truth Gate)** | `src/approvalGate.js` + `src/orchestrator.js` | Eksekusi otomatis **berhenti** sebelum `commit_dispute_and_journal` (`HIGH`). Manusia memverifikasi kebenaran fisik paket retur di rak gudang (*Physical-Digital Gap*), mengecualikan retur yang sudah tiba (`excludedOrderIds`), menyunting nominal klaim (`editedAmounts`), lalu memilih **Approve** atau **Reject**. |

---

## 2. Diagram Arsitektur Sistem `RekonGuard`

```mermaid
flowchart LR
    U["Admin Keuangan / Pemilik Toko"] -->|"Upload 2 CSV / 1-Click Sample + Keputusan HITL"| W["apps/web (Next.js / React UI - Nafisah)"]
    W -->|"REST API"| A["apps/api (Backend & DB - khal)"]
    A -->|"createRekonGuardOrchestrator"| O["packages/agent-core (Aldiansyah)"]
    O -->|"Task Decomposition"| P["GeminiPlannerAdapter + Deterministic Fallback"]
    O -->|"Tool 1-4 (LOW/MEDIUM)"| R["csvParser + reconciliationEngine + pdfGenerator"]
    O -->|"Tool 5 (HIGH) Pause"| AG["ApprovalGate (Physical-Truth Check & Edit Nominal)"]
    AG -->|"After APPROVE"| DB[("PostgreSQL/SQLite: Ledger, Journals, Audit Logs")]
    AG -->|"After APPROVE"| WH["Mock / Real Webhook & Telegram/Email Dispatch"]
```

---

## 3. Skema Database Minimum untuk `apps/api` (Panduan khal)

| Tabel | Kolom Kunci | Kegunaan |
| :--- | :--- | :--- |
| `reconciliation_batches` | `id`, `store_name`, `audit_period`, `total_orders`, `total_anomalies`, `total_loss_rp`, `status`, `created_at` | Menyimpan ringkasan setiap sesi audit 2 CSV |
| `anomalies` | `id`, `batch_id`, `order_id`, `tracking_number`, `type`, `claim_amount`, `sla_deadline`, `urgency`, `requires_physical_check` | Menyimpan 4 jenis anomali hasil `reconciliationEngine` |
| `approval_checkpoints` | `approval_id`, `run_id`, `step_id`, `proposed_args_json`, `final_args_json`, `status`, `actor`, `note`, `decided_at` | Menyimpan status tiket *Approval Gate* (anti-replay) |
| `dispute_cases` | `id`, `ticket_id`, `batch_id`, `order_id`, `type`, `claim_amount`, `physical_verification_note`, `committed_at` | *Dispute Receivable Ledger* setelah disetujui manusia |
| `adjustment_journals` | `journal_id`, `ticket_id`, `debit_account`, `credit_account`, `amount_rp`, `posted_by`, `posted_at` | Jurnal penyesuaian akuntansi berimbang |
| `audit_logs` | `id`, `run_id`, `seq`, `event_type`, `details_json`, `timestamp` | *Immutable append-only audit log* |

---

## 4. Kebijakan Ketahanan Demo & Keamanan
1. **0% Halusinasi Matematika:** Seluruh penjumlahan rupiah dan hitung mundur SLA 14 hari dijalankan di `reconciliationEngine.js` (JS deterministik), bukan oleh LLM.
2. **Adaptive CSV Mapping:** `csvParser.js` mendukung kamus sinonim header Shopee & TikTok Shop, plus opsi *LLM column mapper* (1× panggilan per file) bila format kolom berubah.
3. **100% Data Sintetis:** Dataset demo 180 resi di `packages/agent-core/data/sample-week-w49/` adalah data sintetis deterministik.
