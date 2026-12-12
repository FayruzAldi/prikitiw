# RekonGuard — Alur Produk & Pengalaman Pengguna Pebisnis

**RekonGuard** adalah asisten rekonsiliasi dana dan pengajuan banding untuk penjual *marketplace* Indonesia (Shopee, TikTok Shop, Tokopedia). Produk ini dirancang agar pemilik toko maupun staf admin keuangan dapat langsung memakainya tanpa perlu memahami istilah teknis AI.

---

## Alur Utama Pebisnis (3 Langkah Linear)

```
[1. Masukkan Laporan] ──▶ [2. Periksa & Konfirmasi] ──▶ [3. Unduh Surat Banding]
   Unggah 2 CSV resmi       Tinjau 4 jenis selisih +       Surat Banding PDF siap
   (atau pilih 1-klik       cek fisik retur di gudang       unggah + Jurnal pembukuan
    data contoh)            lalu Setujui / Batalkan        otomatis & arsip klaim
```

### Langkah 1 — Masukkan Laporan
- Pebisnis cukup mengunggah **2 file CSV standar** yang memang diunduh dari *Seller Center* setiap minggu:
  1. **Laporan Pesanan** (*Order Report*)
  2. **Laporan Penghasilan** (*Income / Settlement Report*)
- Tidak memerlukan file log gudang terpisah maupun akses login akun *marketplace*.
- Tersedia **4 data contoh siap pakai** untuk langsung mencoba berbagai skenario dalam 1 klik (`Toko Sepatu Bandung — 180 resi`, `Uji Cepat — 25 resi`, `TikTok Shop Format Inggris — 15 resi`, `Laporan Bersih — 10 resi`).

### Langkah 2 — Periksa & Konfirmasi (*Human-in-the-Loop Gate*)
- Mesin rekonsiliasi memindai seluruh resi secara deterministik (0% hitungan AI) dan mengelompokkan temuan ke dalam 4 jenis selisih yang mudah dipahami pebisnis:
  1. **Cek Fisik Retur:** Status kurir tertulis *Terkirim ke Penjual*, namun perlu dipastikan apakah barangnya benar-benar sampai di rak gudang.
  2. **Selisih Ongkir:** Potongan ongkir kurir melebihi estimasi berat master produk.
  3. **Belum Cair:** Pesanan sudah selesai melewati masa tunggu, tetapi belum masuk ke laporan penghasilan.
  4. **Potongan Admin:** Biaya admin atau layanan melebihi tarif standar.
- **Konfirmasi Kebenaran Fisik:** Khusus kasus retur, pebisnis mencentang kotak *"Barang sudah ada di gudang"* bila paket fisiknya ternyata sudah tiba agar tidak ikut diklaim, serta dapat menyunting nominal klaim secara langsung.
- **Keputusan Tegas:** Tidak ada pencatatan akuntansi atau tiket banding yang dikirim sebelum pebisnis menekan **Setujui & Buat Surat Banding PDF** (atau **Batalkan Pengajuan**).

### Langkah 3 — Unduh Surat Banding & Jurnal
- Jika disetujui, sistem langsung menerbitkan:
  - **PDF Paket Bukti Banding** berisi nomor tiket, daftar resi yang disetujui, nominal klaim, dan draf surat banding berbahasa Indonesia siap unggah ke *Seller Center*.
  - **Jurnal Penyesuaian Otomatis** (*Debit: Piutang Klaim Marketplace* = *Credit: Pemulihan Potongan & Ongkir*).
  - **Arsip Riwayat Klaim** yang dapat diunduh ulang kapan saja di menu **Riwayat & PDF**.
- Jika 0 selisih ditemukan pada Langkah 1, sistem langsung menampilkan status **Audit Bersih** tanpa menahan pengguna di Langkah 2.

---

## Menu Pendukung
- **Riwayat & PDF:** Daftar tiket banding yang telah disetujui, nilai total klaim, jurnal, dan tombol unduh ulang PDF.
- **Jejak Agen AI:** Ruang inspeksi terpisah untuk melihat 5 sub-tugas *Task Decomposition*, hasil pemetaan kolom CSV, dan log kronologis audit (*untuk transparansi teknis & pengujian Dewan Juri Tech League 2026*).
