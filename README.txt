KWP WEBSITE DESKTOP V2 - ANIMASI
HTML + CSS + JAVASCRIPT MURNI

CARA MEMBUKA DI WINDOWS
1. Ekstrak seluruh ZIP ke satu folder.
2. Klik dua kali BUKA_WEBSITE.bat atau buka index.html langsung dengan Chrome/Edge.
3. Jangan membuka HTML dari dalam ZIP yang belum diekstrak.

Tidak perlu npm, instalasi, akun, database, atau server lokal.
Foto, logo, font, CSS, ikon, dan JavaScript sudah lokal. Internet hanya diperlukan
untuk membuka WhatsApp setelah nomor resmi diisi.

PETA FILE
index.html                  Halaman utama: cover, profil, pilar, ekosistem,
                            layanan bertab, kemitraan, tahapan, dan kontak.
layanan.html                Akses langsung lima tab layanan yang sama, diikuti
                            kemitraan, tahapan kerja, dan kontak.
detail-proyek.html          Template dokumentasi proyek dengan dua kumpulan foto.
assets/css/style.css        Gaya bersama seluruh halaman.
assets/js/data.js           Data layanan, proyek placeholder, dan konfigurasi kontak.
assets/js/main.js           Navigasi, lima tab kategori, binding isi layanan, dan kontak.
assets/js/motion.js         Animasi cover dan navbar desktop yang menggulung.
assets/js/detail.js         Pemilihan serta tampilan dokumentasi proyek.
assets/images/              Foto dari paket aset yang dipilih, versi WebP lokal.
assets/logos/               Logo KWP dari berkas asli.
assets/fonts/               Inter Tight beserta lisensi OFL.
assets/icons/               Ikon garis Lucide beserta lisensi ISC.
referensi/                  PDF final, jejak sumber foto, dan catatan penggunaan.

ACUAN DESAIN
referensi/KWP_PDF_Final.pdf adalah acuan utama. Susunan bagian dan seluruh isi
layanan mengikuti PDF. HTML memakai elemen teks, gambar, dan ikon terpisah;
bukan satu gambar slide yang ditempel sebagai halaman.

Fokus versi ini adalah desktop. Sudah ada tata letak cadangan layar kecil,
tetapi pengembangan mobile terperinci tetap dapat dikerjakan sesudah desktop.

LAYANAN
Lima kategori berada di satu area. Hanya satu kategori tampil pada satu waktu.
Empat rincian tiap kategori tetap lengkap. Model Kemitraan langsung menyusul
setelah kategori; tidak ada section Dokumentasi Proyek Terkait di bawahnya.

Contoh tautan:
layanan.html?kategori=survei
layanan.html?kategori=konstruksi
layanan.html?kategori=arsitektural
layanan.html?kategori=mep
layanan.html?kategori=manajemen

DOKUMENTASI PROYEK
detail-proyek.html?id=survei-lapangan
detail-proyek.html?id=konstruksi-lapangan

Foto dokumentasi berasal dari berkas pengguna. Nama proyek, lokasi, klien,
waktu, dan peran perusahaan masih placeholder. Data tidak dikarang.
Tidak ada halaman detail layanan terpisah, login, admin, atau database.

MENGISI WHATSAPP
Buka assets/js/data.js dengan editor teks.
Di dalam config, isi whatsappNumber dengan nomor internasional resmi, misalnya
62 diikuti nomor lengkap tanpa spasi. Isi juga whatsappDisplay jika diperlukan.
Jangan menyalin nomor contoh sebagai nomor perusahaan.
Selama whatsappNumber kosong, tombol menampilkan pemberitahuan dan tidak
membuka nomor yang tidak benar. Website hanya menyiapkan pesan WhatsApp;
pengunjung tetap harus menekan Kirim di WhatsApp.

MENGUBAH ISI
Untuk rincian layanan yang tampil dengan JavaScript aktif, ubah services pada
assets/js/data.js. Untuk data proyek, ubah projects pada file yang sama.
Foto proyek mengacu pada nama berkas tanpa ekstensi, misalnya i01.
Teks profil, nilai, kemitraan, dan tahapan ada langsung pada HTML.
Gaya menggunakan variabel warna di bagian atas assets/css/style.css.

SUMBER ASET
Foto stok memakai kandidat dalam paket aset, tidak diklaim sebagai foto persis
dari PDF atau sebagai bukti proyek KWP. Dokumentasi lapangan dipisahkan dari
foto ilustrasi. Jejak sumber setiap foto ada pada referensi/sumber-aset.json.
Font dan ikon menyertakan lisensi masing-masing.

PENAYANGAN NANTI
File dapat diunggah sebagai situs statis setelah foto, data proyek, dan kontak
final. Versi ini diberikan sebagai ZIP lokal; tidak diterbitkan ke hosting.

ANIMASI V2
Beranda: foto zoom 104% ke 100%, lalu judul, subtitle, motto, dan tombol
muncul berurutan. Durasi total sekitar 0,9 detik. Tidak ada layar loading.
Desktop di atas 980px: navbar utuh saat di atas. Lewat 100px scroll, menu
menggulung ke kiri menjadi tombol logo 64px. Logo berputar satu kali saat
transisi lalu diam tegak. Klik logo membuka menu ke kanan. Klik lagi, klik
di luar, pilih tautan, atau Escape untuk menutup. Kembali dekat bagian atas
mengembalikan navbar lengkap. Tinggi header tetap sehingga konten tidak meloncat.
Preferensi perangkat untuk mengurangi gerakan dihormati. Tanpa JavaScript,
konten dan navbar dasar tetap tersedia. Navigasi layar kecil tetap memakai
menu biasa; animasi menggulung difokuskan pada desktop sesuai scope.
