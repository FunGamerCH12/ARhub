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

### Fixed
- Memperbaiki posisi notifikasi **Batalkan** setelah penghapusan agar tampil di atas tombol aksi mengambang (Tambah Tugas, Catatan, dan Pengeluaran), sehingga tidak tertutup dan tetap dapat digunakan.
- Perbaikan telah diuji pada aplikasi Android.
