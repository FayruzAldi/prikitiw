# Dossier `/creative-ideation` & Penyelarasan Rubrik — Tim `prikitiw`
**Kompetisi:** Tech League 2026 (GDGoC IPB University) — Cabang *Software Development*  
**Tema:** *"Agentic Era: Human-AI Collaboration in the Digital Economy"*  
**Metode Ideasi:** *Competition Ideation* + *First Principles (`protai archai` — Aristotle)* + *Change the Actor* + *Anti-Slop Discipline*

---

## 1. Verifikasi Jam Riil & Sisa Waktu (Per 10 Desember 2026, 10:34 WIB)

| Tonggak Waktu | Tanggal & Jam (WIB) | Sisa Waktu Riil | Implikasi Desain |
| :--- | :--- | :--- | :--- |
| **Blueprint Freeze** | 14 Des 2026, 23:59 | **~109 jam** (~4,5 hari) | Ide harus dikunci & riset bukti awal (wawancara/sampel data) harus dimulai minggu ini. |
| **Internal Code Freeze** | 2 Jan 2027, 23:59 | **~565 jam** (~23,5 hari) | Arsitektur harus bisa dibangun oleh 4 orang dalam ~3 minggu tanpa menunggu izin API mitra tertutup. |
| **Submit Preliminary (Target Aman)** | 6 Jan 2027, 20:00 | **~657 jam** | Proposal PDF, Poster 4:5, Surat Orisinalitas, Repo, Live App, dan Video 1-take harus siap. |
| **Submit Preliminary (Batas Keras)** | 6 Jan 2027, 23:59 | **~661 jam** | Terlambat 1 menit = gugur sistem. |

---

## 2. Bobot Penilaian Resmi Tahap Preliminary (Total 100%)

1. **Implementasi Agen AI & Kolaborasi Manusia — 25%** (*Beyond text generation, task decomposition, tool calling, human-in-the-loop gate*).
2. **Fungsionalitas & Kualitas Teknis Produk — 20%** (*Working software stabil, end-to-end flow di video demo & live link, kualitas repo & README*).
3. **Identifikasi Masalah & Nilai Solusi — 20%** (*Masalah nyata ekonomi digital, segmen spesifik, data pendukung, keunggulan*).
4. **Arsitektur Sistem & Rekayasa Teknis — 15%** (*Diagram arsitektur, keamanan, integrasi model/API*).
5. **Rancangan UI/UX & Visual Poster — 10%** (*Transparansi kerja agen & poster 4:5*).
6. **Potensi Dampak & Keberlanjutan — 10%** (*Tolok ukur keberhasilan & rencana pasca-kompetisi*).

---

## 3. Daftar Penolakan (*5 Ide Slop Pertama yang Dibuang*)

Sesuai aturan *Anti-Slop* untuk domain *"AI + Ekonomi Digital"*, lima ide generik pertama langsung ditolak:

1. **Chatbot CS / Admin WhatsApp UMKM** — Ditolak karena terlalu dekat dengan *chatbot* tanya-jawab biasa (berisiko gagal di pilar *Beyond Text Generation* dan orisinalitas).
2. **AI Pembukuan / Pencatat Keuangan & Prediksi Arus Kas UMKM** — Ditolak karena setiap kompetisi selalu ada 5+ tim membuat ini; *Human-in-the-Loop* terasa dipaksakan.
3. **AI Content Generator / Social Media Manager Toko Online** — Ditolak karena didominasi *text/image generation*, minim aksi transaksional/ekonomi yang terukur.
4. **AI Personal Finance / Budgeting Gen-Z** — Ditolak karena terlalu generik dan akses mutasi bank riil terkunci aturan perbankan.
5. **AI Dynamic Pricing / Marketplace Recommender Generik** — Ditolak karena butuh integrasi API mitra *marketplace* tertutup (*demo-failure risk* sangat tinggi).

---

## 4. Tiga Kandidat Ide Berbasis Masalah Riil Ekonomi Digital

### KANDIDAT 1 (WINNING PICK — Skor Prediksi Rubrik: 94/100)
**Agen Auditor Rekonsiliasi & Sengketa Dana *Omnichannel* Seller**  
*(Target Aktor: Staf keuangan / pemilik toko online menengah di Shopee, TikTok Shop, & Tokopedia)*

- **Skenario Nyata (1 Minggu):**  
  Raka mengelola toko sepatu lokal di Bandung dengan ~180 pesanan/minggu. Setiap Senin pagi ia mengunduh 3 file CSV: Laporan Pesanan Shopee, Laporan Penghasilan (*Settlement*), dan Mutasi Rekening BCA. Dalam satu minggu tersebut:
  - 4 paket berstatus *"Retur Terkirim ke Penjual"* di sistem kurir, namun fisiknya tidak pernah sampai di gudang Raka (potensi rugi **Rp1.120.000**).
  - 11 resi J&T terkena potongan selisih berat volumetrik (+Rp14.000 s.d. +Rp28.000/resi) karena kesalahan ukur agen drop-off (rugi **Rp224.000**).
  - 2 pesanan COD gagal bayar belum masuk saldo penahanan.  
  Masalahnya: Raka baru mengecek mutasi saat tutup buku tanggal 1 bulan berikutnya (hari ke-16). Saat ia sadar, **batas waktu pengajuan banding/klaim platform (7–14 hari kalender) sudah kedaluwarsa**. Uang **Rp1.484.000** hangus permanen.

- **Tabel Tabrakan Data:**

| ID Pesanan / Resi | Sumber 1: Order Shopee | Sumber 2: Settlement | Sumber 3: Mutasi / Gudang | Tabrakan (Anomali) | Sisa SLA Klaim |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `261201-SHP-881` | Retur Selesai (Rp280.000) | Saldo dipotong Rp280.000 | Scan masuk gudang: **TIDAK ADA** | Barang hilang di retur | **3 hari lagi** |
| `JT-99201841` | Berat master 600g (Ongkir Rp18rb) | Dipotong Rp42.000 (1,4 kg) | Berat master SKU konsisten 600g | *Overcharge* ongkir Rp24.000 | **5 hari lagi** |

- **Audit First Principles & Perubahan Aktor:**  
  - *Asumsi yang dibongkar:* Semua tim membuat "dashboard analitik penjualan" untuk pemilik toko. Padahal pemilik toko tidak butuh grafik omzet baru—mereka butuh **petugas rekonsiliasi & banding** yang mengejar kebocoran uang sebelum SLA 7–14 hari habis.
  - *Perubahan Aktor:* Agen berperan sebagai *Dispute & Reconciliation Officer* bagi staf keuangan/admin operasional.

- **Mekanisme 4 Pilar Agen AI:**
  1. *Beyond Text Generation:* Parser CSV multi-format + mesin rekonsiliasi deterministik lintas-3-sumber + generator berkas bukti banding PDF + pembaruan jurnal penyesuaian di DB + *webhook* pengiriman tiket sengketa.
  2. *Task Decomposition:* Memecah audit batch mingguan menjadi: `parse_and_normalize_csv` → `cross_reconcile_ledgers` → `calculate_sla_urgency` → `draft_dispute_evidence` → `submit_dispute_and_journal`.
  3. *Tool Calling:* Memanggil tool pembaca CSV, kueri SQL pencocokan resi, generator dokumen klaim, dan *webhook* sengketa.
  4. *Human-in-the-Loop Gate (Wajib & Alami):* Agen **berhenti** sebelum mengirim tiket banding atau mengubah jurnal akuntansi. Manusia memeriksa daftar anomali, **menyunting nominal klaim** jika sebagian barang baru tiba di gudang, atau **menolak (Reject)** klaim palsu.

- **Demo-Failure Test:** **Lulus 100%.** Input menggunakan unggah CSV atau tombol *1-Click Load Sample Week*, dan pengiriman banding diarahkan ke *Mock Dispute Receiver* internal yang langsung tampil di UI. Nol ketergantungan API tertutup Shopee/BCA.
- **Kelemahan Jujur & Mitigasi:** Format kolom CSV marketplace bisa berubah tiap kuartal → *Mitigasi:* sediakan *adaptive column mapper* berbasis LLM saat header berubah, plus tab verifikasi untuk baris gagal baca.

---

### KANDIDAT 2 (SAFE PICK — Skor Prediksi Rubrik: 88/100)
**Agen Pelindung Kontrak & Penagih Termin (*Scope & Escrow Guard*)**  
*(Target Aktor: Freelancer & agensi mikro digital — desainer, developer, agensi konten)*

- **Skenario Nyata (1 Minggu):**  
  Dina (desainer UI lepas di Bogor) meneken kontrak proyek aplikasi kasir: 8 layar, Rp6.000.000, termin 50/50, maksimal 2 kali revisi minor. Pada minggu ke-2, lewat 14 pesan WhatsApp terpisah, klien meminta tambahan fitur *"poin loyalitas"*, 3 layar admin, dan ganti total palet warna saat revisi ke-3. Karena sungkan merusak hubungan baik, Dina mengerjakan semua tanpa adendum (19 jam kerja gratis) dan termin ke-2 tetap telat dibayar 3 minggu.

- **Mekanisme 4 Pilar:**
  - *Beyond Text & Decomposition:* Mengekstrak daftar permintaan dari teks chat/brief → mencocokkan tiap item ke ruang lingkup kontrak di DB → menghitung selisih jam/biaya adendum → menerbitkan PDF *Change Order* & *Invoice* → menahan tautan rilis aset final hingga termin lunas.
  - *HITL Gate:* Sebelum *Change Order* dan tagihan dikirim ke klien, Dina wajib meninjau: ia bisa menandai 1 item sebagai *"Gratis (Goodwill)"* atau menyunting kalimat penawaran agar tetap sopan.

- **Demo-Failure Test:** **Lulus 100%.** Seluruh data chat/kontrak dan rilis aset berjalan mandiri dalam satu aplikasi web.
- **Kelemahan Jujur & Mitigasi:** Bahasa chat klien Indonesia yang implisit (*"sekalian ya mbak biar rapi"*) rawan *false positive* → *Mitigasi:* tampilkan kutipan kalimat pemicu + tombol *Dismiss* 1 klik di layar HITL.

---

### KANDIDAT 3 (WILDCARD / IPB-FIT PICK — Skor Prediksi Rubrik: 90/100)
**Agen Pre-Audit Kepatuhan Pangan (BPOM / Halal / Katalog *E-Commerce*)**  
*(Target Aktor: Pendamping PPH/UMKM & produsen pangan olahan skala mikro-kecil)*

- **Skenario Nyata (1 Minggu):**  
  Siti memproduksi keripik tempe & jamu kunyit asam di Bogor dan ingin mendaftar SPP-IRT, Halal *Self-Declare*, serta masuk *Official Store*. Deskripsi Shopee produknya menulis *"Menyembuhkan Maag & Menurunkan Kolesterol"* (melanggar PerBPOM No. 1/2022 tentang klaim kesehatan, berisiko *takedown* toko), bahan *"perisa bubuk X"* di resepnya belum memiliki nomor Sertifikat Halal pemasok (titik kritis KMA 1360), dan desain label kemasan belum mencantumkan kode produksi.

- **Mekanisme 4 Pilar:**
  - *Neuro-Symbolic Decomposition:* Mengurai resep (BOM), teks label, dan deskripsi katalog → mencocokkan secara deterministik ke basis data lokal aturan PerBPOM & daftar bahan kritis halal → menghitung skor kesiapan audit → menyusun *Matriks Bahan SiHalal* (CSV/PDF) + draf revisi deskripsi katalog.
  - *HITL Gate:* Agen dilarang keras menyatakan "Lulus Halal/BPOM" secara sepihak. Manusia/pendamping wajib memverifikasi dokumen fisik sertifikat pemasok sebelum ekspor matriks final.

- **Demo-Failure Test:** **Lulus** selama basis data regulasi PerBPOM dan daftar bahan kritis disimpan lokal (bersumber dari *open data* JDIH BPOM & Kemenag).
- **Kelemahan Jujur & Mitigasi:** Risiko halusinasi regulasi → *Mitigasi:* pencocokan pasal berbasis *rule engine* lokal dengan kutipan nomor pasal eksak + *disclaimer* tegas sebagai asisten *pre-audit*.

---

## 5. Matriks Perbandingan Skor Terhadap Rubrik Preliminary (100%)

| Kriteria Rubrik (Bobot) | Kandidat 1: Auditor Rekonsiliasi & Sengketa Seller | Kandidat 2: Scope & Escrow Guard Freelancer | Kandidat 3: Pre-Audit Pangan BPOM/Halal |
| :--- | :---: | :---: | :---: |
| **Agen AI & Kolaborasi Manusia (25%)** | **24/25** (HITL nominal/klaim sangat krusial & alami) | 22/25 | 23/25 |
| **Fungsionalitas & Kualitas Teknis (20%)** | **19/20** (CSV -> SQL -> PDF -> Webhook mulus) | **19/20** (paling ringan dibangun) | 17/20 (butuh kurasi basis data regulasi) |
| **Masalah & Nilai Solusi (20%)** | **19/20** (kerugian rupiah & SLA 7-14 hari terukur) | 17/20 | **19/20** (sangat relevan ekosistem IPB) |
| **Arsitektur Sistem (15%)** | **14/15** | 13/15 | 14/15 |
| **UI/UX & Visual Poster (10%)** | **9/10** (tabel tabrakan data sangat visual) | 9/10 | 8/10 |
| **Dampak & Keberlanjutan (10%)** | **9/10** (hemat jutaan rupiah/bulan per UMKM) | 8/10 | **9/10** |
| **TOTAL SKOR PREDIKSI** | **94 / 100 (Winning Pick)** | **88 / 100 (Safe Pick)** | **90 / 100 (Wildcard IPB-Fit)** |

---

## 6. Instrumen Wawancara Validasi Lapangan (Untuk Khadijah)

*Aturan desain: jangan tanya "apakah aplikasi ini berguna?". Tanyakan kejadian nyata terakhir dengan hitungan angka & durasi.*

1. **Untuk Seller *Omnichannel* (Kandidat 1):**
   - *"Dalam 30 hari terakhir, berapa kali toko Anda mencocokkan laporan pencairan Shopee/TikTok dengan mutasi rekening bank?"*
   - *"Kapan terakhir kali ada paket retur yang statusnya 'terkirim balik' atau selisih ongkir, berapa nilai rupiahnya, dan apakah sempat diklaim sebelum batas waktu platform habis?"*
   - **Jawaban kunci pembuktian masalah:** *"Baru ketahuan pas tutup buku akhir bulan, jadi sudah lewat batas komplain."*
2. **Untuk Freelancer / Agensi Mikro (Kandidat 2):**
   - *"Pada proyek terakhir yang sudah selesai, berapa kali klien meminta tambahan di luar kesepakatan awal, dan berapa dari tambahan itu yang akhirnya Anda kerjakan tanpa biaya tambahan?"*
   - *"Berapa hari keterlambatan pembayaran termin terakhir?"*
3. **Untuk UMKM Pangan / Pendamping Halal (Kandidat 3):**
   - *"Pada pengajuan SPP-IRT atau Halal terakhir, dokumen atau bahan mana yang menyebabkan revisi terbanyak dan berapa minggu prosesnya tertunda?"*

---

## 7. Keputusan Final Sidang Dewan Strategis (Putaran 1 & Putaran 2 Rebuttal)

Pada tanggal **10 Desember 2026**, ketiga kandidat diuji melalui simulasi dewan 4 peran adversarial (*Believer / Skeptic / Investor / Judge*) sebanyak 2 putaran penuh.

### Vonis Final Terkunci
1. **Kandidat 1 (`RekonGuard` — Agen Auditor Rekonsiliasi & Sengketa Dana *Omnichannel* Seller): `CONDITIONAL GO` (Keyakinan 88%)**
   - **Amandemen Wajib Hasil Putaran 2 (`SR2` & `BD1`):**
     - Hapus ketergantungan pada *"CSV Log Gudang"* (karena 80% UMKM tidak memilikinya). Input wajib cukup **2 file yang pasti ada di Seller Center**: `Order Report` + `Income/Settlement Report` (ditambah opsional mutasi bank).
     - Pindahkan verifikasi fisik barang retur **langsung ke dalam *Human-in-the-Loop Approval Gate*** (*Physical-Truth HITL*): manusia mencentang paket retur mana yang fisiknya benar-benar hilang, menyunting nominal klaim, lalu mengotorisasi 3 aksi nyata (*Dispute Receivable Ledger* di DB, **PDF Paket Bukti Banding**, dan *Webhook/Email/Telegram Dispatch*).
     - Gunakan **Two-Stage Adaptive Schema Mapping** (kamus sinonim deterministik + fallback LLM 1× per file bila header berubah).
     - Seluruh aritmetika finansial wajib 100% deterministik (0% perhitungan uang oleh LLM).
2. **Kandidat 2 (*Scope & Escrow Guard*): `PIVOT` (Cadangan Darurat)** — hanya diaktifkan jika wawancara validasi 5 *seller* pada 14 Des 2026 gagal memenuhi ambang.
3. **Kandidat 3 (Pre-Audit Pangan BPOM/Halal): `KILL` (Banding Ditolak)** — risiko liabilitas regulasi di Q&A Final IPB & *unit economics* `direct-to-UMKM` (`LTV:CAC 0,38x`) tidak layak untuk sprint 23 hari.

### 3 Guardrails Wajib
1. **Guardrail #1 (Validasi Lapangan):** Minimal **5 wawancara *seller*** selesai sebelum **14 Des 2026 18:00 WIB** (panduan & Google Form di [`RESEARCH_AND_GFORM.md`](./RESEARCH_AND_GFORM.md)), dengan ≥ 3/5 mengonfirmasi rugi ≥ Rp200rb atau telat SLA klaim dalam 90 hari terakhir.
2. **Guardrail #2 (Determinisme & Demo 1-Click):** 100% kalkulasi deterministik di `packages/agent-core`, tersedia tombol *1-Click Load Sample Week* (180 pesanan sintetis), dan PDF banding nyata.
3. **Guardrail #3 (Code Freeze & Kepatuhan):** *Internal Code Freeze* **2 Jan 2027**, Video 1-*take* **1 mnt 45 dtk – 2 mnt 45 dtk**, Submit maksimal **6 Jan 2027 20:00 WIB**.
