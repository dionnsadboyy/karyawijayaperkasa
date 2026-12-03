-- Sudah dibuat di D1 oleh pengelola. Aman dijalankan ulang, tanpa mengubah isi data.
CREATE TABLE IF NOT EXISTS permintaan_penawaran (
  id INTEGER PRIMARY KEY,
  nama TEXT NOT NULL CHECK(length(trim(nama)) > 0),
  perusahaan TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL CHECK(length(trim(whatsapp)) > 0),
  layanan_id INTEGER NOT NULL REFERENCES layanan(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  lokasi_proyek TEXT NOT NULL DEFAULT '',
  deskripsi_kebutuhan TEXT NOT NULL CHECK(length(trim(deskripsi_kebutuhan)) > 0),
  status TEXT NOT NULL DEFAULT 'baru' CHECK(status IN ('baru', 'diproses', 'selesai')),
  dibuat_pada TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
