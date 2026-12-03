/* Explain browser exclusions without adding synthetic visits to statistics. */
(() => {
  'use strict';
  const button = document.querySelector('#statistics-check-browser');
  const result = document.querySelector('#statistics-browser-result');
  if (!button || !result) return;
  button.addEventListener('click', async () => {
    button.disabled = true; result.textContent = 'Memeriksa pengaturan browser dan sesi admin...';
    try {
      const info = await window.KWPAnalytics.diagnose(), messages = [];
      if (info.adminExcluded) messages.push('Browser ini sedang login admin. Kunjungannya memang dikecualikan.');
      else if (info.adminExcluded === false) messages.push('Browser ini tidak memiliki sesi admin aktif.');
      if (info.browserOptOut) messages.push('Browser mengaktifkan preferensi privasi yang menonaktifkan pencatatan.');
      if (!info.enabled) messages.push('Statistik dinonaktifkan melalui halaman Privasi pada browser ini.');
      if (!info.storageAvailable) messages.push('Penyimpanan lokal diblokir. ID sementara tetap dapat dipakai, tetapi jumlah pengunjung unik dapat terhitung ulang.');
      if (!info.secureIdAvailable) messages.push('Fitur ID acak aman tidak tersedia pada browser ini.');
      if (info.connectionUnavailable) messages.push('Status server belum dapat diperiksa. Periksa koneksi lalu coba kembali.');
      else if (!info.browserOptOut && info.enabled && info.secureIdAvailable) messages.push('Pengaturan browser mendukung pencatatan pengunjung umum.');
      result.textContent = messages.join(' ');
    } catch { result.textContent = 'Pemeriksaan belum berhasil. Muat ulang halaman lalu coba kembali.'; }
    finally { button.disabled = false; }
  });
})();
