// ================================================================
// ADMINSERVICE.GS — Tambahkan / ganti getSettings() dan updateSettings()
// ================================================================

function getSettings() {
  var props         = PropertiesService.getScriptProperties();
  var logFileId     = props.getProperty('MAIN_SPREADSHEET_ID');  // <-- nama sesuai Setup.gs Anda
  var settingsSheet = 'Settings';

  if (!logFileId) return { success: false, error: 'MAIN_SPREADSHEET_ID belum diset di Script Properties' };

  var ss    = SpreadsheetApp.openById(logFileId);
  var sheet = ss.getSheetByName(settingsSheet);

  if (!sheet) return { success: false, error: 'Sheet "Settings" tidak ditemukan. Jalankan setup() terlebih dahulu.' };

  var data = sheet.getDataRange().getValues();

  var settingsMap = {};
  for (var r = 1; r < data.length; r++) {
    var key   = String(data[r][0]).trim();
    var value = String(data[r][1]).trim();
    if (key) settingsMap[key] = value;
  }

  return {
    success: true,
    data: {
      watermarkText : settingsMap['WATERMARK_TEXT'] || 'Libby Packing Proof',
      emailNotif    : settingsMap['EMAIL_NOTIF']    || '',
      whatsappNotif : settingsMap['WHATSAPP_NOTIF'] || '',
      appMode       : props.getProperty('APP_MODE') || 'TRIAL'
    }
  };
}


function updateSettings(data) {
  var props         = PropertiesService.getScriptProperties();
  var logFileId     = props.getProperty('MAIN_SPREADSHEET_ID');  // <-- nama sesuai Setup.gs Anda
  var settingsName  = 'Settings';

  if (!logFileId) return { success: false, error: 'MAIN_SPREADSHEET_ID belum diset di Script Properties' };

  var ss    = SpreadsheetApp.openById(logFileId);
  var sheet = ss.getSheetByName(settingsName);
  if (!sheet) return { success: false, error: 'Sheet "Settings" tidak ditemukan.' };

  var sheetData = sheet.getDataRange().getValues();

  var updates = {
    'WATERMARK_TEXT' : data.watermarkText || '',
    'EMAIL_NOTIF'    : data.emailNotif    || '',
    'WHATSAPP_NOTIF' : data.whatsappNotif || ''
  };

  for (var r = 1; r < sheetData.length; r++) {
    var key = String(sheetData[r][0]).trim();
    if (updates.hasOwnProperty(key)) {
      sheet.getRange(r + 1, 2).setValue(updates[key]);
    }
  }

  SpreadsheetApp.flush();
  return { success: true };
}
