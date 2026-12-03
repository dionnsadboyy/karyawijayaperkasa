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
