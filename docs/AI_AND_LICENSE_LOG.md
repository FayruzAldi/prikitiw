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
| *TBD (Backend packages)* | - | - | Diisi oleh khal saat setup `apps/api` | `apps/api/` |
| *TBD (Frontend packages & icons)* | - | - | Diisi oleh Nafisah saat setup `apps/web` | `apps/web/` |

---

## 3. Deklarasi Sumber Data Pengujian
- Seluruh data uji dalam repositori ini adalah **data sintetis (*dummy*)** atau ***open data* berlisensi resmi** yang tidak mengandung data pribadi individu tanpa persetujuan tertulis.
