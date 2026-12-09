<!-- Orbit README -->

<div align="center">

# ✦ ORBIT

### Stay Focused. Stay Organized.

**Satu ruang untuk mengatur tugas, fokus, rutinitas, catatan, dan keuangan.**

[![Platform](https://img.shields.io/badge/Platform-Android%20%7C%20Web-8B7CFF?style=for-the-badge)](#)
[![Built with](https://img.shields.io/badge/Built%20with-HTML%20%7C%20CSS%20%7C%20JavaScript-F4B860?style=for-the-badge)](#)
[![License: MIT](https://img.shields.io/badge/License-MIT-2ea44f?style=for-the-badge)](LICENSE)

</div>

---

## ✨ Tentang Orbit

**Orbit** adalah aplikasi produktivitas yang dirancang untuk membantu mengelola aktivitas sehari-hari dalam satu tempat. Mulai dari menyusun tugas, membangun rutinitas, mencatat ide, menjaga fokus, hingga memantau keuangan.

Dengan antarmuka minimalis dan pengalaman mobile-first, Orbit membantu aktivitas harian terasa lebih terarah tanpa membuat semuanya menjadi rumit.

> Fokus pada hal penting. Bangun kebiasaan baik. Bergerak menuju tujuan.

## 🚀 Fitur Utama

| Fitur | Deskripsi |
| --- | --- |
| 🏠 **Dashboard** | Ringkasan aktivitas, prioritas harian, dan progres. |
| ✅ **Task Manager** | Buat, atur, dan pantau daftar tugas. |
| ⏱️ **Focus Timer** | Sesi fokus bergaya Pomodoro untuk membantu mengelola waktu. |
| 📝 **Notes** | Simpan ide, catatan, dan informasi penting. |
| 🔎 **Pencarian & Memori Terpadu** | Cari lintas fitur dan hubungkan tugas, catatan, transaksi, rutinitas, target, serta prioritas. |
| 🔁 **Routine Tracker** | Bangun rutinitas dan pantau konsistensi. |
| 💰 **Finance Tracker** | Catat pemasukan, pengeluaran, dan anggaran. |
| 🎯 **90-Day Goals** | Susun target jangka menengah dan pantau perkembangannya. |
| 📅 **Daily Priorities** | Tentukan tiga prioritas utama setiap hari. |
| ⚙️ **Settings** | Atur preferensi dan pengelolaan data aplikasi. |

## 🎨 Pengalaman Pengguna

- **Minimal & modern** — tampilan gelap dengan hierarki visual yang jelas.
- **Mobile-first** — dirancang untuk penggunaan di layar ponsel.
- **Smooth interaction** — navigasi dan komponen dibuat agar terasa responsif.
- **Liquid Glass inspired UI** — sentuhan visual transparan dan modern.
- **Haptic feedback** — dukungan getaran pada perangkat yang kompatibel.
- **Reduced motion** — memperhatikan preferensi gerakan pengguna.

## 📱 Android

Orbit dapat dijalankan sebagai aplikasi web dan dikemas untuk Android menggunakan **Capacitor**.

Dukungan Android mencakup:
- Notifikasi lokal melalui plugin Capacitor.
- Pengingat sesi fokus.
- Haptic feedback pada perangkat yang mendukung.
- Proses build APK melalui GitHub Actions.

## 🧠 Data & Privasi

- Data utama disimpan secara lokal pada perangkat.
- Modul utama mulai menggunakan Orbit Data Core sebagai kontrak penyimpanan bersama.
- Data utama tetap lokal pada perangkat dan menggunakan Orbit Data Core di atas `localStorage` untuk menjaga kompatibilitas instalasi lama.
- Backup lokal baru dienkripsi secara default saat disalin atau diekspor; backup JSON lama tetap dapat diimpor untuk kompatibilitas.
- Enkripsi menggunakan AES-256-GCM dan PBKDF2-HMAC-SHA-256. Passphrase tidak disimpan; kehilangan passphrase berarti backup terenkripsi tidak dapat dipulihkan.
- Google Drive bersifat opsional dan manual. Data dienkripsi di perangkat sebelum diunggah; Orbit hanya meminta scope `drive.file` dan tidak menyimpan profil akun Google atau token secara persisten.
- Checksum SHA-256 pada format backup mendeteksi kerusakan/perubahan yang tidak disengaja; checksum bukan pengganti enkripsi atau tanda tangan digital.
- Memori terpadu menyimpan hubungan antar-record di bawah namespace `schoolhub.*`, sehingga ikut dalam snapshot dan backup yang sudah ada.
- Kontrak, format backup, mekanisme pemulihan, dan kebijakan kompatibilitas dijelaskan di [docs/DATA_CORE.md](docs/DATA_CORE.md).
- Status implementasi dan tahapan pengembangan berikutnya tercatat di [docs/ROADMAP.md](docs/ROADMAP.md).
- Checklist pengujian rilis M3/M4 Android tersedia di [docs/TEST_PLAN_M3_M4.md](docs/TEST_PLAN_M3_M4.md).

## 🧰 Teknologi

| Teknologi | Penggunaan |
| --- | --- |
| HTML5 | Struktur aplikasi |
| CSS3 | Styling dan responsive layout |
| JavaScript | Logika dan interaksi aplikasi |
| Capacitor | Integrasi aplikasi web dengan Android |
| Local Notifications | Notifikasi lokal Android |
| GitHub Actions | Otomatisasi build |

## 📂 Struktur Proyek

```text
ARhub/
├── .github/
│   └── workflows/     # Otomatisasi build
├── www/
│   ├── index.html     # Struktur aplikasi
│   ├── app.js         # Logika utama
│   ├── data-core.js   # Kontrak penyimpanan, backup, dan pemulihan
│   ├── records.js     # Proyeksi record kanonik (baca-saja)
│   ├── memory.js      # Hubungan antar-record memori terpadu
│   ├── daily.js       # Fitur aktivitas harian
│   ├── routine.js     # Pengelolaan rutinitas
│   ├── native.js      # Aksi cepat, pencarian, relasi memori, integrasi Android
│   ├── i18n.js        # Bahasa dan tema
│   ├── style.css      # Gaya dasar
│   └── theme.css      # Tema dan penyesuaian tampilan
├── android-native/    # Sumber Java plugin Android
├── docs/              # Visi, arsitektur, roadmap, kontrak data
├── tests/             # Tes regresi
├── LICENSE            # Lisensi MIT
├── THIRD_PARTY_NOTICES.md # Notifikasi lisensi komponen pihak ketiga
├── CONTRIBUTING.md    # Panduan kontribusi
├── SECURITY.md        # Kebijakan pelaporan keamanan
└── README.md
```

*Struktur dapat berkembang mengikuti pembaruan proyek.*

## 📦 Instalasi

### Menggunakan versi Android
1. Buka [APK Orbit terbaru](https://raw.githubusercontent.com/FunGamerCH12/ARhub/apk-downloads/Orbit.apk).
2. Unduh file **Orbit.apk** secara langsung (bukan ZIP).
3. Instal pada perangkat Android. Jika Android meminta izin instalasi dari sumber ini, tinjau izinnya sebelum melanjutkan.

Setiap build yang berhasil juga menyimpan APK bernomor versi di [cabang apk-downloads](https://github.com/FunGamerCH12/ARhub/tree/apk-downloads). GitHub Actions hanya menerbitkan APK release yang ditandatangani dengan keystore proyek. Build akan dihentikan jika secret penandatanganan belum tersedia; ini mencegah APK debug dengan tanda tangan berubah-ubah menggantikan unduhan resmi.

### Menjalankan versi web
Gunakan web server lokal untuk menyajikan folder aplikasi sesuai konfigurasi proyek. Jangan membuka file HTML secara langsung apabila fitur tertentu membutuhkan konteks server.

## 🗺️ Roadmap

- [ ] Penyempurnaan pengalaman pengguna.
- [ ] Peningkatan stabilitas notifikasi Android.
- [ ] Optimalisasi performa perangkat mobile.
- [ ] Pengembangan fitur produktivitas berikutnya.

## 🤝 Kontribusi

Ide, laporan bug, dan saran pengembangan sangat terbuka. Silakan buat **Issue** untuk melaporkan masalah atau mengusulkan fitur.

- Baca [CONTRIBUTING.md](CONTRIBUTING.md) sebelum mengirim perubahan.
- Lihat [SECURITY.md](SECURITY.md) untuk pelaporan kerentanan secara bertanggung jawab.
- Lihat [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) untuk informasi komponen dan lisensi pihak ketiga.

## 📄 Lisensi

Orbit menggunakan **MIT License**. Kamu bebas menggunakan, menyalin, memodifikasi, dan mendistribusikan perangkat lunak ini sesuai ketentuan lisensi.

Lihat file LICENSE untuk teks lisensi lengkap.

**Catatan:** Lisensi MIT hanya dapat diberikan untuk kode dan aset yang memang menjadi hak atau kewenangan pemberi lisensi. Komponen pihak ketiga tetap mengikuti lisensi masing-masing.

---

<div align="center">

**ORBIT**

*Make every day count.*

</div>
