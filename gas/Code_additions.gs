// ================================================================
// CODE.GS — TAMBAHAN UNTUK OPSI A (GitHub Pages + GAS Backend)
// ================================================================
// PETUNJUK: Tambahkan kode ini ke Code.gs yang sudah ada.
// - Ganti fungsi doGet() lama dengan yang baru di bawah.
// - Fungsi doPost(), _jsonResponse(), _validateToken(),
//   _handleGetAction(), _handlePostAction() semuanya BARU (tambahkan).
// ================================================================

// ----------------------------------------------------------------
// HELPER: JSON Response
// Semua API endpoint mengembalikan format ini.
// ----------------------------------------------------------------
function _jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// ----------------------------------------------------------------
// HELPER: Validasi API Token
// Token disimpan di Script Properties dengan key: API_SECRET_TOKEN
// Cara set: Extensions > Apps Script > Project Settings > Script Properties
//           Tambah property: API_SECRET_TOKEN = <string random min 32 karakter>
// ----------------------------------------------------------------
function _validateToken(token) {
  var storedToken = PropertiesService.getScriptProperties().getProperty('API_SECRET_TOKEN');
  if (!storedToken) {
    // Jika token belum diset di Script Properties, tolak semua request
    // (jangan lupa set tokennya sebelum deploy!)
    console.warn('[API] API_SECRET_TOKEN belum diset di Script Properties!');
    return false;
  }
  return token === storedToken;
}

// ----------------------------------------------------------------
// doGet(e) — Handler untuk:
//   1. API GET requests dari GitHub Pages (ada parameter ?action=...)
//   2. Serve HTML seperti biasa (tidak ada parameter action)
//
// CATATAN CORS:
//   GAS mengizinkan GET dari origin manapun saat deploy "Anyone can access".
//   Tidak perlu header CORS tambahan untuk GET requests.
// ----------------------------------------------------------------
function doGet(e) {
  var params = e.parameter || {};
  var action = params.action || null;

  // --- MODE API: request dari GitHub Pages ---
  if (action) {
    var token = params.token || '';
    if (!_validateToken(token)) {
      return _jsonResponse({ success: false, error: 'Unauthorized' });
    }
    return _handleGetAction(action, params);
  }

  // --- MODE HTML: serve halaman web biasa ---
  // (Pertahankan behavior lama; sesuaikan nama file HTML jika berbeda)
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle('Libby Packing Proof')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// ----------------------------------------------------------------
// doPost(e) — Handler untuk POST requests dari GitHub Pages
//
// CATATAN CORS untuk POST:
//   Agar tidak ada preflight CORS (OPTIONS), frontend HARUS mengirim
//   dengan Content-Type: 'text/plain' (bukan application/json).
//   Body tetap JSON string. GAS membaca dari e.postData.contents
//   lalu di-parse dengan JSON.parse().
//
// Contoh fetch dari frontend:
//   fetch(GAS_URL, {
//     method: 'POST',
//     body: JSON.stringify({ action: 'saveScanLog', token: API_TOKEN, ...data }),
//     // JANGAN tambahkan headers: { 'Content-Type': 'application/json' }
//     // Biarkan browser set Content-Type: text/plain otomatis
//   });
// ----------------------------------------------------------------
function doPost(e) {
  var body = {};
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return _jsonResponse({ success: false, error: 'Invalid JSON body: ' + err.message });
  }

  var token = body.token || '';
  if (!_validateToken(token)) {
    return _jsonResponse({ success: false, error: 'Unauthorized' });
  }

  var action = body.action || '';
  return _handlePostAction(action, body);
}

// ----------------------------------------------------------------
// Router GET Actions
// ----------------------------------------------------------------
function _handleGetAction(action, params) {
  try {
    switch (action) {

      // Lookup detail produk dari Sheet "Product Detail"
      // Params: ?action=getProductDetail&token=...&resi=SPXID...
      case 'getProductDetail':
        if (!params.resi) return _jsonResponse({ success: false, error: 'Parameter resi diperlukan' });
        return _jsonResponse(getProductDetail(params.resi));

      // Cek apakah resi sudah pernah direkam hari ini
      // Params: ?action=checkDuplicate&token=...&resi=SPXID...
      case 'checkDuplicate':
        if (!params.resi) return _jsonResponse({ success: false, error: 'Parameter resi diperlukan' });
        return _jsonResponse(checkDuplicate(params.resi));

      // Ambil data riwayat scan log
      // Params: ?action=getScanLog&token=...&limit=50&station=1&date=2026-12-11
      case 'getScanLog':
        return _jsonResponse(getScanLog({
          limit  : parseInt(params.limit)  || 50,
          station: params.station          || null,
          date   : params.date             || null
        }));

      // Ambil pengaturan Admin (watermark, email notif, dll.)
      // Params: ?action=getSettings&token=...
      case 'getSettings':
        return _jsonResponse(getSettings());

      default:
        return _jsonResponse({ success: false, error: 'Unknown action: ' + action });
    }
  } catch (err) {
    console.error('[doGet] action=' + action + ' error: ' + err.message + '\n' + err.stack);
    return _jsonResponse({ success: false, error: err.message });
  }
}

// ----------------------------------------------------------------
// Router POST Actions
// ----------------------------------------------------------------
function _handlePostAction(action, body) {
  try {
    switch (action) {

      // Simpan entry ke Scan Log (tanpa upload video)
      // Body: { action, token, resi, station, user, durasi, catatan }
      case 'saveScanLog':
        return _jsonResponse(saveScanLog(body));

      // Upload video base64 ke Drive + simpan ke Scan Log
      // Body: { action, token, resi, station, user, videoBase64, mimeType, durasi }
      case 'uploadVideo':
        return _jsonResponse(uploadVideo(body));

      // Update pengaturan Admin
      // Body: { action, token, watermarkText, emailNotif, whatsappNotif }
      case 'updateSettings':
        return _jsonResponse(updateSettings(body));

      default:
        return _jsonResponse({ success: false, error: 'Unknown action: ' + action });
    }
  } catch (err) {
    console.error('[doPost] action=' + action + ' error: ' + err.message + '\n' + err.stack);
    return _jsonResponse({ success: false, error: err.message });
  }
}
