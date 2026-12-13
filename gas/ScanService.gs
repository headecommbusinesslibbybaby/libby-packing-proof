// ================================================================
// SCANSERVICE.GS — Tambahkan di bawah kode yang sudah ada
// (Nama Script Properties disesuaikan dengan Setup.gs Anda:
//  MAIN_SPREADSHEET_ID dan PRODUCT_SPREADSHEET_ID)
// ================================================================

function getProductDetail(resi) {
  if (!resi) return { success: false, error: 'Resi tidak boleh kosong' };

  var resiNormalized = resi.trim().toUpperCase();

  var props       = PropertiesService.getScriptProperties();
  var pdFileId    = props.getProperty('PRODUCT_SPREADSHEET_ID');  // <-- nama sesuai Setup.gs Anda
  var pdSheetName = props.getProperty('PRODUCT_DETAIL_SHEET_NAME') || 'Product Detail';

  if (!pdFileId) return { success: false, error: 'PRODUCT_SPREADSHEET_ID belum diset di Script Properties' };

  var ss      = SpreadsheetApp.openById(pdFileId);
  var sheet   = ss.getSheetByName(pdSheetName);
  if (!sheet) return { success: false, error: 'Sheet "' + pdSheetName + '" tidak ditemukan' };

  var data     = sheet.getDataRange().getValues();
  var headers  = data[0];

  function colIdx() {
    for (var a = 0; a < arguments.length; a++) {
      var n = String(arguments[a]).toLowerCase();
      for (var i = 0; i < headers.length; i++) {
        if (String(headers[i]).toLowerCase().trim() === n) return i;
      }
    }
    for (var a = 0; a < arguments.length; a++) {
      var n = String(arguments[a]).toLowerCase();
      for (var i = 0; i < headers.length; i++) {
        var h = String(headers[i]).toLowerCase().trim();
        if (h.indexOf(n) === 0) return i;
      }
    }
    return -1;
  }

  var idxResi    = colIdx('no. resi', 'resi');
  var idxName    = colIdx('nama produk');
  var idxQty     = colIdx('qty');
  var idxVariant = colIdx('varian');
  var idxImage   = colIdx('gambar');
  var idxNotes   = colIdx('catatan khusus customer');

  if (idxResi < 0) return { success: false, error: 'Kolom "No. Resi" tidak ditemukan di sheet Product Detail' };

  var results = [];
  for (var r = 1; r < data.length; r++) {
    var rowResi = String(data[r][idxResi]).trim().toUpperCase();
    if (rowResi === resiNormalized) {
      results.push({
        resi       : resiNormalized,
        productName: idxName    >= 0 ? data[r][idxName]    : '',
        qty        : idxQty     >= 0 ? data[r][idxQty]     : '',
        variant    : idxVariant >= 0 ? data[r][idxVariant] : '',
        imageUrl   : idxImage   >= 0 ? data[r][idxImage]   : '',
        notes      : idxNotes   >= 0 ? data[r][idxNotes]   : ''
      });
    }
  }

  if (results.length === 0) {
    return { success: true, found: false, message: 'Resi tidak ditemukan di Product Detail' };
  }

  return { success: true, found: true, data: results };
}


function checkDuplicate(resi) {
  if (!resi) return { success: false, error: 'Resi tidak boleh kosong' };

  var resiNormalized = resi.trim().toUpperCase();

  var props        = PropertiesService.getScriptProperties();
  var logFileId    = props.getProperty('MAIN_SPREADSHEET_ID');  // <-- nama sesuai Setup.gs Anda
  var logSheetName = props.getProperty('SCAN_LOG_SHEET_NAME') || 'Scan Log';

  if (!logFileId) return { success: false, error: 'MAIN_SPREADSHEET_ID belum diset di Script Properties' };

  var ss    = SpreadsheetApp.openById(logFileId);
  var sheet = ss.getSheetByName(logSheetName);
  if (!sheet) return { success: true, isDuplicate: false };

  var data    = sheet.getDataRange().getValues();
  if (data.length <= 1) return { success: true, isDuplicate: false };

  var headers      = data[0];
  var hLower       = headers.map(function (h) { return String(h).toLowerCase().trim(); });
  var idxResi      = hLower.indexOf('resi');
  if (idxResi < 0) idxResi = hLower.indexOf('no. resi');
  var idxTimestamp = hLower.indexOf('timestamp');
  var idxUser      = hLower.indexOf('user');
  var idxStation   = hLower.indexOf('station');

  if (idxResi < 0) return { success: false, error: 'Kolom "Resi" tidak ditemukan di Scan Log' };

  var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');

  for (var r = data.length - 1; r >= 1; r--) {
    var rowResi = String(data[r][idxResi]).trim().toUpperCase();
    if (rowResi !== resiNormalized) continue;

    var rowDate = '';
    if (idxTimestamp >= 0 && data[r][idxTimestamp]) {
      rowDate = Utilities.formatDate(new Date(data[r][idxTimestamp]), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    }

    if (rowDate === today) {
      return {
        success: true,
        isDuplicate: true,
        existingEntry: {
          timestamp: idxTimestamp >= 0 ? String(data[r][idxTimestamp]) : '',
          user     : idxUser      >= 0 ? String(data[r][idxUser])      : '',
          station  : idxStation   >= 0 ? String(data[r][idxStation])   : ''
        }
      };
    }
  }

  return { success: true, isDuplicate: false };
}


function saveScanLog(data) {
  var props        = PropertiesService.getScriptProperties();
  var logFileId    = props.getProperty('MAIN_SPREADSHEET_ID');  // <-- nama sesuai Setup.gs Anda
  var logSheetName = props.getProperty('SCAN_LOG_SHEET_NAME') || 'Scan Log';

  if (!logFileId) return { success: false, error: 'MAIN_SPREADSHEET_ID belum diset di Script Properties' };

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (e) {
    return { success: false, error: 'Tidak bisa mendapatkan lock. Coba lagi.' };
  }

  try {
    var ss    = SpreadsheetApp.openById(logFileId);
    var sheet = ss.getSheetByName(logSheetName);
    if (!sheet) return { success: false, error: 'Sheet "' + logSheetName + '" tidak ditemukan' };

    var now       = new Date();
    var recordId  = 'REC-' + Utilities.formatDate(now, Session.getScriptTimeZone(), 'yyyyMMdd-HHmmss') + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();
    var timestamp = Utilities.formatDate(now, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');

    sheet.appendRow([
      recordId,
      timestamp,
      (data.resi || '').toUpperCase(),
      data.station      || '',
      data.user         || '',
      data.linkVideo    || '',
      data.linkVideo ? 'Active' : 'Pending',
      data.durasi       || '',
      data.uploadStatus || (data.linkVideo ? 'Success' : 'Pending'),
      data.catatan      || '',
      data.fileId       || ''
    ]);

    return { success: true, recordId: recordId, timestamp: timestamp };

  } finally {
    lock.releaseLock();
  }
}
