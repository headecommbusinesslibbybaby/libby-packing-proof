// ================================================================
// DRIVESERVICE.GS — Tambahkan di bawah kode yang sudah ada
// ================================================================

function uploadVideo(data) {
  var props        = PropertiesService.getScriptProperties();
  var rootFolderId = props.getProperty('ROOT_FOLDER_ID');  // sama dengan Setup.gs Anda

  if (!rootFolderId) return { success: false, error: 'ROOT_FOLDER_ID belum diset di Script Properties' };
  if (!data.videoBase64) return { success: false, error: 'videoBase64 tidak boleh kosong' };
  if (!data.resi) return { success: false, error: 'resi tidak boleh kosong' };

  var resiNorm = (data.resi || '').trim().toUpperCase();
  var now      = new Date();
  var timeZone = Session.getScriptTimeZone();
  var dateStr  = Utilities.formatDate(now, timeZone, 'yyyy-MM-dd');
  var timeStr  = Utilities.formatDate(now, timeZone, 'HHmmss');

  // Dapatkan atau buat subfolder tanggal (yyyy-MM-dd)
  var rootFolder  = DriveApp.getFolderById(rootFolderId);
  var dateFolders = rootFolder.getFoldersByName(dateStr);
  var dateFolder  = dateFolders.hasNext() ? dateFolders.next() : rootFolder.createFolder(dateStr);

  // Decode base64 dan upload
  var mimeType  = data.mimeType || 'video/webm';
  var extension = mimeType.split('/')[1] || 'webm';
  var fileName  = resiNorm + '_' + timeStr + '.' + extension;

  var decoded   = Utilities.base64Decode(data.videoBase64);
  var blob      = Utilities.newBlob(decoded, mimeType, fileName);
  var file      = dateFolder.createFile(blob);

  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  var fileId    = file.getId();
  var linkVideo = 'https://drive.google.com/file/d/' + fileId + '/view';

  // Simpan ke Scan Log
  var logResult = saveScanLog({
    resi        : resiNorm,
    station     : data.station  || '',
    user        : data.user     || '',
    durasi      : data.durasi   || '',
    catatan     : data.catatan  || '',
    linkVideo   : linkVideo,
    fileId      : fileId,
    uploadStatus: 'Success'
  });

  if (!logResult.success) {
    return {
      success  : false,
      error    : 'Video terupload ke Drive tapi gagal dicatat ke Scan Log: ' + logResult.error,
      fileId   : fileId,
      linkVideo: linkVideo
    };
  }

  return {
    success  : true,
    fileId   : fileId,
    linkVideo: linkVideo,
    recordId : logResult.recordId
  };
}
