# `apps/api` — Kontrak Backend, API & DevOps (khal)

Direktori ini menjadi ruang kerja **khal (Backend, API & DevOps Engineer)** untuk menyediakan server API, basis data, data sintetis/*open data*, dan integrasi ke `packages/agent-core`.

## Endpoint Minimum yang Dibutuhkan
Agar antarmuka (`apps/web`) dan inti agen (`packages/agent-core`) terhubung penuh:

| Method & Path | Fungsi | Terhubung ke `agent-core` |
| :--- | :--- | :--- |
| `POST /api/agent/runs` | Memulai eksekusi agen baru dari instruksi/input pengguna | `orchestrator.startRun({ goal, context, actor })` |
| `GET /api/agent/runs/:id` | Mengambil status run, daftar sub-tugas, output tool, & `auditLog` | `orchestrator.getRun(runId)` |
| `POST /api/agent/approvals/:id/decision` | Menerima keputusan manusia (`APPROVE` / `REJECT` + `editedArgs` + `note`) | `orchestrator.resumeAfterDecision(...)` |
| `POST /api/webhooks/mock-receiver` | Penerima *webhook* internal untuk membuktikan *tool calling* eksternal nyata saat demo | Dipanggil oleh tool `HIGH`/`MEDIUM` risk |
| `GET /api/health` | Pemeriksaan kesehatan layanan & status koneksi DB | Untuk monitoring *live deployment* |

## Aturan Data & Deployment
1. **Data Sintetis / Open Data:** Dilarang keras memakai data pribadi orang lain tanpa persetujuan tertulis. Siapkan skrip *seeding* data *dummy* yang realistis agar aplikasi bisa langsung diuji 1 klik.
2. **Akses Dewan Juri:** Sediakan *one-click demo login* atau *demo credentials* yang dicatat di `README.md` utama bagian 8.
3. **Ketersediaan Hosting:** Layanan harus aktif **minimal hingga 19 Januari 2027 pukul 23.59 WIB** (dan disarankan tetap aktif hingga **30 Januari 2027**).
