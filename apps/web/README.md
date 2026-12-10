# `apps/web` — Aplikasi Full-Stack Terpadu `RekonGuard` (khal + Nafisah)

Aplikasi **Next.js 15 (App Router)** terpadu (1-deploy di Vercel) yang menggabungkan antarmuka pengguna (`Nafisah`) dan API Routes + Drizzle PostgreSQL (`khal`) di atas `@prikitiw/agent-core` (`Aldiansyah`).

## Pembagian Wilayah Kerja di `apps/web/`

| Anggota | Direktori / Berkas | Tanggung Jawab |
| :--- | :--- | :--- |
| **khal** *(Backend, DB & DevOps)* | `src/app/api/**`, `src/db/**`, `src/server/**`, `drizzle.config.ts` | Menghubungkan persistence PostgreSQL (Neon/Supabase via `DATABASE_URL`), menjaga *live deployment* Vercel aktif hingga min. 19 Jan 2027, dan merawat `README.md`. |
| **Nafisah Isbarsani** *(Frontend & UI/UX)* | `src/components/**`, `src/app/page.tsx`, `src/app/globals.css` | Mempercantik UI *Task Decomposition*, *KPI Summary*, *Physical-Truth HITL Approval Gate*, dan *Audit Log Viewer*, serta membuat Poster 4:5 (`1080x1350 px`) + Pitch Deck Final. |

## Endpoint API Terpadu yang Sudah Tersedia
- `GET /api/health` — Cek kesehatan layanan & mode storage (`postgres` / `in-memory-demo`)
- `GET /api/sample` — Info dataset sintetis 180 resi (`Langkah Lokal Bandung` W49)
- `GET /api/agent/runs` & `POST /api/agent/runs` — Mulai audit (`useSample: true` atau upload 2 CSV)
- `GET /api/agent/runs/[runId]` — Ambil detail status run & `auditLog`
- `POST /api/agent/approvals/[approvalId]/decision` — Kirim keputusan `APPROVE`/`REJECT`, `excludedOrderIds`, `editedAmounts`, & `physicalVerificationNotes`
- `GET /api/disputes/[ticketId]/pdf` — Unduh/tampilkan PDF Paket Bukti Banding resmi
- `GET /api/webhooks/mock-receiver` & `POST /api/webhooks/mock-receiver` — Inspeksi *webhook dispatch receipt*
