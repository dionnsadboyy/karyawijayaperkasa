ADMIN KWP - PETUNJUK P1 UNTUK AKUN YANG SUDAH ADA

Login > Dashboard > Permintaan penawaran.
Klik Detail untuk membaca kebutuhan, lalu pilih Baru, Diproses, atau Selesai.
Klik Simpan status. Tombol Buka WhatsApp hanya membuka kontak pemohon;
tidak mengirim pesan otomatis. Hapus memerlukan konfirmasi.
Muat ulang mengambil permintaan terbaru dari server.

Layanan dan Proyek tetap dikelola melalui menu masing-masing.
Foto pertama proyek menjadi sampul dan foto besar pada halaman detail.
Deskripsi proyek dapat memuat lingkup, proses dan hasil yang didukung bukti.
Lokasi, klien, periode dan peran yang belum diketahui boleh dikosongkan.
Status perizinan layanan memiliki dua pilihan: Legal / Menunggu izin.
Status ini terpisah dari Aktif/Nonaktif.

Database produksi sudah memiliki status_legal dan tabel permintaan_penawaran
berdasarkan hasil Console D1 yang Anda kirim. Jangan ulang setup atau impor.
Petunjuk pemasangan source terbaru: ../BACA_DULU_P1.txt.

REFERENSI TEKNIS UNTUK LINGKUNGAN BARU SAJA
Bagian berikut menjelaskan penyiapan awal. Lewati untuk akun/database lama.

ADMIN KWP - INTEGRASI CLOUDFLARE D1

STATUS KODE
Login dan CRUD menggunakan API server. Data tidak memakai sessionStorage lagi.
Website publik membaca layanan/proyek aktif dari D1.
Konfigurasi produksi dan verifikasi deployment masih harus diselesaikan.

HALAMAN
/admin/login.html       Login akun admin.
/admin/setup.html       Pembuatan akun pertama dengan kode penyiapan privat.
/admin/dashboard.html   Ringkasan penawaran baru, layanan dan proyek.
/admin/penawaran.html    Detail pesan, status tindak lanjut dan hapus.
/admin/layanan.html      Kelola kategori layanan.
/admin/proyek.html       Kelola dokumentasi proyek.

KONFIGURASI CLOUDFLARE
1. Proyek Pages: karyawijayaperkasa, repo dionnsadboyy/karyawijayaperkasa.
2. Database D1 kwp-db sudah dibuat, ID:
   c2a1a87a-ce14-4eb5-b2ff-f9e7d171cd23
3. Untuk DATABASE BARU, jalankan database/schema.sql di console D1. Skrip idempoten dan tidak
   mengisi data contoh. Database produksi yang sekarang sudah dikonfirmasi oleh pengelola.
4. Pages > Settings > Bindings: binding DB menuju kwp-db.
5. Pages > Settings > Variables and Secrets: buat SESSION_SECRET dan
   SETUP_TOKEN sebagai secret acak yang berbeda, masing-masing minimal
   32 karakter. Jangan masukkan nilai rahasia ke GitHub atau berkas publik.
6. Deploy commit yang memuat _worker.js dan _routes.json di output website.
7. Buka /admin/setup.html, masukkan kode SETUP_TOKEN, lalu buat nama,
   email, dan kata sandi admin minimal 14 karakter. Jangan memakai kata
   sandi contoh. Halaman ini berhenti menerima akun setelah admin pertama ada.
8. Setelah akun dibuat, hapus secret SETUP_TOKEN dan redeploy.

DATA AWAL DAN IMPOR FOTO
Saat membuat akun pertama di /admin/setup.html, penyiapan memindahkan lima
kategori layanan dan dua dokumentasi proyek dari assets/js/data.js.
Foto dibaca dari aset WebP website yang sama, tanpa generate atau kompresi
ulang, lalu disimpan sebagai data gambar pada kolom foto JSON di D1.
Total 17 penggunaan foto, dari 15 file foto unik untuk layanan/proyek.
Cover, profil, kemitraan, dan elemen gambar statis tetap memakai berkas
aset website, sesuai cakupan admin layanan/proyek dan skema empat tabel.
Nilai metadata proyek yang masih bertuliskan Belum diisi/dikonfirmasi
menjadi kolom kosong, bukan dikarang sebagai informasi proyek nyata.

Endpoint /api/bootstrap/import memerlukan kode SETUP_TOKEN yang sama,
memeriksa asal request, dan berhenti setelah akun pertama ada. Impor bisa
diulang jika jaringan terputus. Record dengan ID sama dan isi identik
dilewati; ID yang isinya berbeda ditolak tanpa menimpa data.
Tidak ada isi data akun, layanan, atau proyek yang dihapus saat impor.
Setelah setup, layanan/proyek aktif di D1 menjadi sumber halaman publik.

FOTO
Tanpa binding MEDIA, foto teroptimasi disimpan di kolom foto JSON di D1.
Batas gabungan foto per data 1,8 MB, di bawah batas baris D1 2 MB.
Maksimal 12 foto per data; dua foto layanan pertama dipakai untuk latar.
Foto proyek pertama menjadi sampul.
Dukungan R2 opsional sudah tersedia: bila diperlukan, buat bucket dan pasang
binding MEDIA. Tidak ada bucket R2 atau langganan berbayar yang dibuat
sebagai bagian pengerjaan ini. Binding ini tidak menambah tabel D1.

KEAMANAN DAN BATASNYA
Password menggunakan PBKDF2-SHA256 dengan salt acak, 100.000 iterasi.
Sesi bertanda tangan memakai cookie Secure, HttpOnly, SameSite=Strict.
Mutasi memeriksa Origin, query memakai parameter, relasi memakai FK RESTRICT.
Password/hash tidak dikirim dalam API data admin. File gambar diperiksa
berdasarkan signature; SVG dan alamat eksternal ditolak.
Pembatas percobaan login dalam kode berlaku per isolate Worker, bukan
pembatas global lintas semua isolate. Untuk proteksi login dari serangan
terdistribusi, tambahkan Turnstile atau rate limiting Cloudflare yang sesuai.
Logout menghapus cookie browser. Token sesi yang disalin sebelumnya tetap
berlaku sampai habis masa 8 jam, kecuali hash password atau signing secret
berubah. Tidak ada tabel sesi tambahan pada skema empat tabel ini.

PENGUJIAN
Backend: node --test tests/backend.test.mjs (Node 24+, SQLite bawaan).
Antarmuka: install dependency pengujian saja, tanpa build aplikasi:
  npm install --no-save --no-package-lock happy-dom@21.0.4
  node --test tests/frontend.test.mjs
Berkas quality-check bawaan versi UI V1 adalah catatan historis.
Status integrasi terbaru tercatat pada INTEGRASI_D1_STATUS.json di root.

MENJALANKAN LOKAL
Berkas HTML yang dibuka melalui file:// atau server Python statis tidak
menyediakan API database. Untuk integrasi, gunakan deployment Pages atau
Wrangler Pages dev dengan binding D1 lokal dan secret pengembangan terpisah.
BUKA_ADMIN.bat dan buka_admin.py adalah helper historis pratinjau V1 saja.
