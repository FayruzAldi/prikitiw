# `apps/web` — Aplikasi Full-Stack Terpadu `RekonGuard` (khal + Nafisah)

Aplikasi **Next.js 15 (App Router)** terpadu (1-deploy di Vercel) dengan arsitektur **Warm Earth Fintech** ([`../../design-system/MASTER.md`](../../design-system/MASTER.md)) dan **Clean Architecture REST API v1** (`Routes -> Validators -> Services -> Repositories`).

## Pembagian Wilayah Kerja di `apps/web/`

| Anggota | Direktori / Berkas | Tanggung Jawab |
| :--- | :--- | :--- |
| **khal** *(Backend, DB & DevOps)* | `src/app/api/v1/**`, `src/server/**`, `src/db/**`, `drizzle.config.ts` | Merawat REST API v1, migrasi PostgreSQL berindeks (`npm run db:push`), dan *live deployment* Vercel hingga min. 19 Jan 2027. |
| **Nafisah Isbarsani** *(Frontend & UI/UX)* | `src/components/**` (`RekonAppShell`, `RecoveryGaugeCard`, `AnomalyBarChart`, `ApprovalGatePanel`, `FloatingEspressoNav`), `src/app/page.tsx`, `globals.css` | Memoles visual *Warm Earth Fintech*, Poster 4:5 (`1080×1350 px`), dan Pitch Deck Final mengacu pada [`design-system/MASTER.md`](../../design-system/MASTER.md). |

## Endpoint REST API v1
- `GET /api/v1/health` — Cek kesehatan layanan, versi API, & mode storage (`postgres` / `in-memory-demo`)
- `GET /api/v1/presets` — Daftar 4 skenario uji 1-klik (`sample-w49`, `quick-25`, `tiktok-en`, `clean-10`)
- `GET /api/v1/analytics` — Agregasi KPI kebocoran per kategori & per kurir untuk grafik
- `GET /api/v1/runs` & `POST /api/v1/runs` — List terpaginasi (`page`, `limit`) & mulai audit (`presetId` atau upload 2 CSV)
- `GET /api/v1/runs/[runId]` — Detail status run & `auditLog` (`404 NOT_FOUND` jika tidak ada)
- `POST /api/v1/approvals/[approvalId]/decision` — Keputusan `APPROVE`/`REJECT`, `excludedOrderIds`, `editedAmounts`, & anti-replay (`409 CONFLICT`)
- `GET /api/v1/disputes` — Daftar sengketa terpaginasi, jurnal, & tautan PDF
- `GET /api/v1/disputes/[ticketId]/pdf` — Unduh/tampilkan PDF Paket Bukti Banding resmi (`%PDF-1.4`)
- `GET /api/v1/webhooks/receiver` & `POST /api/v1/webhooks/receiver` — *Webhook dispatch receipt*
