// ================================================================
// LOGSERVICE.GS — Tambahkan di bawah kode yang sudah ada
// ================================================================

function getScanLog(params) {
  var props        = PropertiesService.getScriptProperties();
  var logFileId    = props.getProperty('MAIN_SPREADSHEET_ID');  // <-- nama sesuai Setup.gs Anda
  var logSheetName = props.getProperty('SCAN_LOG_SHEET_NAME') || 'Scan Log';

  if (!logFileId) return { success: false, error: 'MAIN_SPREADSHEET_ID belum diset di Script Properties' };

  var ss    = SpreadsheetApp.openById(logFileId);
  var sheet = ss.getSheetByName(logSheetName);
  if (!sheet) return { success: true, data: [] };

  var allData = sheet.getDataRange().getValues();
  if (allData.length <= 1) return { success: true, data: [] };

  var headers = allData[0];

  function colIdx() {
    for (var a = 0; a < arguments.length; a++) {
      var n = String(arguments[a]).toLowerCase();
      for (var i = 0; i < headers.length; i++) {
        if (String(headers[i]).toLowerCase().trim() === n) return i;
      }
    }
    return -1;
  }

  var idxRecordId     = colIdx('record id');
  var idxTimestamp    = colIdx('timestamp');
  var idxResi         = colIdx('resi', 'no. resi');
  var idxStation      = colIdx('station');
  var idxUser         = colIdx('user');
  var idxLinkVideo    = colIdx('link video');
  var idxStatusLink   = colIdx('status link');
  var idxDurasi       = colIdx('durasi');
  var idxUploadStatus = colIdx('upload status');
  var idxCatatan      = colIdx('catatan');

  var limit    = params.limit   || 50;
  var station  = params.station || null;
  var date     = params.date    || null;
  var timeZone = Session.getScriptTimeZone();

  var results = [];
  for (var r = allData.length - 1; r >= 1; r--) {
    var row = allData[r];

    if (station && idxStation >= 0 && String(row[idxStation]).trim() !== station) continue;

    if (date && idxTimestamp >= 0 && row[idxTimestamp]) {
      var rowDate = Utilities.formatDate(new Date(row[idxTimestamp]), timeZone, 'yyyy-MM-dd');
      if (rowDate !== date) continue;
    }

    results.push({
      recordId    : idxRecordId     >= 0 ? row[idxRecordId]           : '',
      timestamp   : idxTimestamp    >= 0 ? String(row[idxTimestamp])  : '',
      resi        : idxResi         >= 0 ? row[idxResi]               : '',
      station     : idxStation      >= 0 ? row[idxStation]            : '',
      user        : idxUser         >= 0 ? row[idxUser]               : '',
      linkVideo   : idxLinkVideo    >= 0 ? row[idxLinkVideo]          : '',
      statusLink  : idxStatusLink   >= 0 ? row[idxStatusLink]         : '',
      durasi      : idxDurasi       >= 0 ? row[idxDurasi]             : '',
      uploadStatus: idxUploadStatus >= 0 ? row[idxUploadStatus]       : '',
      catatan     : idxCatatan      >= 0 ? row[idxCatatan]            : ''
    });

    if (results.length >= limit) break;
  }

  return { success: true, data: results };
}
