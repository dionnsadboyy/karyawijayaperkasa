-- DATABASE KWP YANG SUDAH ADA: jalankan file ini SATU KALI sebelum deploy P0.
-- Database baru: gunakan database/schema.sql, jangan jalankan ALTER ini lagi.
-- Tidak mengubah users, proyek, foto, ID, atau status aktif/nonaktif.

ALTER TABLE layanan ADD COLUMN status_legal TEXT NOT NULL DEFAULT 'menunggu izin'
  CHECK(status_legal IN ('legal', 'menunggu izin'));

-- Rapikan hanya judul rincian K3 bawaan yang masih sama persis dengan paket lama.
-- Rincian lain dan judul yang sudah diedit admin tetap dipertahankan.
UPDATE layanan
SET rincian = (
  SELECT json_group_array(json(
    CASE
      WHEN json_extract(item.value, '$.judul') = 'Kepatuhan Penuh Standar K3 (HSE)'
        THEN json_set(item.value, '$.judul', 'Penerapan Standar K3 (HSE)')
      ELSE item.value
    END
  ))
  FROM json_each(layanan.rincian) AS item
)
WHERE EXISTS (
  SELECT 1 FROM json_each(layanan.rincian) AS item
  WHERE json_extract(item.value, '$.judul') = 'Kepatuhan Penuh Standar K3 (HSE)'
);
