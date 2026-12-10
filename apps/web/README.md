# `apps/web` — Kontrak Frontend & UI/UX Transparansi Agen (Nafisah)

Direktori ini menjadi ruang kerja **Nafisah Isbarsani (Frontend & UI/UX Designer)** untuk membangun antarmuka aplikasi yang utuh (*working software*) serta aset visual lomba.

## Komponen UI Wajib untuk Transparansi Agen AI
Penilaian juri meninjau kejelasan kolaborasi manusia-agen (*Human-in-the-Loop*). Pastikan antarmuka memiliki minimal 4 elemen berikut:

1. **Task Decomposition & Reasoning Timeline:** Menampilkan rencana sub-tugas yang dihasilkan `planner`, status tiap langkah (`PENDING`, `RUNNING`, `AWAITING_APPROVAL`, `COMPLETED`, `REJECTED`), dan alasan (*rationale*) agen.
2. **Tool Execution Panel:** Menampilkan input/output nyata dari setiap tool yang dipanggil agen (bukan sekadar teks *chat* biasa).
3. **Human-in-the-Loop *Physical-Truth* Approval Gate Modal/Drawer:** Muncul saat `run.status === 'AWAITING_APPROVAL'`. Menampilkan:
   - Daftar anomali terurut berdasarkan *countdown* SLA (7–14 hari) dan flag kurir/SKU bermasalah.
   - **Checklist Verifikasi Fisik Gudang** khusus item `RETURN_PHYSICAL_CHECK` (pengguna bisa mencentang retur yang fisiknya ternyata sudah tiba agar masuk `excludedOrderIds`).
   - Kolom edit nominal klaim (`editedAmounts`) dan catatan verifikasi (`physicalVerificationNotes`).
   - Tombol tegas **Approve, Commit Ledger & Download PDF**, atau **Reject**.
4. **Immutable Audit Log Viewer:** Menampilkan riwayat kronologis siapa memutuskan apa, kapan, dan dengan parameter akhir apa.

## Spesifikasi Teknis Poster Karya (Preliminary & Voting)
- **Format & Rasio:** Potret (vertikal), rasio **4:5**, resolusi **$1080 \times 1350$ piksel** (`.jpg` atau `.png`, maks **5 MB**).
- **Penamaan Berkas:** `SoftDev_prikitiw_Aldiansyah Fayruz_Poster.jpg` (atau `.png`).
- **Konten Wajib:** Identitas tim (`prikitiw`), judul karya, ringkasan arsitektur/fitur, tangkapan layar aplikasi, serta **QR Code** menuju tautan preview tanpa login yang aktif minimal hingga **19 Januari 2027**.
