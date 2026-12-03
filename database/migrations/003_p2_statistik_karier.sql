-- Upgrade P1 ke P2. Hanya menambah tiga tabel dan indeks. Aman dijalankan ulang.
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
