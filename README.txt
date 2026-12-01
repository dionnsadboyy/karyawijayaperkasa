KWP WEBSITE DESKTOP FINAL V3
HTML + CSS + JAVASCRIPT MURNI

CARA MEMBUKA
1. Ekstrak seluruh ZIP ke folder baru.
2. Buka index.html dengan Chrome/Edge atau klik BUKA_WEBSITE.bat.
3. Tidak perlu npm, instalasi, database, atau server lokal.

PAKET INI SUDAH LENGKAP
Gunakan isi folder V3 sebagai satu paket. CSS dan JavaScript animasi bekerja
bersama. Jangan menimpa hanya satu file ke folder versi lama.
Semua foto, logo, font, ikon dan script sudah lokal.

ISI UTAMA
index.html                Cover sampai Hubungi Kami dan footer.
layanan.html              Akses langsung ke lima kategori layanan.
detail-proyek.html        Dokumentasi proyek, terpisah dari layanan.
assets/css/style.css      Layout, animasi masuk, hover dan footer.
assets/js/main.js         Data binding, tab kategori, kontak dan navigasi dasar.
assets/js/motion.js       Pemicu scroll, typing, navbar dan pergantian kategori.
assets/js/data.js         Data sementara layanan, proyek dan nomor WhatsApp.
assets/js/detail.js       Isi halaman dokumentasi proyek.
assets/images/            Foto lokal dari paket aset yang disetujui.
assets/logos/             Logo asli KWP.
assets/fonts/             Font Inter Tight beserta lisensinya.
assets/icons/             Ikon Lucide beserta lisensinya.
referensi/                PDF final, sumber aset dan storyboard ACC.
quality-check/            Hasil pemeriksaan kode dan interaksi.
HASIL_PEMERIKSAAN.txt      Ringkasan pengujian dan cakupannya.

RANCANGAN ANIMASI
Cover: navbar turun 1,2 detik, foto naik 1,65 detik, judul diketik per huruf,
subtitle dari kiri, motto dan tombol menyusul. Pembuka selesai sekitar 5,9 detik.
Scroll lewat 100px: navbar menggulung ke kiri menjadi tombol logo.
Transisi dan putaran logo 1,05 detik, lalu logo berhenti tegak.
Klik logo membuka menu. Escape, klik luar, atau pilih tautan menutup menu.
Kembali dekat atas mengembalikan navbar utuh.

Profil: foto dari kiri, empat kartu dari kanan berurutan; sekitar 4,5 detik.
Nilai: tiga panah dan kartu pasangannya menyusul; sekitar 4,5 detik.
Ekosistem: empat kartu sesuai urutan baca, foto terungkap bertahap; 4,5 detik.
Layanan: masuk awal 4,5 detik, pergantian kategori 1,3 detik.
Kemitraan: foto terungkap dari kiri, tiga skema berurutan; 4,6 detik.
Tahapan: lima bingkai, ikon, nomor dan penghubung berurutan; 5,4 detik.
Kontak: foto, judul, lima baris informasi, tombol terakhir; 4,8 detik.
Footer: garis aksen, logo, navigasi dan copyright; 3,2 detik.

Setiap bagian mulai saat masuk layar dan berjalan satu kali per kunjungan.
Scroll tetap bebas. Fokus keyboard mengakhiri animasi bagian agar tautan
langsung terlihat. Pengaturan reduced motion perangkat dihormati.
Desain detail mobile masih di luar scope; ada fallback menu dan layout kecil.

LAYANAN DAN PROYEK
Empat rincian tiap kategori tetap lengkap. Hanya satu kategori tampil.
Model Kemitraan langsung mengikuti bagian kategori layanan.
Tidak ada halaman detail layanan atau tambahan Dokumentasi Proyek Terkait.
Foto proyek berasal dari berkas yang diberikan. Metadata masih placeholder.
Kategori tanpa dokumentasi menampilkan keadaan kosong, tanpa data karangan.

Contoh tautan:
layanan.html?kategori=survei
layanan.html?kategori=konstruksi
layanan.html?kategori=arsitektural
layanan.html?kategori=mep
layanan.html?kategori=manajemen
detail-proyek.html?id=survei-lapangan
detail-proyek.html?id=konstruksi-lapangan

KONTAK
Nomor tampilan masih 0851-5671-XXXX. Isi config.whatsappNumber pada data.js
dengan nomor resmi berformat internasional, lalu isi whatsappDisplay.
Selama nomor resmi belum diisi, tombol memberikan pemberitahuan dan tidak
membuka nomor yang tidak valid. Pengguna tetap mengirim pesan dari WhatsApp.

PENGUBAHAN DATA
Isi layanan/proyek/kontak ada di assets/js/data.js. Teks profil, nilai,
ekosistem, kemitraan, tahapan dan kontak juga tersedia pada HTML untuk fallback.
Perubahan isi utama sebaiknya diselaraskan dengan fallback HTML.
Data baru yang jauh lebih panjang perlu dicek lagi pada desktop dan mobile.
Tidak ada login, admin, database, atau pengiriman formulir di versi ini.

HASIL UJI
Lihat HASIL_PEMERIKSAAN.txt. Browser yang dicek: Chrome desktop.
Pengujian di perangkat pengguna dan browser lain belum dilakukan.
Tidak ada penerbitan ke hosting dalam pekerjaan ini.
