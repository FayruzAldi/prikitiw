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

## Design System — Swiss Editorial Ledger (*Soft Neo-Brutalist Fintech*)
Acuan konsisten untuk UI Web, **Poster Karya (4:5, `1080×1350 px`)**, dan **Pitch Deck Final**:

| Token | Nilai | Kegunaan |
| :--- | :--- | :--- |
| **Canvas (Warm Paper)** | `#F7F6F2` | Latar halaman & latar poster |
| **Surface (Pure White)** | `#FFFFFF` | Kartu KPI, tabel, panel audit log |
| **Carbon Ink** | `#111827` | Teks utama, border `.brutal-gate` & `.brutal-btn` (`3px 3px 0 #111827`) |
| **Muted Ink** | `#52525B` | Label sekunder & metadata |
| **Ledger Emerald** | `#047857` (bg `#ECFDF5`) | Tombol Approve, status `COMPLETED`, Audit Bersih |
| **Signal Amber** | `#B45309` (bg `#FEF3C7`) | Pita header *Physical-Truth Approval Gate* & sorotan baris retur |
| **Audit Crimson** | `#B91C1C` (bg `#FEF2F2`) | Angka potensi kebocoran & badge SLA `CRITICAL` |
| **Fonts** | `Space Grotesk` + `JetBrains Mono` (`tabular-nums`) | Heading/UI & angka Rupiah/Resi/Log |
