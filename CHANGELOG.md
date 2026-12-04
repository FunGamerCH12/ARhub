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

### Added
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


### Fixed
- Memperbaiki posisi notifikasi **Batalkan** setelah penghapusan agar tampil di atas tombol aksi mengambang (Tambah Tugas, Catatan, dan Pengeluaran), sehingga tidak tertutup dan tetap dapat digunakan.
- Perbaikan telah diuji pada aplikasi Android.
