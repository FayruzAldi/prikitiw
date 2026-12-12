# RekonGuard Design System — Warm Stone Accounting Workspace (`DESIGN.md`)

## Arah Visual (*Operate Mode*)
Permukaan kerja akuntansi yang tenang, terang, dan presisi—menggunakan kertas batu hangat (`#F4F1EA`) untuk bingkai navigasi, kanvas kerja bersih (`#FFFFFF`) untuk tabel angka Rupiah, garis pembatas tipis (`#E4DFD5`), dan satu aksen primer **Terracotta (`#C2410C`)** yang hanya muncul pada aksi terpenting serta tenggat klaim mendesak.

---

## Token Warna Semantik

| Token | Nilai | Penggunaan |
| :--- | :--- | :--- |
| `--bg-shell` | `#F4F1EA` | Latar sidebar navigasi & bingkai luar |
| `--bg-surface` | `#FFFFFF` | Kanvas kerja utama, tabel, & form |
| `--bg-muted` | `#ECE7DD` | Latar tombol sekunder, chip filter non-aktif |
| `--border-hairline` | `#E4DFD5` | Pembatas 1px antar-kolom & baris tabel |
| `--ink-primary` | `#1F1A17` | Teks utama & angka |
| `--ink-secondary` | `#635B54` | Keterangan, label kolom, timestamp |
| `--accent-primary` | `#C2410C` | CTA utama (*Periksa Selisih Dana*, *Setujui & Buat PDF*) & SLA kritis |
| `--accent-primary-hover` | `#9A3412` | Hover CTA utama |
| `--status-success` | `#1E6B45` (bg `#E8F3ED`) | Status selesai, Audit Bersih, unduh PDF |
| `--status-warning` | `#9A6310` (bg `#FAF0DC`) | Sorotan verifikasi fisik retur & SLA tinggi |

---

## Tipografi
- **UI & Heading:** `DM Sans` (`400`, `500`, `600`, `700`) — bersih, netral, terbaca cepat pada tabel dan formulir.
- **Data Numerik & Kode:** `IBM Plex Mono` dengan `font-variant-numeric: tabular-nums` khusus nominal Rupiah, nomor pesanan/resi, dan sisa hari klaim.

---

## Aturan Kualitas (`craft-floor.md`)
- Nol ikon dekoratif (`Sparkles`, `Bot`, emoji). Hanya ikon fungsional `lucide-react` dengan `strokeWidth={1.5}`.
- Nol *eyebrow/kicker* di atas judul, nol *nested card*, nol *ghost card* (border + shadow lebar bersamaan), nol *hard offset shadow*.
- Navigasi desktop menggunakan sidebar kiri tetap; mobile menggunakan bar navigasi atas ringkas.
- Bahasa Indonesia bisnis sehari-hari di seluruh alur pebisnis.
