# Panduan Implementasi Opsi A — GAS Backend (Langkah 1)

## Ringkasan
Langkah ini menambahkan API endpoints ke GAS agar bisa dipanggil via `fetch()` dari GitHub Pages.
Tidak ada perubahan pada logika yang sudah ada — hanya menambahkan layer routing di atas service yang sudah ada.

---

## File yang Perlu Diupdate di GAS Editor

### 1. `Code.gs` → tambahkan dari `Code_additions.gs`

**Apa yang diubah:**
- Fungsi `doGet(e)` yang lama: tambahkan pengecekan `if (action)` di awal. Jika ada parameter `?action=...`, masuk mode API; jika tidak ada, serve HTML seperti biasa.
- Tambah fungsi baru: `doPost(e)`, `_jsonResponse()`, `_validateToken()`, `_handleGetAction()`, `_handlePostAction()`

**Cara aman mengedit tanpa merusak doGet lama:**
```javascript
// Tambahkan INI di awal doGet() yang sudah ada:
var action = (e.parameter || {}).action || null;
if (action) {
  var token = (e.parameter || {}).token || '';
  if (!_validateToken(token)) return _jsonResponse({ success: false, error: 'Unauthorized' });
  return _handleGetAction(action, e.parameter);
}
// ... (sisa doGet() lama tetap di bawah sini)
```

---

### 2. `ScanService.gs` → tambahkan dari `ScanService_additions.gs`

Tambahkan 3 fungsi baru:
- `getProductDetail(resi)` — lookup produk dari Sheet
- `checkDuplicate(resi)` — cek duplikat di Scan Log
- `saveScanLog(data)` — tulis baris ke Scan Log dengan LockService

> ⚠️ Jika sudah ada fungsi `saveScanLog` atau `getProductDetail`, bandingkan dulu. Gunakan versi baru jika yang lama belum ada return format `{ success, ... }`.

---

### 3. `DriveService.gs` → tambahkan dari `DriveService_additions.gs`

Tambahkan 1 fungsi baru:
- `uploadVideo(data)` — decode base64, upload ke Drive subfolder tanggal, lalu panggil `ScanService.saveScanLog()`

---

### 4. `LogService.gs` → tambahkan dari `LogService_additions.gs`

Tambahkan 1 fungsi baru:
- `getScanLog(params)` — ambil riwayat dengan filter station/date/limit

---

### 5. `AdminService.gs` → update dari `AdminService_additions.gs`

Tambah/update 2 fungsi:
- `getSettings()` — baca dari Sheet Settings, return JSON
- `updateSettings(data)` — tulis ke Sheet Settings

---

## Script Properties yang Harus Diset

Buka: **Extensions > Apps Script > Project Settings > Script Properties**

| Key | Nilai | Keterangan |
|---|---|---|
| `API_SECRET_TOKEN` | `<string random 32+ karakter>` | **WAJIB** — token autentikasi antara GitHub Pages dan GAS |
| `SCAN_LOG_FILE_ID` | `<ID Google Sheet Scan Log>` | Sudah ada dari setup sebelumnya |
| `SCAN_LOG_SHEET_NAME` | `Scan Log` | Default, bisa diubah |
| `PRODUCT_DETAIL_FILE_ID` | `<ID Google Sheet Product Detail>` | Sudah ada dari setup sebelumnya |
| `PRODUCT_DETAIL_SHEET_NAME` | `Product Detail` | Default, bisa diubah |
| `ROOT_FOLDER_ID` | `<ID folder Drive untuk video>` | Sudah ada dari setup sebelumnya |
| `APP_MODE` | `TRIAL` | Sudah ada dari setup sebelumnya |

> ⚠️ **Cocokkan nama Key dengan Setup.gs Anda.** Nama `SCAN_LOG_FILE_ID`, `PRODUCT_DETAIL_FILE_ID`, `ROOT_FOLDER_ID`, `APP_MODE` adalah asumsi karena file Setup.gs asli tidak ada di workspace ini. Jika di Script Properties Anda namanya berbeda, ganti string di `props.getProperty('...')` pada file *_additions.gs agar sama persis.
>
> Header kolom yang dibaca kode (tidak peka huruf besar/kecil):
> - **Scan Log:** `Record ID, Timestamp, Resi` (atau `No. Resi`)`, Station, User, Link Video, Status Link, Durasi, Upload Status, Catatan, File ID`
> - **Product Detail:** `No. Resi` (atau `Resi`)`, Gambar...` (mis. `Gambar (URL)`)`, Nama Produk, Qty, Varian, Catatan Khusus Customer`

**Cara generate API_SECRET_TOKEN:**
Jalankan fungsi ini sekali di GAS Editor untuk generate dan langsung simpan:
```javascript
function generateAndSaveToken() {
  var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('API_SECRET_TOKEN', token);
  console.log('Token tersimpan: ' + token);
  // SALIN token ini — akan dipakai di config.js GitHub Pages
}
```

---

## Deploy Ulang GAS

Setelah semua kode ditambahkan:
1. Klik **Deploy > Manage deployments**
2. Pilih deployment aktif, klik ikon edit (pensil)
3. Ubah versi ke **"New version"**
4. Pastikan **Execute as: Me** dan **Who has access: Anyone** (bukan "Anyone with Google account"). Tanpa "Anyone", fetch dari GitHub Pages akan diarahkan ke halaman login Google dan gagal. Keamanan API dijaga oleh `API_SECRET_TOKEN`.
5. Klik **Deploy**
6. Salin URL deployment `/exec` — ini adalah `GAS_API_URL` yang akan dipakai di GitHub Pages

---

> Catatan teknis: GAS tidak bisa membaca header kustom maupun mengatur HTTP status. Karena itu token dikirim lewat parameter `token` (GET) atau field `token` di body JSON (POST), POST dikirim **tanpa header Content-Type** (text/plain) agar tidak memicu CORS preflight, dan error dikembalikan sebagai JSON `{ "success": false, "error": "..." }`.

## Test API (di GAS Editor)

Jalankan fungsi-fungsi ini satu per satu untuk verifikasi:

```javascript
// Test getProductDetail
function testGetProductDetail() {
  var result = getProductDetail('TEST-RESI-001');
  console.log(JSON.stringify(result, null, 2));
}

// Test checkDuplicate
function testCheckDuplicate() {
  var result = checkDuplicate('TEST-RESI-001');
  console.log(JSON.stringify(result, null, 2));
}

// Test getSettings
function testGetSettings() {
  var result = getSettings();
  console.log(JSON.stringify(result, null, 2));
}
```

---

## Pola Fetch dari GitHub Pages (Preview)

Ini adalah pola yang akan dipakai di file HTML GitHub Pages:

```javascript
// config.js (di repo GitHub Pages)
const GAS_API_URL = 'https://script.google.com/macros/s/.../exec';
const API_TOKEN   = '<salin dari generateAndSaveToken()>';

// GET request (lookup produk, cek duplikat)
async function getProductDetail(resi) {
  const url = `${GAS_API_URL}?action=getProductDetail&token=${API_TOKEN}&resi=${encodeURIComponent(resi)}`;
  const res = await fetch(url);
  return res.json();
}

// POST request (upload video, simpan log)
// Content-Type TIDAK di-set manual → browser auto set text/plain → tidak ada preflight CORS
async function uploadVideo(payload) {
  const res = await fetch(GAS_API_URL, {
    method: 'POST',
    body: JSON.stringify({ action: 'uploadVideo', token: API_TOKEN, ...payload })
  });
  return res.json();
}
```

---

## Checklist Langkah 1

- [ ] Tambahkan kode ke `Code.gs` (doGet update + doPost + helpers)
- [ ] Tambahkan kode ke `ScanService.gs` (3 fungsi baru)
- [ ] Tambahkan kode ke `DriveService.gs` (uploadVideo)
- [ ] Tambahkan kode ke `LogService.gs` (getScanLog)
- [ ] Update `AdminService.gs` (getSettings, updateSettings)
- [ ] Set `API_SECRET_TOKEN` di Script Properties (jalankan `generateAndSaveToken()`)
- [ ] Deploy ulang GAS ke versi baru
- [ ] Test semua fungsi di GAS Editor
- [ ] Salin GAS URL + Token → siap untuk Langkah 2 (GitHub Pages)
