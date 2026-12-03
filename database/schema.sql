PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  nama TEXT NOT NULL CHECK(length(trim(nama)) BETWEEN 1 AND 120),
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS layanan (
  id INTEGER PRIMARY KEY,
  nama TEXT NOT NULL CHECK(length(trim(nama)) BETWEEN 1 AND 240),
  judul TEXT NOT NULL CHECK(length(trim(judul)) BETWEEN 1 AND 240),
  deskripsi TEXT NOT NULL DEFAULT '',
  rincian TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(rincian) AND json_type(rincian) = 'array'),
  foto TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(foto) AND json_type(foto) = 'array'),
  urutan INTEGER NOT NULL DEFAULT 1 CHECK(urutan BETWEEN 1 AND 999),
  status_legal TEXT NOT NULL DEFAULT 'menunggu izin' CHECK(status_legal IN ('legal', 'menunggu izin')),
  aktif INTEGER NOT NULL DEFAULT 1 CHECK(aktif IN (0, 1))
);

CREATE TABLE IF NOT EXISTS proyek (
  id INTEGER PRIMARY KEY,
  layanan_id INTEGER NOT NULL REFERENCES layanan(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  nama TEXT NOT NULL CHECK(length(trim(nama)) BETWEEN 1 AND 240),
  deskripsi TEXT NOT NULL DEFAULT '',
  lokasi TEXT NOT NULL DEFAULT '',
  klien TEXT NOT NULL DEFAULT '',
  periode TEXT NOT NULL DEFAULT '',
  peran_kwp TEXT NOT NULL DEFAULT '',
  foto TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(foto) AND json_type(foto) = 'array'),
  aktif INTEGER NOT NULL DEFAULT 1 CHECK(aktif IN (0, 1))
);

CREATE INDEX IF NOT EXISTS idx_proyek_layanan ON proyek(layanan_id);
CREATE INDEX IF NOT EXISTS idx_layanan_tampilan ON layanan(aktif, urutan, id);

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

CREATE TABLE IF NOT EXISTS lowongan (
 id INTEGER PRIMARY KEY,
 posisi TEXT NOT NULL CHECK(length(trim(posisi)) BETWEEN 1 AND 240),
 lokasi TEXT NOT NULL DEFAULT '',
 tipe TEXT NOT NULL DEFAULT 'Kontrak' CHECK(tipe IN ('Tetap','Kontrak','Harian','Magang')),
 deskripsi TEXT NOT NULL DEFAULT '',
 tanggung_jawab TEXT NOT NULL DEFAULT '',
 persyaratan TEXT NOT NULL DEFAULT '',
 batas_lamaran TEXT NOT NULL DEFAULT '',
 aktif INTEGER NOT NULL DEFAULT 1 CHECK(aktif IN (0,1)),
 dibuat_pada TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS lamaran (
 id INTEGER PRIMARY KEY,
 kode_kirim TEXT NOT NULL UNIQUE,
 lowongan_id INTEGER NOT NULL REFERENCES lowongan(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 nama TEXT NOT NULL CHECK(length(trim(nama)) BETWEEN 1 AND 120),
 email TEXT NOT NULL,
 whatsapp TEXT NOT NULL,
 domisili TEXT NOT NULL DEFAULT '',
 catatan TEXT NOT NULL DEFAULT '',
 cv_nama TEXT NOT NULL,
 cv BLOB NOT NULL CHECK(length(cv) BETWEEN 1 AND 1500000),
 cv_hash TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'baru' CHECK(status IN ('baru','ditinjau','wawancara','diterima','ditolak')),
 dibuat_pada TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS statistik_event (
 id TEXT PRIMARY KEY NOT NULL,
 visitor_id TEXT NOT NULL,
 jenis TEXT NOT NULL CHECK(jenis IN ('page_view','whatsapp_click','pdf_download')),
 halaman TEXT NOT NULL CHECK(halaman IN ('/','/layanan','/detail-proyek','/karier','/detail-lowongan')),
 target_id TEXT NOT NULL DEFAULT '',
 dibuat_pada TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_lowongan_publik ON lowongan(aktif,batas_lamaran,id);
CREATE INDEX IF NOT EXISTS idx_lamaran_lowongan ON lamaran(lowongan_id,dibuat_pada);
CREATE INDEX IF NOT EXISTS idx_lamaran_status ON lamaran(status,dibuat_pada);
CREATE INDEX IF NOT EXISTS idx_statistik_tanggal ON statistik_event(dibuat_pada,jenis);
CREATE INDEX IF NOT EXISTS idx_statistik_pengunjung ON statistik_event(visitor_id,dibuat_pada);
