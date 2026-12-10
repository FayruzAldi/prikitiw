# Panduan Wawancara Lapangan & Blueprint Google Form — Tim `prikitiw` (`RekonGuard`)
**Penanggung Jawab Utama:** Khadijah Passa Alkhansa (*Product Manager & Technical Writer*) + dukungan seluruh tim  
**Batas Waktu Guardrail #1 (Sidang Dewan):** **Senin, 14 Desember 2026 pukul 18.00 WIB**

---

## 1. Tujuan Validasi & Ambang Lulus (*Guardrail #1*)
- **Target Sampel:** Minimal **5 wawancara mendalam 1-on-1** dengan *seller* aktif (Shopee / TikTok Shop / Tokopedia) + **25–40 responden** Google Form.
- **Syarat Lanjut (`CONDITIONAL GO` → `GO`):** Minimal **3 dari 5 *seller*** yang diwawancarai mengonfirmasi pernah kehilangan **≥ Rp200.000** atau terlambat mengajukan komplain selisih ongkir / potongan biaya / paket retur dalam **90 hari terakhir**.
- **Aturan Anti-Bias:**
  1. **Jangan menyebut `RekonGuard` atau ide aplikasi di 10 menit pertama.** Biarkan narasumber bercerita tentang kejadian nyata terakhir.
  2. **Dilarang bertanya pertanyaan hipotesis basa-basi** seperti *"Apakah aplikasi seperti ini akan berguna buat kakak?"* (jawabannya pasti "iya" yang tidak bernilai bukti).
  3. **Selalu minta angka, frekuensi, dan kejadian terakhir** (dalam 30–90 hari terakhir).
  4. **Jaga privasi di Proposal:** Gunakan kode anonim **`S01`–`S08`** saat mengutip temuan di Proposal Teknis (jangan cantumkan nama asli atau nama toko narasumber).

---

## BAGIAN A — Panduan Wawancara Mendalam (15 Menit, 1-on-1)

### 8 Pertanyaan Terstruktur (Wajib Ditanyakan Berurutan)

1. **Profil & Skala Operasional:**  
   *"Saat ini toko berjualan di platform apa saja, dan rata-rata ada berapa pesanan per hari atau per minggu?"*
2. **Rutinitas Pencocokan Dana (Settlement vs Mutasi):**  
   *"Dalam 30 hari terakhir, seberapa sering kakak atau admin mencocokkan laporan penghasilan dari Seller Center dengan mutasi rekening bank? Biasanya dilakukan setiap kapan?"*
3. **Kejadian Terakhir Selisih Ongkir / Potongan Biaya:**  
   *"Kapan terakhir kali ada pesanan yang potongan ongkirnya (misal selisih berat volumetrik) atau potongan biaya admin/programnya terasa tidak wajar? Kira-kira berapa selisih rupiahnya per resi?"*
4. **Kejadian Terakhir Paket Retur & Cek Fisik Gudang (*Validasi Temuan Dewan `SR2`*):**  
   *"Kapan terakhir kali ada paket retur yang di sistem kurir statusnya sudah 'Terkirim ke Penjual'? Saat itu, bagaimana cara tim gudang kakak mengecek apakah barang fisiknya benar-benar sampai di rak atau tidak?"*
5. **Kerugian karena Terlewat Batas Waktu Klaim (SLA):**  
   *"Pernah tidak selisih ongkir, potongan, atau retur bermasalah itu baru ketahuan saat tutup buku—dan ternyata batas waktu pengajuan komplain/banding di platform (7–14 hari) sudah lewat? Kalau pernah, kira-kira berapa total rupiah yang hangus?"*
6. **Alat Saat Ini & Hambatan Terbesar:**  
   *"Saat ini pengecekan laporan pesanan & penghasilan pakai alat apa (Excel manual, sistem kasir/omnichannel, atau tidak dicek detail)? Bagian mana yang paling memakan waktu?"*
7. **Uji Friksi Input 2 File CSV (*Validasi Asumsi `BD2`*):**  
   *(Baru boleh ditunjukkan setelah pertanyaan 1–6 selesai)*  
   *"Kalau admin kakak cukup mengunggah 2 file ekspor yang sudah biasa diunduh dari Seller Center (Order Report & Income/Settlement Report) seminggu sekali, lalu sistem langsung menandai resi bermasalah + batas hari klaimnya serta menyiapkan draf PDF bukti banding untuk kakak cek ulang sebelum dicatat—menurut pengalaman operasional toko kakak, bagian mana yang masih terasa merepotkan?"*
8. **Kesediaan Uji Coba:**  
   *"Kalau versi prototipe awal sudah jadi akhir Desember ini, apakah kakak bersedia kami ajak coba gratis menggunakan data sampel atau data toko kakak untuk memberi masukan?"*

### Tabel Log Pencatatan Teranonimkan (Untuk Lampiran / Bab B Proposal)

| Kode | Kanal Utama | Pesanan / Minggu | Frekuensi Cek Settlement | Pernah Rugi ≥ Rp200rb / Lewat SLA? | Cara Cek Fisik Retur Hari Ini | Nominal / Catatan Kunci |
| :---: | :--- | :---: | :--- | :---: | :--- | :--- |
| `S01` | *Contoh: Shopee + TikTok* | *~150* | *1× sebulan (tutup buku)* | *Ya* | *Buku tulis / tanya staf packing* | *Rp850rb hangus karena lewat 14 hari* |
| `S02` | | | | | | |
| `S03` | | | | | | |
| `S04` | | | | | | |
| `S05` | | | | | | |

---

## BAGIAN B — Blueprint Google Form (Siap Copy-Paste ke `forms.google.com`)

### Pengaturan Umum Form
- **Judul Form:** `Survei Pengelolaan Pencairan Dana & Kendala Klaim Selisih Ongkir/Retur Seller E-Commerce (Riset Tech League 2026)`
- **Deskripsi Form:**  
  > Halo rekan pelaku usaha online! Kami tim mahasiswa (`prikitiw`) sedang melakukan riset lapangan untuk kompetisi *Software Development Tech League 2026 (GDGoC IPB University)*.  
  > Survei ini memakan waktu **2–3 menit** dan hanya menanyakan pengalaman nyata Anda dalam mengecek pencairan dana (*settlement*), selisih ongkir, dan paket retur di marketplace.  
  > **Kerahasiaan Data:** Seluruh jawaban bersifat anonim dan hanya digunakan secara agregat untuk penyusunan proposal akademik/kompetisi. Tidak ada data pribadi atau rincian akun toko yang dipublikasikan.

---

### Seksi 1 — Penyaringan & Profil Toko
1. **Apakah Anda saat ini aktif mengelola atau menjadi admin keuangan/operasional toko online di marketplace (Shopee, TikTok Shop, Tokopedia, Lazada)?** *(Pilihan Ganda — Wajib)*
   - `Ya, pemilik / pengelola toko` → *(Lanjut ke Seksi 2)*
   - `Ya, staf admin operasional / keuangan toko` → *(Lanjut ke Seksi 2)*
   - `Tidak` → *(Arahkan langsung ke Kirim Formulir / Submit)*
2. **Platform marketplace apa saja yang aktif digunakan toko Anda saat ini?** *(Kotak Centang / Checkboxes — Wajib)*
   - `Shopee`
   - `TikTok Shop / Tokopedia`
   - `Lazada`
   - `Lainnya`
3. **Rata-rata jumlah pesanan toko Anda dalam 1 minggu terakhir:** *(Pilihan Ganda — Wajib)*
   - `Di bawah 30 pesanan/minggu`
   - `30 – 100 pesanan/minggu`
   - `101 – 300 pesanan/minggu`
   - `Di atas 300 pesanan/minggu`

---

### Seksi 2 — Kebiasaan Rekonsiliasi & Pencatatan Retur
4. **Dalam 30 hari terakhir, seberapa sering toko Anda mencocokkan laporan penghasilan (Settlement) dengan mutasi rekening bank / catatan internal?** *(Pilihan Ganda — Wajib)*
   - `Setiap hari`
   - `Seminggu sekali`
   - `Sebulan sekali (saat tutup buku)`
   - `Jarang / hampir tidak pernah dicek per resi`
   - `Tidak tahu / dikelola pihak lain`
5. **Alat apa yang paling sering dipakai saat ini untuk mengecek pencairan dana & selisih potongan?** *(Pilihan Ganda — Wajib)*
   - `Cek langsung di dashboard Seller Center tanpa ekspor`
   - `Ekspor CSV/Excel lalu hitung manual`
   - `Software akuntansi / omnichannel (Jubelio, Ginee, Mekari, dll.)`
   - `Tidak ada pengecekan khusus`
6. **Saat ada paket retur berstatus "Terkirim ke Penjual" di kurir, bagaimana cara toko Anda memastikan barang fisiknya benar-benar masuk gudang?** *(Pilihan Ganda — Wajib)*
   - `Scan barcode masuk ke sistem komputer/spreadsheet`
   - `Dicatat manual di buku tulis / grup WhatsApp`
   - `Dicek visual saja saat paket datang tanpa catatan khusus`
   - `Belum pernah mengalami paket retur`

---

### Seksi 3 — Kejadian Nyata Kebocoran Dana (90 Hari Terakhir)
7. **Dalam 90 hari terakhir, kejadian mana saja yang PERNAH dialami toko Anda? (Pilih semua yang benar-benar terjadi)** *(Kotak Centang / Checkboxes — Wajib)*
   - `Potongan ongkir aktual lebih besar dari estimasi (selisih berat/volumetrik kurir)`
   - `Paket retur berstatus "terkirim balik", tetapi fisik barang tidak ditemukan / bermasalah`
   - `Pesanan berstatus "Selesai" tetapi dana pencairannya tertahan/belum masuk`
   - `Potongan biaya admin/layanan/program terasa lebih besar dari perkiraan`
   - `Tidak pernah mengalami masalah di atas dalam 90 hari terakhir` *(wajib ada untuk mencegah bias!)*
8. **Jika Anda mengalami salah satu kejadian di atas, kira-kira berapa total nilai kerugian atau selisih dana yang terjadi dalam 90 hari terakhir?** *(Pilihan Ganda — Wajib)*
   - `Tidak mengalami kerugian / Rp0`
   - `Di bawah Rp100.000`
   - `Rp100.000 – Rp500.000`
   - `Rp500.001 – Rp1.500.000`
   - `Di atas Rp1.500.000`
   - `Pernah terjadi, tetapi tidak sempat menghitung totalnya`
9. **Apakah toko Anda pernah terlambat mengajukan komplain/banding ke marketplace atau kurir karena baru sadar setelah batas waktu (7–14 hari) habis?** *(Pilihan Ganda — Wajib)*
   - `Ya, pernah lebih dari 1 kali`
   - `Ya, pernah 1 kali`
   - `Tidak pernah (selalu sempat klaim tepat waktu)`
   - `Tidak pernah mengalami masalah yang perlu diklaim`

---

### Seksi 4 — Validasi Mekanisme Solusi & Kesediaan Beta
10. **Seberapa merepotkan proses mengecek ulang ratusan baris laporan Order & Penghasilan untuk mencari selisih ongkir/retur secara manual?** *(Skala Linear 1–5 — Wajib)*  
    - `1 = Tidak merepotkan sama sekali` s.d. `5 = Sangat merepotkan & menyita waktu`
11. **Jika tersedia alat bantu yang cukup menerima 2 file ekspor standar dari Seller Center (Order Report & Income/Settlement Report), lalu otomatis menandai resi bermasalah + sisa hari batas klaimnya, namun tetap meminta konfirmasi Anda sebelum mencatat piutang & mencetak PDF surat banding—berapa tingkat minat Anda mencobanya?** *(Skala Linear 1–5 — Wajib)*  
    - `1 = Tidak berminat` s.d. `5 = Sangat berminat`
12. *(Opsional)* **Kontak WhatsApp / Email jika bersedia dihubungi untuk wawancara singkat (10–15 menit) atau akses uji coba gratis:** *(Jawaban Singkat — Tidak Wajib)*

---

## BAGIAN C — Template Pesan Broadcast (Siap Sebar)

### Versi 1: Japri Teman / Kenalan Seller
> Halo [Nama], lagi sibuk packing ya? Minta tolong bantu isi kuesioner riset lomba kampus cuma 2 menit boleh? Tentang pengalaman cek pencairan dana & selisih ongkir/retur di Shopee/TikTok Shop. Datanya anonim kok buat keperluan riset tim kami di Tech League IPB. Ini link-nya: `[LINK_GFORM]`. Makasih banyak sebelumnya!

### Versi 2: Grup Komunitas Seller / UMKM
> Permisi admin & rekan-rekan seller 🙏 Kami tim mahasiswa yang sedang riset untuk kompetisi *Software Development Tech League 2026 IPB* tentang kendala rekonsiliasi dana pencairan, selisih berat ongkir kurir, dan retur di marketplace. Mohon kesediaannya mengisi survei singkat 2 menit (100% anonim, tanpa data akun/toko): `[LINK_GFORM]`. Terima kasih banyak atas bantuannya!

---

## BAGIAN D — Checklist Pengolahan Data untuk Bab B Proposal Teknis
1. **Jangan hitung persentase dari total form mentah** jika ada responden yang memilih `"Tidak"` di Pertanyaan #1. Selalu nyatakan base responden aktifnya (misal: *"Dari 32 responden seller aktif yang disaring dari 38 pengisi..."*).
2. **Cek baris kontradiksi:** Jika ada responden memilih *"Tidak pernah mengalami masalah"* di Pertanyaan #7 tetapi mengisi kerugian *"Rp500.000"* di Pertanyaan #8, catat perlakuan datanya di catatan metodologi (jangan dihapus diam-diam).
3. **Laporkan angka jujur:** Sajikan 1 grafik batang horizontal untuk Pertanyaan #7 (jenis kebocoran yang paling sering dialami) dan 1 ringkasan temuan wawancara berkode `S01–S05`.

---

## BAGIAN E — Prompt Siap Paste untuk Fitur *"Help me create a form"* Google Forms

Salin seluruh teks di bawah ini ke kolom *"Help me create a form"* di `forms.google.com`, lalu setelah klik *Insert*, aktifkan **"Buka bagian berdasarkan jawaban"** di Pertanyaan #1 agar pilihan `"Tidak"` langsung diarahkan ke **Kirim formulir**:

```text
Buatkan kuesioner Google Form dalam Bahasa Indonesia berjudul "Survei Pengelolaan Pencairan Dana & Kendala Klaim Selisih Ongkir/Retur Seller E-Commerce (Riset Tech League 2026)".

Deskripsi form:
"Halo rekan pelaku usaha online! Kami tim mahasiswa (prikitiw) sedang melakukan riset lapangan untuk kompetisi Software Development Tech League 2026 (GDGoC IPB University). Survei ini hanya memakan waktu 2–3 menit tentang pengalaman nyata mengecek pencairan dana (settlement), selisih ongkir, dan paket retur di marketplace. Seluruh jawaban bersifat anonim dan hanya digunakan secara agregat untuk riset akademik/kompetisi."

Buat tepat 12 pertanyaan dengan tipe dan pilihan jawaban berikut:

1. [Pilihan Ganda, Wajib] Apakah Anda saat ini aktif mengelola atau menjadi admin keuangan/operasional toko online di marketplace (Shopee, TikTok Shop, Tokopedia, Lazada)?
Pilihan: Ya, pemilik / pengelola toko | Ya, staf admin operasional / keuangan toko | Tidak

2. [Kotak Centang, Wajib] Platform marketplace apa saja yang aktif digunakan toko Anda saat ini?
Pilihan: Shopee | TikTok Shop / Tokopedia | Lazada | Lainnya

3. [Pilihan Ganda, Wajib] Rata-rata jumlah pesanan toko Anda dalam 1 minggu terakhir:
Pilihan: Di bawah 30 pesanan/minggu | 30 – 100 pesanan/minggu | 101 – 300 pesanan/minggu | Di atas 300 pesanan/minggu

4. [Pilihan Ganda, Wajib] Dalam 30 hari terakhir, seberapa sering toko Anda mencocokkan laporan penghasilan (Settlement) dengan mutasi rekening bank / catatan internal?
Pilihan: Setiap hari | Seminggu sekali | Sebulan sekali (saat tutup buku) | Jarang / hampir tidak pernah dicek per resi | Tidak tahu / dikelola pihak lain

5. [Pilihan Ganda, Wajib] Alat apa yang paling sering dipakai saat ini untuk mengecek pencairan dana & selisih potongan?
Pilihan: Cek langsung di dashboard Seller Center tanpa ekspor | Ekspor CSV/Excel lalu hitung manual | Software akuntansi / omnichannel (Jubelio, Ginee, Mekari, dll.) | Tidak ada pengecekan khusus

6. [Pilihan Ganda, Wajib] Saat ada paket retur berstatus "Terkirim ke Penjual" di kurir, bagaimana cara toko Anda memastikan barang fisiknya benar-benar masuk gudang?
Pilihan: Scan barcode masuk ke sistem komputer/spreadsheet | Dicatat manual di buku tulis / grup WhatsApp | Dicek visual saja saat paket datang tanpa catatan khusus | Belum pernah mengalami paket retur

7. [Kotak Centang, Wajib] Dalam 90 hari terakhir, kejadian mana saja yang PERNAH dialami toko Anda? (Pilih semua yang benar-benar terjadi)
Pilihan: Potongan ongkir aktual lebih besar dari estimasi (selisih berat/volumetrik kurir) | Paket retur berstatus "terkirim balik", tetapi fisik barang tidak ditemukan / bermasalah | Pesanan berstatus "Selesai" tetapi dana pencairannya tertahan/belum masuk | Potongan biaya admin/layanan/program terasa lebih besar dari perkiraan | Tidak pernah mengalami masalah di atas dalam 90 hari terakhir

8. [Pilihan Ganda, Wajib] Jika Anda mengalami salah satu kejadian di atas, kira-kira berapa total nilai kerugian atau selisih dana yang terjadi dalam 90 hari terakhir?
Pilihan: Tidak mengalami kerugian / Rp0 | Di bawah Rp100.000 | Rp100.000 – Rp500.000 | Rp500.001 – Rp1.500.000 | Di atas Rp1.500.000 | Pernah terjadi, tetapi tidak sempat menghitung totalnya

9. [Pilihan Ganda, Wajib] Apakah toko Anda pernah terlambat mengajukan komplain/banding ke marketplace atau kurir karena baru sadar setelah batas waktu (7–14 hari) habis?
Pilihan: Ya, pernah lebih dari 1 kali | Ya, pernah 1 kali | Tidak pernah (selalu sempat klaim tepat waktu) | Tidak pernah mengalami masalah yang perlu diklaim

10. [Skala Linear 1 sampai 5, Wajib] Seberapa merepotkan proses mengecek ulang ratusan baris laporan Order & Penghasilan untuk mencari selisih ongkir/retur secara manual? (1 = Tidak merepotkan sama sekali, 5 = Sangat merepotkan & menyita waktu)

11. [Skala Linear 1 sampai 5, Wajib] Jika tersedia alat bantu yang menerima 2 file ekspor standar dari Seller Center (Order Report & Income/Settlement Report), lalu otomatis menandai resi bermasalah + sisa hari batas klaimnya, namun tetap meminta konfirmasi Anda sebelum mencatat piutang & mencetak PDF surat banding—berapa tingkat minat Anda mencobanya? (1 = Tidak berminat, 5 = Sangat berminat)

12. [Jawaban Singkat, Opsional] Kontak WhatsApp / Email jika bersedia dihubungi untuk wawancara singkat (10–15 menit) atau akses uji coba gratis (tidak wajib diisi):
```
