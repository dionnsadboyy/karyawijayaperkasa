# KWP website dan admin P1

HTML, CSS, dan JavaScript dengan Cloudflare Pages Worker `_worker.js` dan D1
binding `DB`. Petunjuk upgrade: [BACA_DULU_P1.txt](BACA_DULU_P1.txt).
Tidak memerlukan build, framework, atau instalasi dependency untuk produksi.
Deploy melalui repository GitHub KWP yang sama.

## Alur publik

Beranda menampilkan profil, layanan, dokumentasi proyek, skema kerja sama,
tahapan kerja, dan kontak. Navbar Proyek menuju `index.html#proyek`.
Kartu dokumentasi mengarah ke `detail-proyek.html?id=<id D1>`.
Satu template detail menampilkan foto, deskripsi, dan fakta yang tersedia.
Foto dibuka melalui dialog dengan navigasi keyboard dan pengembalian fokus.
Data yang tidak tersedia tidak ditampilkan sebagai klaim atau kotak kosong.

Tombol Minta penawaran pada layanan menuju formulir di Hubungi Kami dan
memilihkan kategorinya. Formulir mengirim nama, perusahaan opsional, WhatsApp,
layanan, lokasi opsional, dan kebutuhan ke server. Pengunjung tidak membuat akun.
Nomor referensi tampil setelah server mengonfirmasi penyimpanan.
Formulir tidak menyimpan data pribadi ke localStorage atau sessionStorage.
Saat jaringan bermasalah, isian tetap berada di halaman untuk diperiksa pengguna.

## Alur admin

Login menggunakan akun lama. Layanan dan proyek tetap mendukung CRUD serta
aktif/nonaktif. Status perizinan layanan tetap terpisah dari visibilitas.
Menu Permintaan penawaran mendukung daftar, pencarian, filter status, detail,
ubah status Baru/Diproses/Selesai, dan hapus dengan konfirmasi.
Dashboard menghitung permintaan Baru. Data dimuat saat halaman dibuka;
tombol Muat ulang tersedia di inbox. Tidak ada polling atau notifikasi realtime.

## Database yang sudah berjalan

User sudah mengirim hasil sukses Console D1 untuk migrasi P0 dan pembuatan
`permintaan_penawaran`. Tidak perlu mengulang ALTER, setup atau impor foto.
File `database/migrations/002_p1_permintaan_penawaran.sql` memakai schema
CREATE IF NOT EXISTS yang sama dan aman bila dibutuhkan pada lingkungan lain.
Database baru menggunakan `database/schema.sql` dengan empat tabel:
`users`, `layanan`, `proyek`, dan `permintaan_penawaran`.
Semua hubungan ke layanan memakai foreign key RESTRICT. Layanan yang memiliki
pesan penawaran disarankan dinonaktifkan untuk menjaga riwayatnya.

Foto real lama tetap tersimpan pada JSON foto D1, maksimal 1,8 MB per record.
Aset statis tetap memakai berkas website asli. R2 melalui binding MEDIA
masih opsional. Paket tidak mengubah konfigurasi Cloudflare atau data produksi.

## API

- `GET /api/public/content`: hanya layanan dan proyek yang dipublikasikan.
- `POST /api/public/penawaran`: formulir publik, validasi server, hasil referensi saja.
- `GET /api/admin/data`: layanan, proyek, penawaran dan identitas admin setelah login.
- `PUT /api/admin/penawaran/:id`: ubah status saja, tidak menimpa pesan asli.
- `DELETE /api/admin/penawaran/:id`: hapus pesan setelah konfirmasi antarmuka.
- Endpoint CRUD layanan/proyek, auth dan unggahan tetap tersedia.

Mutasi memeriksa Origin, memakai query parameter, dan membatasi ukuran request.
Formulir memiliki honeypot serta pembatas lima kiriman/15 menit per IP dalam
satu isolate Worker. Ini pembatas dasar, bukan anti-spam terdistribusi.
Cookie sesi tetap Secure/HttpOnly/SameSite Strict. Data penawaran tidak pernah
masuk endpoint publik. Tidak ada nilai secret atau kredensial produksi di source.

## Konten dan SEO

Hero memperjelas struktur baja, pekerjaan spesialis dan koordinasi perencanaan
hingga pelaksanaan. Foto proyek memakai dokumentasi yang sudah disediakan.
Tidak ada penambahan sertifikasi, tahun pengalaman, klien atau hasil terukur
selain yang diisi berdasarkan bukti. Admin dapat melengkapi lingkup/hasil pada
deskripsi proyek dan peran KWP pada kolom yang sudah ada.

Title, description, canonical, Open Graph dan Organization memakai domain aktif
`karyawijayaperkasa.pages.dev`. Metadata detail proyek juga dirender di Worker
untuk URL ID numerik, tanpa perlu menunggu JavaScript crawler. Proyek tidak
tersedia mendapat 404 dan noindex. Alias lama tetap diproses di frontend.
`/sitemap.xml` memuat halaman utama, layanan, dan proyek aktif dengan kategori aktif.
Admin diberi noindex. Domain .com tidak diaktifkan oleh paket ini.

## Validasi dan batasnya

Jalankan Node 24 atau versi dengan `node:sqlite` dan Web Crypto.
Tes DOM membutuhkan happy-dom 21.0.4 di lingkungan QA, bukan dependency produksi.
Jika dipasang terpisah, arahkan KWP_DOM_TEST_MODULE ke `happy-dom/lib/index.js`.

```sh
node --test tests/*.test.mjs
```

Laporan terbaru: `quality-check/p1-results.json`.
Laporan P0/V1/V3 adalah riwayat, bukan bukti verifikasi P1.
Tes otomatis memakai Worker dan SQLite lokal serta DOM terisolasi.
Pemeriksaan visual browser dan pengiriman ke D1 produksi belum dilakukan.
File BAT/Python lama hanya pratinjau statis dan tidak menyediakan API login/CRUD.
