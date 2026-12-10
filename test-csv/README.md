# Paket Test CSV Siap Pakai — `RekonGuard`

Folder ini berisi 3 skenario file CSV sintetis yang bisa langsung diunggah ke antarmuka `http://localhost:3100` (panel **Unggah 2 CSV Resmi Seller Center**).

| Paket | Isi Data | Ekspektasi Hasil di `RekonGuard` |
| :--- | :--- | :--- |
| **`01-quick-test-25-orders/`** | 25 pesanan (header Indonesia standar Shopee) | **6 Anomali:** 2 `RETURN_PHYSICAL_CHECK` (`QK-2612-RET-020`, `021`), 2 `SHIPPING_OVERCHARGE` (`OVC-022`, `023` pada `J&T Express`), 1 `UNSETTLED_COMPLETED_ORDER` (`UNS-024`), 1 `UNEXPECTED_FEE_DEDUCTION` (`FEE-025`). |
| **`02-tiktok-english-headers/`** | 15 pesanan (header Bahasa Inggris + format `"Rp 250.000"` + kolom ekstra `Promo Tag`) | **4 Anomali** (1 per tipe) + menguji **Adaptive Schema Mapping** & pemetaan angka Rupiah bertanda kutip. |
| **`03-clean-no-anomalies/`** | 10 pesanan normal (toko kopi) | **0 Anomali** — menguji alur bersih saat semua pencairan sesuai. |

*(Catatan: Untuk dataset besar 180 resi / 20 anomali, sudah tersedia langsung di tombol **1-Klik Demo** maupun di `packages/agent-core/data/sample-week-w49/`.)*
