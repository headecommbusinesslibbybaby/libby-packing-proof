// ============================================================
// config.js — Libby Packing Proof (GitHub Pages)
// WAJIB diisi setelah deploy GAS dan generate token
// ============================================================

const CONFIG = {
  // URL /exec dari deployment GAS (ganti setelah deploy)
  // Contoh: 'https://script.google.com/macros/s/AKfycb.../exec'
  GAS_URL: 'https://script.google.com/macros/s/AKfycbwY49-ZO46eDGI4r2UCa8rTQNXWhAEP0scyWSx6jvXIKp0nqTi0INLR2T57AJiTjPhL/exec',

  // Token yang dihasilkan fungsi generateAndSaveToken() di GAS
  // Jalankan fungsi itu di Apps Script Editor, lalu salin hasilnya ke sini
  API_TOKEN: '725921715a594a6590e3dfa72a223d974a8a8ac260c04121898e86c757aae02c',

  // Daftar station (sesuaikan jumlahnya)
  STATIONS: [
    'Station 1','Station 2','Station 3','Station 4',
    'Station 5','Station 6','Station 7'
  ],

  // Durasi rekam maksimum dalam detik (default 5 menit)
  MAX_DURATION: 300,
};
