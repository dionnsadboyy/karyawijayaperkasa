ADMIN KWP - HTML / CSS / JAVASCRIPT - V1

CARA MEMASANG
Ekstrak folder admin ke root website KWP, sejajar dengan index.html publik.
Seluruh aset admin ada di dalam admin/assets. Tidak perlu npm atau build.
Website publik yang sudah disetujui tidak diubah.

CARA MEMBUKA
Pilihan 1: klik BUKA_ADMIN.bat (Windows, membutuhkan Python 3).
Pilihan 2: buka root website di VS Code, jalankan Live Server,
          lalu akses /admin/login.html.
Pilihan 3: dari root website jalankan python -m http.server 8080,
          lalu buka http://localhost:8080/admin/login.html.
Klik ganda login.html juga bisa untuk melihat tampilan. Untuk alur data uji
antarhalaman yang konsisten, gunakan salah satu server lokal di atas.

LOGIN PRATINJAU
Isi email dengan format valid, misalnya uji@example.invalid.
Kata sandi bebas. Ini simulasi navigasi ke dashboard, belum autentikasi.
Email dan kata sandi tidak disimpan dan tidak dikirim ke server.
Belum ada proteksi halaman admin atau akun sungguhan pada tahap ini.

DATA AWAL
Layanan dan proyek dimulai kosong. Tidak ada data perusahaan palsu.
Tambah/edit/hapus dapat dicoba memakai sessionStorage browser.
Data uji bertahan saat berpindah halaman atau refresh dalam tab yang sama.
Data ini terpisah dari konten website publik, bukan database permanen.
Menutup sesi/tab mengakhiri data uji, sesuai perilaku browser.
Browser yang memulihkan tab lama bisa memulihkan sesi pratinjau juga.

HALAMAN
index.html          Mengarah ke login.
login.html          Halaman masuk dan tombol tampil/sembunyi kata sandi.
dashboard.html      Ringkasan jumlah layanan, proyek, dan kategori tanpa proyek.
layanan.html        Daftar, cari, filter, lihat, edit, dan hapus layanan.
layanan-form.html   Form tambah/edit, rincian berulang, ikon, foto, urutan,
                    status aktif, dan pratinjau panel layanan.
proyek.html         Daftar, cari, filter layanan/status, lihat, edit, hapus proyek.
proyek-form.html    Form tambah/edit, pilihan layanan, keterangan proyek,
                    galeri, caption, urutan foto, dan status aktif.

PERILAKU FORM
Tambahkan layanan sebelum membuat proyek.
Layanan yang masih memiliki proyek tidak bisa dihapus.
Foto pertama proyek menjadi sampul. Tombol naik/turun mengatur urutannya.
Format foto JPG/PNG/WebP, maksimal 8 MB per file, maksimal 12 foto per record
untuk pratinjau. Browser mengecilkan foto menjadi maksimal sisi 1600 px.
Jika penyimpanan tab penuh, kurangi foto. Data sebelumnya tidak ditimpa.
Tombol Batal menanyakan konfirmasi bila ada perubahan yang belum disimpan.
Rincian layanan bebas ditambah, dihapus, dan diurutkan lewat kontrol visual.

STRUKTUR KODE
assets/css/admin.css  Tema, layout, form, modal, responsif, dan gerakan ringan.
assets/js/admin.js    Interaksi antarmuka, form, foto, dan navigasi pratinjau.
assets/js/store.js    Adapter data sementara. Titik penggantian ke API nanti.
assets/images/       Logo resmi dan foto cover dari aset website final KWP.
assets/fonts/        Inter Tight lokal beserta lisensinya.
quality-check/       Hasil pemeriksaan yang selesai dijalankan.

TAHAP BERIKUTNYA
Autentikasi server, API CRUD, D1, dan penyimpanan file permanen belum dibuat.
Integrasi Cloudflare dilakukan setelah HTML admin disetujui.
Skema tetap users, layanan, proyek; users hanya untuk autentikasi.
ID sementara pada pratinjau dapat diganti ID database saat integrasi.
Mode pratinjau belum memperbarui layanan atau proyek di website publik.
