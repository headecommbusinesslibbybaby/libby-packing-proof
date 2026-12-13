# Panduan GitHub Pages + GAS + Testing — Libby Packing Proof (Opsi A)

Urutan kerja: **A. Siapkan GAS → B. Buat repo GitHub Pages → C. Isi config.js → D. Test di HP Android.**
(GAS dikerjakan duluan karena URL `/exec` dan token dibutuhkan di `config.js`.)

---

## A. GAS (Apps Script)

1. Buka project GAS Libby Proof → tempel isi tiap file ke file yang sesuai:
   | File dari saya | Tempel ke | Cara |
   |---|---|---|
   | `Code_additions.gs` | `Code.gs` | **Ganti** `doGet()` lama, tambahkan sisanya |
   | `ScanService_additions.gs` | `ScanService.gs` | Tambahkan di bawah |
   | `DriveService_additions.gs` | `DriveService.gs` | Tambahkan di bawah |
   | `LogService_additions.gs` | `LogService.gs` | Tambahkan di bawah |
   | `AdminService_additions.gs` | `AdminService.gs` | Tambahkan / ganti `getSettings`, `updateSettings` |
   Jika muncul fungsi dengan nama sama dua kali, hapus versi lama (GAS memakai yang terakhir terbaca, bisa membingungkan).
2. **Cocokkan nama Script Properties** (Project Settings → Script Properties) dengan yang dipakai kode: `SCAN_LOG_FILE_ID`, `PRODUCT_DETAIL_FILE_ID`, `ROOT_FOLDER_ID`, `APP_MODE`. Jika di Setup.gs Anda namanya lain, ganti string `getProperty('...')` di file additions.
3. Tempel fungsi `generateAndSaveToken()` (ada di `PANDUAN_IMPLEMENTASI.md`) → **Run** sekali → buka **Execution log** → salin token.
4. Run `testGetProductDetail()` dan `testGetSettings()` → pastikan hasilnya `success: true` (atau "tidak ditemukan" untuk resi tes, bukan error).
5. **Deploy → New deployment** (atau Manage deployments → edit → *New version*):
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone** (bukan "Anyone with Google account")
   - Klik Deploy → izinkan akses → **salin URL `/exec`**.
6. Tes cepat di browser PC: buka
   `URL_EXEC?action=getSettings&token=TOKEN_ANDA`
   → harus tampil JSON `{"success":true,...}`. Jika muncul halaman login Google, setting "Anyone" belum benar.

---

## B. Buat Repo GitHub Pages

1. Login ke https://github.com (buat akun jika belum ada).
2. Klik **+** (kanan atas) → **New repository**.
   - Repository name: `libby-packing-proof`
   - Visibility: **Public** (GitHub Pages gratis hanya untuk repo publik)
   - Centang **Add a README file** → **Create repository**.
3. Di halaman repo: **Add file → Upload files** → seret 3 file: `index.html`, `recording-packing.html`, `config.js` → **Commit changes**.
4. **Settings → Pages** (menu kiri):
   - Source: **Deploy from a branch**
   - Branch: **main** / folder **/(root)** → **Save**.
5. Tunggu 1–2 menit, refresh halaman Settings → Pages. Akan muncul:
   `https://USERNAME.github.io/libby-packing-proof/`

---

## C. Isi config.js

Di GitHub, buka `config.js` → ikon pensil (Edit) → ganti:
- `GAS_URL` → URL `/exec` dari langkah A5
- `API_TOKEN` → token dari langkah A3
- `STATIONS` → sesuaikan nama/jumlah station

**Commit changes.** Tunggu ±1 menit sampai Pages ter-update.

> ⚠️ Repo publik = token terlihat siapa saja yang membuka `config.js`. Untuk trial ini diterima dengan syarat token diganti berkala (jalankan ulang `generateAndSaveToken()` lalu update `config.js`). Alternatif: repo private (butuh GitHub Pro).

---

## D. Testing di HP Android (Chrome)

1. Buka `https://USERNAME.github.io/libby-packing-proof/` di Chrome HP.
2. Isi **Nama** + pilih **Station** → simpan.
3. Saat diminta izin kamera → **Izinkan**. (Harusnya muncul prompt — ini yang sebelumnya gagal di iframe GAS.)
4. Scan QR/barcode resi yang **ada di sheet Product Detail** → detail produk tampil.
5. Tekan **Mulai Rekam** → rekam 10–20 detik → **Stop/Simpan**.
6. Cek: video masuk ke folder Drive (subfolder tanggal hari ini) dan ada baris baru di **Scan Log** dengan link video.
7. Scan resi yang sama lagi → harus muncul peringatan **duplikat**.

### Jika gagal
| Gejala | Cek |
|---|---|
| Kamera tetap tidak muncul | Pastikan URL `https://`; Chrome → Setelan situs → Kamera → izinkan untuk github.io |
| "Unauthorized" | Token di `config.js` ≠ Script Property `API_SECRET_TOKEN` |
| Error fetch / CORS / halaman login | Deploy GAS belum "Anyone", atau URL bukan versi terbaru |
| Produk tidak ditemukan | Nama header kolom / Script Property ID sheet belum cocok |
| Upload gagal / lama | Lihat **Executions** di GAS; video terlalu panjang bisa melewati batas eksekusi |

Kirim screenshot error (layar HP + Executions GAS) bila ada kendala.
