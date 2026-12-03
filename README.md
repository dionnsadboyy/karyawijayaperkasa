# KWP website dan admin P0

Project HTML, CSS, dan JavaScript untuk Cloudflare Pages. Backend menggunakan
`_worker.js` dengan binding D1 `DB`. Mulai dari [BACA_DULU_P0.txt](BACA_DULU_P0.txt)
untuk memperbarui project yang sudah berjalan.

## Perubahan P0

- Hapus baris divisi teknis dan desain pada kontak publik. Materi hubungan
  internal polaruang.studio pada profil dan layanan dipertahankan.
- WhatsApp `083865639264`, dinormalisasi menjadi `6283865639264` pada tautan wa.me.
- Alamat publik saat ini `https://karyawijayaperkasa.pages.dev/`.
  Domain `.com` baru rencana pemindahan, belum menjadi tautan publik aktif.
- Tambah satu kolom `layanan.status_legal`, dengan nilai `legal` atau
  `menunggu izin`. Nilai awal untuk data lama dan baru adalah `menunggu izin`.
- Admin mengubah status melalui Edit layanan. Status terlihat di daftar,
  ringkasan detail admin, dan kanan bawah setiap panel layanan publik.
- Status perizinan tidak mengubah Aktif/Nonaktif. Layanan aktif yang masih
  menunggu izin tetap tampil dengan badge Menunggu izin.
- Redaksi menjadi Komitmen Mutu & Ketepatan Waktu, Penerapan Standar K3,
  dan spesifikasi material sesuai kebutuhan dan standar proyek.

## Database lama

Jalankan `database/migrations/001_p0_status_legal.sql` sekali sebelum deploy.
Migrasi menambah tepat satu kolom, mempertahankan seluruh tabel, ID, akun,
foto, proyek, dan hubungan layanan. Judul K3 bawaan diperbarui hanya jika
masih sama persis dengan sumber lama. Teks khusus yang sudah diedit admin
tidak ditimpa.

Jangan mengulang ALTER setelah kolom ada. Migrasi bukan reset atau impor data.
Tidak perlu kembali ke halaman setup, membuat akun baru, atau mengimpor foto.

## Database baru

Gunakan `database/schema.sql`, hubungkan D1 dengan nama binding `DB`, dan
isi `SESSION_SECRET` serta `SETUP_TOKEN` melalui pengaturan secret Cloudflare.
Nilai secret tidak disertakan di project. Jalankan penyiapan akun pertama
melalui `/admin/setup.html`; impor sumber foto hanya berlaku pada penyiapan
awal tersebut. Instruksi rinci tersedia pada `admin/README.txt`.

## Pengujian

Node 24 atau versi yang menyediakan `node:sqlite` dan Web Crypto.
Untuk pengujian DOM, sediakan happy-dom di lingkungan QA terpisah dan set
`KWP_DOM_TEST_MODULE` ke file `happy-dom/lib/index.js` bila paket tidak berada
di node_modules project.

```sh
node --test tests/*.test.mjs
```

Lihat `quality-check/p0-results.json` untuk hasil dan batas verifikasi P0.
Laporan lama V1/V3 adalah riwayat versi sebelumnya. File BUKA_WEBSITE.bat,
admin/BUKA_ADMIN.bat, dan server Python lama hanya untuk pratinjau statis;
login dan CRUD memerlukan runtime Pages, bukan server statis.

P0 tidak menambah kelola akun admin, dashboard klien, formulir penawaran,
rekrutmen, atau fitur P1/P2 lainnya.
