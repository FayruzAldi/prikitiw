# Alur Kerja & Pembagian Peran Tim `prikitiw`
**Kompetisi:** Tech League 2026 — Cabang *Software Development* (GDGoC IPB University)  
**Repositori Publik:** `https://github.com/FayruzAldi/prikitiw`

---

## 1. Pembagian Peran Anggota

| Anggota | Peran | Direktori Utama | Fokus Luaran |
| :--- | :--- | :--- | :--- |
| **Aldiansyah Fayruz** *(Kapten)* | AI & System Architect + Official Lead | `packages/agent-core/`, `docs/` | 4 Pilar Agen AI, Diagram Arsitektur, Surat Orisinalitas, Unggah Dashboard |
| **khal** | Backend, API & DevOps Engineer | `apps/api/` | API Server, Database, Data Sintetis, Live Deployment, Pemeliharaan `README.md` |
| **Nafisah Isbarsani** | Frontend & UI/UX Designer | `apps/web/` | Antarmuka Interaktif, UI Transparansi Agen & HITL, Poster 4:5 + QR Code, Slide Final |
| **Khadijah Passa Alkhansa** | Product Manager, Technical Writer & Demo Lead | `docs/` | Riset Masalah Ekonomi Digital, Proposal Teknis PDF, Audit Lisensi, Video Demo 1-take |

---

## 2. Aturan Branching Git
- `main`: Branch stabil untuk rilis, pengujian juri, dan *deployment* produksi. **Dilarang push langsung ke `main` setelah fase integrasi dimulai.**
- `dev`: Branch integrasi harian untuk menggabungkan fitur antar-anggota.
- `feat/<nama>-<fitur>`: Branch kerja per tugas (contoh: `feat/khal-api-runs`, `feat/nafisah-hitl-modal`, `feat/aldi-domain-tools`).

### Alur Penggabungan (Pull Request)
1. Buat branch dari `dev`: `git checkout -b feat/<nama>-<fitur>`.
2. Kerjakan fitur dan pastikan test lulus (`node --test packages/agent-core/tests/*.test.js`).
3. Jika menambah *library* atau memakai bantuan AI baru, catat di [`docs/AI_AND_LICENSE_LOG.md`](./AI_AND_LICENSE_LOG.md).
4. Buka Pull Request ke `dev` menggunakan template PR yang sudah tersedia.

---

## 3. Jadwal & Kebijakan *Code Freeze*
- **9 – 14 Desember 2026:** Perancangan & Blueprint (Kunci 1 ide produk final + skema DB/API + wireframe).
- **15 – 28 Desember 2026:** Sprint Pengembangan Inti (Backend, Tool Domain, UI HITL, Draf Proposal).
- **29 Desember 2026 – 2 Januari 2027:** Integrasi penuh & *Smoke Test*. **Internal Code Freeze pada 2 Januari 2027 pukul 23.59 WIB.**
- **3 – 5 Januari 2027:** Produksi *screenshot*, Video Demo 1-*take* (90 dtk–3 mnt), Poster 4:5 + QR Code, Proposal Final PDF, dan Surat Orisinalitas bermeterai.
- **6 Januari 2027:** Submit Preliminary oleh Kapten (target aman **20.00 WIB**, batas keras sistem **23.59 WIB**). **Hard Code Freeze** berlaku setelah 6 Jan 2027 23.59 WIB.
