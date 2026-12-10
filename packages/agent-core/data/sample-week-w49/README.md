# Dataset Sintetis Minggu W49 — `"Langkah Lokal Bandung"`

> **Deklarasi Kepatuhan Data:** 100% baris pada kedua berkas CSV di folder ini adalah **data sintetis (*dummy*)** yang dibangkitkan secara deterministik oleh [`generateSampleData.js`](../../scripts/generateSampleData.js). Tidak ada data pribadi pelanggan, penjual, atau toko nyata yang digunakan.

## Ringkasan Berkas
- `order_report_shopee_w49.csv`: **180 baris pesanan** (periode 28 Nov – 7 Des 2026).
- `settlement_report_shopee_w49.csv`: **178 baris pencairan** (2 pesanan berstatus *Selesai* sengaja belum cair).

## Ground Truth (20 Anomali dari 180 Pesanan)
Dengan tanggal referensi audit `2026-12-10` dan jendela SLA 14 hari:
- **160 pesanan normal (`Selesai`)** — cocok 100%, tanpa selisih.
- **4 `RETURN_PHYSICAL_CHECK`** (`Retur Terkirim ke Penjual`, Rp280.000 × 4 = **Rp1.120.000**) — menyisakan 2–5 hari SLA, menunggu verifikasi fisik rak gudang di *Approval Gate*.
- **11 `SHIPPING_OVERCHARGE`** pada kurir **`J&T Express`** (total **Rp224.000**, selisih berat volumetrik +900g s.d. +1.400g).
- **2 `UNSETTLED_COMPLETED_ORDER`** (pesanan selesai 2 & 3 Des 2026, belum muncul di *settlement*).
- **3 `UNEXPECTED_FEE_DEDUCTION`** (potongan biaya admin+layanan melebihi 8,5%, total kelebihan potong **Rp115.000**).
