# Changelog

Semua perubahan penting pada Orbit dicatat di dokumen ini.

Format mengikuti prinsip Keep a Changelog dan menggunakan Semantic Versioning.

## [1.0.0] - 2026-12-04

### Added
- Rilis Android Orbit yang berhasil dibangun melalui GitHub Actions dan diuji pada perangkat Android.
- Integrasi Capacitor 7 untuk mengemas aplikasi web menjadi aplikasi Android.
- Dukungan notifikasi lokal Android untuk pengingat sesi fokus.
- Dokumentasi proyek: README, panduan kontribusi, kebijakan keamanan, dan pemberitahuan lisensi pihak ketiga.
- `package-lock.json` untuk mengunci versi dependensi agar instalasi lebih konsisten.

### Included
- Dashboard aktivitas harian.
- Pengelolaan tugas dan prioritas harian.
- Focus Timer bergaya Pomodoro.
- Catatan dan pelacak rutinitas.
- Pelacak keuangan dan target 90 hari.
- Pengalaman mobile-first dengan tema gelap.

### Security
- Audit dependensi produksi melalui `npm audit --omit=dev` menunjukkan 0 vulnerability.
- Satu advisory tingkat tinggi masih terdeteksi pada dependensi development transitif `tar` yang digunakan oleh Capacitor CLI. Temuan ini belum dinyatakan selesai dan akan ditinjau pada pembaruan dependensi berikutnya.

### Build
- Instalasi dependensi tervalidasi menggunakan `npm ci`.
- Sinkronisasi platform dan plugin Android tervalidasi menggunakan `npx cap sync android`.
- Build APK melalui GitHub Actions berhasil dan APK telah diuji pada perangkat.

---

## Unreleased

### Changed
- Penyegaran UI delapan halaman dengan sistem monochrome hitam-putih, tipografi sistem, permukaan lebih tenang, dan efek kaca yang dibatasi pada navigasi.
- Konsolidasi override tema lama menjadi satu lapisan refinement; tidak menambah framework, font eksternal, atau dependency.
- Aksesibilitas diperbaiki: zoom perangkat tetap aktif, nama aksesibel pada kolom pencarian/cadangan, tipe tombol eksplisit, fokus halaman setelah navigasi, dan focus trap serta pemulihan fokus pada dialog.
- Area sentuh kontrol utama diseragamkan hingga minimal 48px dan dukungan reduced-motion dipertahankan.

### Fixed
- Merapikan kontrol **Tambah prioritas** dan keadaan kosong **Tugas** di Beranda: input menyatu dalam satu permukaan, tombol tambah punya ukuran dan state yang konsisten, serta border kartu kosong ganda dihilangkan.
- Ekspor JSON Android kini memverifikasi metadata dan ukuran file melalui MediaStore sebelum mengembalikan status sukses; APK tidak lagi diam-diam memakai jalur unduhan browser saat plugin native tidak tersedia.
- Antarmuka hanya menampilkan sukses jika respons native berisi URI `content://`, nama file yang diminta, dan direktori `Download/Orbit` yang sesuai.


### Added
- Modul `OrbitRecords` (`www/records.js`): proyeksi baca-saja dari tugas, catatan, transaksi, rutinitas, target, dan prioritas ke satu bentuk record dengan laporan integritas (ID hilang atau ganda, timestamp tidak valid). Belum dimuat aplikasi dan tidak mengubah data tersimpan.
- `docs/RECORD_CONTRACT.md` mendokumentasikan bentuk data yang ada, termasuk ketidakkonsistenan format waktu dan field `id` pada target yang berisi teks identitas.
- ID prioritas harian kini dimigrasikan secara idempoten dan memakai penghitung monotonik global tersimpan agar ID baru tidak digunakan ulang setelah penghapusan atau pergantian hari.
- Pencarian terpadu kini membaca data lewat `OrbitRecords`, dengan hasil yang sama untuk keenam jenis data. Tanggal tugas dan kategori transaksi ikut bisa dicari.
- Orbit Data Core v1 sebagai pintu penyimpanan bersama untuk modul utama, dengan format dan schema version eksplisit.
- Jurnal pemulihan sebelum restore, rollback saat penulisan gagal, dan pemulihan jurnal saat aplikasi dibuka kembali.
- Backup manual format v2 dengan checksum SHA-256, impor/ekspor file JSON, dan kompatibilitas pemulihan format v1.
- Data Core menahan akses baca/tulis jika pemulihan jurnal tidak dapat diselesaikan, untuk mencegah data parsial dianggap normal.
- Pencarian terpadu diperluas untuk tugas, catatan, transaksi, rutinitas, target 90 hari, dan prioritas harian.
- CI khusus branch untuk pemeriksaan sintaks, tes regresi, dan audit dependensi produksi.

### Fixed
- Validasi tanggal kini menolak tanggal kalender yang tidak mungkin.
- Pemulihan cadangan menolak data kosong/rusak, membatasi ukuran dan jumlah entri, serta mencoba mengembalikan data sebelumnya jika proses gagal.
- Cadangan otomatis harian diperbarui dengan kondisi data terbaru, bukan hanya menyimpan snapshot pertama pada hari itu.
- Pemulihan cadangan otomatis menggunakan validasi dan mekanisme pemulihan yang sama.
- Data rutinitas dari cadangan divalidasi sebelum dirender; ID HTML di-escape untuk mencegah injeksi markup.
- Pengingat tunda rutinitas yang sudah tidak relevan dibatalkan saat daftar atau pengaturan pengingat berubah.
- Penanganan kegagalan penyimpanan ditambahkan pada target 90 hari, prioritas harian, dan preferensi.
- Build APK kini wajib memakai keystore release yang valid; build debug tidak lagi dapat dipublikasikan sebagai APK terbaru.

### Changed
- README diperbarui dengan tautan unduhan APK langsung tanpa ZIP.
- Teks antarmuka tidak lebih kecil dari 12px (87 deklarasi `font-size` di bawah 12px dinaikkan).
- Warna teks sekunder tema terang diperkuat agar kontrasnya minimal 4,5:1.
- Tombol berbentuk kapsul, pil filter, tautan teks, dan sakelar kini punya area sentuh sekitar 44px. Area tambahan pada checkbox tugas dan tombol aksi kartu baru terverifikasi sebagian.
- Halaman Lainnya tidak lagi menampilkan dua tile "Segera hadir" (Kelompok dan Mini Game) yang belum punya fitur, dan teksnya tidak lagi menyebut pelajar.


### Fixed
- Memperbaiki posisi notifikasi **Batalkan** setelah penghapusan agar tampil di atas tombol aksi mengambang (Tambah Tugas, Catatan, dan Pengeluaran), sehingga tidak tertutup dan tetap dapat digunakan.
- Perbaikan telah diuji pada aplikasi Android.
- Gaya aksi cepat, notifikasi Batalkan, dan pencarian dinamis ditempatkan bersama pembuat komponennya di `native.js`, agar tidak bergantung pada pemuatan `theme.css`.
