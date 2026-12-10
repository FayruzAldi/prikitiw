# Audit Lisensi Pihak Ketiga & Deklarasi Penggunaan Alat Bantu AI
**Penanggung Jawab Audit:** Khadijah Passa Alkhansa (dengan dukungan seluruh anggota tim)  
**Tujuan:** Menjamin kepatuhan penuh untuk **Surat Pernyataan Orisinalitas** dan **Pitch Deck Final** Tech League 2026.

---

## 1. Deklarasi Penggunaan Alat Bantu AI

| Tanggal | Alat AI | Bagian yang Dibantu | Bentuk Verifikasi & Modifikasi Manusia |
| :--- | :--- | :--- | :--- |
| 10 Des 2026 | Gemini / Antigravity AI Assistant | Perumusan ide awal (*creative ideation*), sidang dewan strategis 2 putaran, kerangka `RekonGuard` (`csvParser`, `reconciliationEngine`, `pdfGenerator`, `rekonTools`), generator dataset sintetis 180 resi, serta panduan wawancara & Google Form | Seluruh logika deterministik, dataset sintetis, unit/integration test (`9/9` lulus via `node --test`), serta keputusan mengunci `RekonGuard` ditinjau dan divalidasi oleh tim `prikitiw`. |
| *TBD* | *Isi saat sprint...* | *...* | *...* |

---

## 2. Daftar Pustaka / Library & Aset Pihak Ketiga

| Nama Paket / Aset | Versi | Lisensi | Kegunaan di Proyek | Lokasi |
| :--- | :--- | :--- | :--- | :--- |
| Node.js Standard Library (`node:crypto`, `node:test`, `node:assert/strict`) | v24.x | MIT | Orkestrasi agen, UUID checkpoint, unit test | `packages/agent-core/` |
| `next`, `react`, `react-dom` | ^15.5.0 / ^19.0.0 | MIT | Framework full-stack App Router & UI | `apps/web/` |
| `tailwindcss`, `@tailwindcss/postcss` | ^4.1.0 | MIT | Styling utilitas antarmuka | `apps/web/` |
| `lucide-react` | ^0.511.0 | ISC | Ikon antarmuka | `apps/web/` |
| `zod` | ^3.25.0 | MIT | Validasi payload API Route Handlers | `apps/web/` |
| `drizzle-orm`, `drizzle-kit`, `postgres` | ^0.44 / ^0.31 / ^3.4 | Apache-2.0 / MIT | Skema ORM & koneksi PostgreSQL | `apps/web/` |
| `clsx`, `tailwind-merge` | ^2.1.1 / ^3.3.0 | MIT | Utilitas penggabungan kelas CSS | `apps/web/` |

---

## 3. Deklarasi Sumber Data Pengujian
- Seluruh data uji dalam repositori ini adalah **data sintetis (*dummy*)** atau ***open data* berlisensi resmi** yang tidak mengandung data pribadi individu tanpa persetujuan tertulis.
