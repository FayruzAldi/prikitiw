# RekonGuard Design System — Warm Earth Fintech (`MASTER.md`)
**Sumber Kebenaran Tunggal (Single Source of Truth)** untuk antarmuka web `RekonGuard`, Poster Karya (4:5), dan Pitch Deck Final Tim `prikitiw` — Tech League 2026 (GDGoC IPB University).

---

## 1. Palet Warna Semantik (Warm Earth Fintech)

| Token CSS | Hex | Kontras / Peran | Penggunaan Spesifik |
| :--- | :--- | :--- | :--- |
| `--bg-backdrop` | `#E6DFD3` | Warm Sand | Latar belakang kanvas luar & *presentation frame* |
| `--bg-canvas` | `#ECE8E0` | Warm Oat Stone | Latar belakang utama aplikasi |
| `--bg-card` | `#F6F3ED` | Soft Cream | Kartu KPI, daftar transaksi/anomali, *task decomposition* |
| `--bg-card-elevated` | `#FAF8F4` | Warm Ivory | Panel form, modal/drawer detail, area upload |
| `--bg-subtle` | `#E3DDD3` | Warm Taupe | Track progress bar, chip non-aktif, input track |
| `--border-warm` | `#DDD6C9` | Warm Hairline | Pembatas kartu & garis tabel halus |
| `--accent-terracotta` | `#C4421A` | Primary CTA | Tombol utama (*Approve*, *Audit Sekarang*), tab aktif, batang tertinggi grafik, *badge* SLA Kritis |
| `--accent-terracotta-hover` | `#A83614` | Hover State | Hover tombol CTA Terracotta |
| `--accent-terracotta-tint` | `#FBECE7` | Error / Critical Tint | Latar notifikasi error & badge kritis |
| `--accent-gold` | `#D4A548` | Hero Accent | Kartu *Hero Recovery Gauge* (`#DDB25A` → `#C8963A`) & banner *Approval Source* |
| `--surface-espresso` | `#2A201A` | Dark Anchor | *Floating Navigation Dock* (`rounded-full`) & totalizer kontras tinggi |
| `--text-primary` | `#221A15` | Espresso Ink (>12:1) | Judul, angka utama, teks tabel |
| `--text-secondary` | `#6B6056` | Warm Umber (>5.2:1) | Label sekunder, metadata, *timestamp* |
| `--status-emerald` | `#2B7A50` | Success (tint `#E4F2EA`) | Status `COMPLETED`, *Audit Bersih*, tombol unduh PDF |
| `--status-amber` | `#A96E10` | Warning (tint `#FBF1DC`) | Status `AWAITING_APPROVAL`, sorotan baris `RETURN_PHYSICAL_CHECK` |

---

## 2. Tipografi & Hierarki Angka
- **UI & Display:** `Plus Jakarta Sans` (`400`, `500`, `600`, `700`) — ramah, modern, dan tajam di layar mobile maupun desktop.
- **Angka Rupiah, ID Resi, SLA, & Audit Log:** `JetBrains Mono` dengan `font-variant-numeric: tabular-nums` agar seluruh kolom nominal sejajar vertikal sempurna.
- **Ukuran Minimal:** Body `14px` (`16px` untuk input mobile agar bebas *iOS auto-zoom*), label monospaced `11px`–`12px` dengan kontras minimal `4.5:1`.

---

## 3. Aturan UX & Aksesibilitas (`/ui-ux-pro-max`)
1. **Nol Emoji Struktural:** 100% ikon memakai vektor **Lucide React** (`stroke-width: 1.75`–`2`).
2. **Touch Target Minimal `44×44px`:** Semua tombol di *Floating Espresso Dock*, tombol *Quick Actions*, checkbox verifikasi gudang, dan tombol aksi memiliki area klik/sentuh minimal `44px` dengan jarak antar-target ≥ `8px`.
3. **Focus & Reduced Motion:** Setiap elemen interaktif wajib memiliki `focus-visible` ring Terracotta (`#C4421A`) dan menghormati `@media (prefers-reduced-motion: reduce)`.
4. **Data Viz Aksesibel:** *Semicircle Recovery Gauge* dan *Vertical Bar Chart* dilengkapi `role="img"`, `aria-label`, dan tombol *toggle* tampilan tabel teks.
5. **Responsif 375px → 1440px:** Bebas *horizontal scroll* pada layar mobile; *Floating Espresso Dock* berada di bawah layar dengan `pb-24` agar konten tidak tertutup.
