# KWP website dan admin P2

Source HTML/CSS/JavaScript untuk repository GitHub KWP dan Cloudflare Pages,
backend `_worker.js` serta D1 binding `DB`. Tidak memerlukan build atau framework
untuk produksi. Mulai dari [BACA_DULU_P2.txt](BACA_DULU_P2.txt).

## Upgrade dan database

Jalankan `database/migrations/003_p2_statistik_karier.sql` di Console D1 sebelum
push source. Migrasi idempoten menambah `lowongan`, `lamaran`, `statistik_event`
dan indeks. Empat tabel P1 beserta data dan kolomnya tetap dipertahankan.
Total tujuh tabel. `database/schema.sql` tersedia untuk lingkungan baru.
Akun, binding, secret dan foto yang sudah ada tidak perlu diatur ulang.

## Filter proyek dan PDF

Navbar Proyek tetap menuju section di bawah layanan. Filter memakai ID layanan
yang dipublikasikan, mendukung Semua proyek dan kondisi kategori tanpa dokumentasi.
Tautan detail mempertahankan ID proyek D1. Pilihan filter dicatat pada query
`proyek_kategori`, terpisah dari query kategori panel layanan.

PDF tersedia pada profil dan footer: `assets/docs/Company_Profile_KWP_2026.pdf`.
File mengikuti materi final. Tujuh halaman pertama identik secara visual dengan
sumber, halaman kontak memakai nomor dan domain aktif. Tidak ada gambar baru.
Referensi desain dan PDF lama tidak disajikan melalui route publik `/referensi/*`.

## Karier dan lamaran

`karier.html` menampilkan lowongan aktif yang belum lewat tanggal penutupan WIB.
`detail-lowongan.html?id=<id>` memakai satu template posisi dan formulir lamaran.
Pelamar mengisi nama, email, WhatsApp, domisili opsional, catatan opsional,
persetujuan pemrosesan lamaran, serta CV PDF maksimal 1.500.000 byte.
Tidak ada akun pelamar, Google Sign-In atau lowongan contoh pada data produksi.

Lamaran dikirim atomik sebagai JSON berkas base64, lalu CV disimpan sebagai BLOB
D1 tanpa encoding base64 tambahan. Request dibatasi 2.064.000 byte. Header PDF,
bagian akhir, nama file dan ukuran diperiksa; ini validasi format dasar, bukan
pemindaian antivirus atau pembuktian seluruh struktur internal PDF.
Kode UUID pengiriman mencegah lamaran ganda saat retry dengan isi yang sama.
Data berbeda dengan kode sama ditolak. Formulir tetap berisi ketika terjadi error.

Admin mempunyai menu Lowongan dan Lamaran. Lowongan mendukung CRUD, tanggal,
aktif/nonaktif, detail dan pencarian. Lamaran mendukung pencarian, filter posisi,
filter status, detail, unduh CV privat, ubah status dan hapus dengan konfirmasi.
Status: Baru, Ditinjau, Wawancara, Diterima, Ditolak. Status tidak mengirim email.
CV tidak disertakan pada respons daftar atau endpoint publik. Unduh berkas
memerlukan cookie admin, memberi header attachment/no-store/nosniff dan sandbox.
Hapus lamaran menghapus BLOB pada row yang sama. FK RESTRICT mempertahankan
riwayat: lowongan yang masih memiliki lamaran disarankan dinonaktifkan.

## Statistik

`assets/js/analytics.js` membuat ID browser acak yang disimpan di localStorage
hingga sekitar 90 hari. Script mengirim event ID, visitor ID, jenis aktivitas,
path yang diizinkan dan target ID proyek/lowongan. Waktu berasal dari server.
Tabel tidak memuat nama, email, alamat IP, isi CV/formulir atau akun Google.
Browser dengan storage terblokir memakai ID sementara dan dapat menaikkan estimasi
pengunjung pada kunjungan berikutnya. ID acak merupakan pengenal browser,
bukan identitas orang dan bukan janji anonimitas mutlak.

Event yang diterima: `page_view`, `whatsapp_click`, `pdf_download`.
ID event mencegah hitungan ganda untuk event yang sama. Path dibatasi, target
proyek/lowongan divalidasi. Admin dengan sesi login valid dikecualikan.
Preferensi footer Privasi dapat menghentikan pencatatan berikutnya; Do Not Track
atau Global Privacy Control yang tersedia di browser juga menonaktifkannya.
Pencatatan statistik ini tidak memakai cookie pengunjung atau Google Sign-In.
Cookie login admin P1 tetap digunakan hanya untuk akses admin.

Menu Statistik merangkum 1/7/30 hari dalam WIB: pengunjung unik perkiraan,
tayangan, klik WhatsApp, klik unduh PDF, penawaran dan lamaran tersimpan.
Grafik harian memiliki tabel angka alternatif. Penawaran/lamaran berasal dari
row operasional yang masih tersimpan, sehingga menghapus row mengubah hitungan.
Klik WhatsApp tidak membuktikan chat terkirim; klik PDF tidak menjamin unduhan
selesai. Statistik bukan pembuktian identitas atau konversi penjualan.

Pembersihan event lebih lama dari 90 hari dicoba ketika endpoint statistik
menerima aktivitas, maksimal sekitar sekali per jam per isolate. Bukan cron.
Tidak ada data kunjungan masa lalu atau angka contoh. Data aktivitas dari browser
bisa diblokir atau dimanipulasi, sehingga angka tidak dijamin bebas bot.

## API P2

- `GET /api/public/lowongan`: hanya lowongan terbuka.
- `POST /api/public/lamaran`: validasi, CV, persetujuan dan kode retry.
- `POST /api/public/statistik`: event aktivitas yang diizinkan.
- `GET /api/admin/karier`: metadata lowongan dan lamaran tanpa isi CV.
- `POST/PUT/DELETE /api/admin/lowongan[/:id]`: pengelolaan posisi.
- `PUT/DELETE /api/admin/lamaran/:id`: status dan penghapusan.
- `GET /api/admin/lamaran/:id/cv`: unduh CV privat.
- `GET /api/admin/statistik?days=1|7|30`: ringkasan terbatas untuk admin.

Mutasi memeriksa Origin dan batas ukuran. Semua query data menggunakan parameter.
Batas dasar per isolate: lima lamaran/IP/jam dan 120 event/IP/menit. IP hanya
menjadi kunci pembatas sementara di memori, tidak masuk tabel statistik.
Pembatas ini bukan proteksi spam terdistribusi. Tidak ada layanan berbayar,
Turnstile, konfigurasi R2, notifikasi otomatis atau portal klien tambahan.

## Batas penyimpanan dan referensi implementasi

CV 1,5 MB berada di bawah batas row/BLOB D1 2 MB. Banyak CV tetap memakan kuota
penyimpanan database. Hapus data yang tidak lagi dibutuhkan sesuai kebijakan
pengelola, dan pertimbangkan R2 untuk volume berkas lebih besar.

- [D1 type conversion: ArrayBuffer/typed array menjadi BLOB](https://developers.cloudflare.com/d1/worker-api/)
- [D1 row dan storage limits](https://developers.cloudflare.com/d1/platform/limits/)

## SEO dan tampilan

Tema, aset, typing hero dan navbar menggulung tetap dipertahankan dari P1.
Breakpoint navigasi disesuaikan agar menu Karier tetap muat.
Detail lowongan memiliki metadata di Worker dan canonical sesuai ID publik.
Lowongan tertutup/tidak tersedia mendapat 404 dan noindex. Sitemap hanya
memuat posisi aktif yang belum lewat batas tanggal. Data pelamar tidak masuk sitemap.
Halaman privasi menjelaskan penggunaan data dan preferensi pencatatan.

## Pengujian

Node 24 dengan SQLite/Web Crypto. Tes DOM dan CSS memakai happy-dom 21.0.4
beserta dependency css-tree di lingkungan QA, bukan dependency produksi.
Jika dependency ada di lokasi terpisah, set KWP_DOM_TEST_MODULE ke entry
`happy-dom/lib/index.js`.

```sh
node --test tests/*.test.mjs
```

Laporan: `quality-check/p2-results.json`, `quality-check/p2-pdf-results.json`.
Laporan P0/P1/V1/V3 merupakan riwayat. Pemeriksaan visual browser dan D1 produksi
belum terverifikasi. HTML file/Python statis tidak menyediakan API login dan CRUD.
