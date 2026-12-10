# Arsitektur Sistem & 4 Pilar Agen AI — Tim `prikitiw`
**Penanggung Jawab:** Aldiansyah Fayruz (*AI & System Architect + Official Lead*)  
**Target Penggunaan:** Referensi implementasi tim & bahan baku **Bab D (Rancangan Teknis)** Proposal Teknis Tech League 2026.

---

## 1. Pemetaan 4 Pilar Wajib Agen AI ke Komponen Kode

| Pilar Wajib (Bobot 25% Preliminary) | Komponen Kode (`packages/agent-core/`) | Mekanisme Nyata |
| :--- | :--- | :--- |
| **1. Beyond Text Generation** | `src/toolRegistry.js` + `src/orchestrator.js` | Agen memicu komputasi terstruktur (kalkulasi, validasi argumen, baca/tulis DB, pembuatan artefak, dan panggilan *webhook*), bukan sekadar menjawab teks. |
| **2. Reasoning & Task Decomposition** | `src/planner.js` (`GeminiPlannerAdapter`, `RuleBasedFallbackPlanner`) | Instruksi tingkat tinggi dipecah menjadi daftar sub-tugas terurut (`steps[]`) beserta `rationale` dan pemetaan tool dari katalog resmi. |
| **3. Tool Calling / Action Execution** | `src/toolRegistry.js` | Setiap tool memiliki `riskLevel` (`LOW`, `MEDIUM`, `HIGH`), `requiredArgs`, pengukuran durasi eksekusi, dan output JSON terstruktur. |
| **4. Human-in-the-Loop (Approval Gate)** | `src/approvalGate.js` + `src/orchestrator.js` | Eksekusi otomatis **berhenti** sebelum tool `HIGH` risk dijalankan. Manusia wajib memilih **Approve**, **Approve + Edit Parameter**, atau **Reject**, dan semua keputusan dicatat di *append-only audit log*. |

---

## 2. Diagram Arsitektur Sistem

```mermaid
flowchart LR
    U["Pengguna / Staf Operasional"] -->|"Instruksi & Keputusan HITL"| W["apps/web (Frontend UI - Nafisah)"]
    W -->|"REST API"| A["apps/api (Backend & DB - khal)"]
    A -->|"startRun / resumeAfterDecision"| O["packages/agent-core (AgentOrchestrator - Aldiansyah)"]
    O -->|"Task Decomposition"| P["Planner (Gemini API + Deterministic Fallback)"]
    O -->|"Action Execution"| TR["ToolRegistry (LOW / MEDIUM / HIGH Tools)"]
    O -->|"Checkpoint Gate"| AG["ApprovalGate (Pending -> Approved / Rejected)"]
    TR -->|"Internal DB / File"| DB[("Database & Audit Log")]
    TR -->|"HIGH Risk (After Approval)"| WH["External API / Mock Webhook Receiver"]
```

---

## 3. Sequence Diagram Alur Eksekusi & Human-in-the-Loop

```mermaid
sequenceDiagram
    actor User as Manusia (Reviewer)
    participant Web as Frontend (apps/web)
    participant API as Backend API (apps/api)
    participant Orch as AgentOrchestrator
    participant Plan as Planner (Gemini/Fallback)
    participant Tool as ToolRegistry
    participant Gate as ApprovalGate

    User->>Web: Kirim goal & data input
    Web->>API: POST /api/agent/runs
    API->>Orch: startRun({ goal, context })
    Orch->>Plan: plan({ goal, availableTools })
    Plan-->>Orch: steps[1..N] + reasoning
    Orch->>Tool: Eksekusi step LOW/MEDIUM
    Tool-->>Orch: Output terstruktur

    Note over Orch,Gate: Deteksi step berikutnya berisiko HIGH
    Orch->>Gate: createCheckpoint(proposedArgs, impactSummary)
    Gate-->>Orch: approvalId (PENDING)
    Orch-->>API: status = AWAITING_APPROVAL
    API-->>Web: Tampilkan Modal Approval Gate

    alt Manusia Memilih APPROVE (opsional edit parameter)
        User->>Web: Klik Approve / Edit Args
        Web->>API: POST /api/agent/approvals/:id/decision
        API->>Orch: resumeAfterDecision(APPROVE, editedArgs)
        Orch->>Gate: decide(approvalId, APPROVE)
        Orch->>Tool: Eksekusi step HIGH dengan finalArgs
        Tool-->>Orch: Hasil eksekusi + Audit Log
        Orch-->>Web: status = COMPLETED
    else Manusia Memilih REJECT
        User->>Web: Klik Reject + alasan
        Web->>API: POST /api/agent/approvals/:id/decision
        API->>Orch: resumeAfterDecision(REJECT)
        Orch->>Gate: decide(approvalId, REJECT)
        Note over Orch,Tool: Tool HIGH diblokir permanen
        Orch-->>Web: status = REJECTED + Audit Log
    end
```

---

## 4. State Machine `RunStatus`

```mermaid
stateDiagram-v2
    [*] --> PLANNING
    PLANNING --> EXECUTING: Plan valid
    PLANNING --> FAILED: Plan error
    EXECUTING --> AWAITING_APPROVAL: Tool HIGH terdeteksi
    EXECUTING --> COMPLETED: Semua step selesai
    EXECUTING --> FAILED: Tool error / argumen invalid
    AWAITING_APPROVAL --> EXECUTING: Manusia APPROVE
    AWAITING_APPROVAL --> REJECTED: Manusia REJECT
```

---

## 5. Kebijakan Ketahanan Demo & Keamanan
1. **Deterministic Fallback:** `GeminiPlannerAdapter` otomatis beralih ke `RuleBasedFallbackPlanner` jika `GEMINI_API_KEY` kosong atau jaringan gagal, sehingga alur video demo 1-*take* dan pengujian juri tidak pernah gagal karena kuota API.
2. **Anti-Replay Approval Gate:** Setiap `approvalId` hanya bisa diputuskan satu kali (`PENDING` → `APPROVED`/`REJECTED`). Percobaan *double-submit* langsung ditolak.
3. **Synthetic / Open Data Only:** Seluruh data pengujian wajib sintetis atau berasal dari *open data* berlisensi resmi.
