# Pomo — Pendamping Belajar Berbasis Target

**Repositori public:** [github.com/selofrisiliasirait/pomo-eapp](https://github.com/selofrisiliasirait/pomo-eapp)

## Deskripsi aplikasi

Pomo adalah aplikasi pendamping belajar yang menggabungkan timer Pomodoro dengan pengelolaan materi, perencanaan sesi, refleksi pemahaman, dan pengulangan berjarak. Pengguna dapat menentukan apa yang ingin dipelajari, membagi waktu belajar, mencatat hasil setiap sesi, serta mengevaluasi kebiasaan belajarnya.

Versi desktop Windows dapat dijalankan dari **satu file EXE portable** tanpa memasang Python, Node.js, XAMPP, MySQL, atau browser. Seluruh kebutuhan runtime sudah berada di dalam paket aplikasi dan fitur utama bekerja tanpa internet. Kode sumber juga menyediakan mode browser dan implementasi alternatif menggunakan Python, Eel, serta MySQL lokal.

## Tampilan aplikasi

Ruang fokus menampilkan timer, target harian, statistik, dan riwayat belajar. Tangkapan layar berikut menggunakan data contoh pengujian.

![Ruang fokus Pomo dengan timer Pomodoro, target harian, dan statistik belajar](docs/screenshots/ruang-fokus.png)

<details>
<summary>Lihat tampilan fitur lainnya</summary>

### Peta materi

Kelola mata pelajaran, materi, prioritas, tenggat, dan progres belajar.

![Peta materi dengan daftar mata pelajaran, pencarian, dan progres materi](docs/screenshots/peta-materi.png)

### Rencana belajar

Susun anggaran waktu dan jalankan sesi belajar yang sudah dijadwalkan.

![Rencana belajar dengan tanggal, anggaran waktu, dan daftar sesi](docs/screenshots/rencana-belajar.png)

### Pengulangan

Tinjau jadwal pengulangan dan mulai sesi untuk menguatkan pemahaman.

![Jadwal pengulangan materi dan pilihan mengatur tanggal](docs/screenshots/pengulangan.png)

### Evaluasi belajar

Lihat waktu fokus, hasil checkpoint, hambatan, dan riwayat refleksi.

![Evaluasi belajar dengan grafik pemahaman, hambatan, dan catatan checkpoint](docs/screenshots/evaluasi-belajar.png)

### Tampilan mobile pada browser

Antarmuka browser menyesuaikan ukuran layar perangkat.

![Tampilan peta materi Pomo pada layar mobile](docs/screenshots/tampilan-mobile.png)

</details>

## Fitur utama

| Fitur | Kegunaan |
| --- | --- |
| Timer Pomodoro | Mulai, jeda, lanjutkan, dan reset sesi; atur durasi fokus, istirahat pendek, dan istirahat panjang. |
| Peta materi | Kelola mata pelajaran, materi, target pemahaman, estimasi waktu, tenggat, prioritas, dan catatan. |
| Rencana belajar | Susun sesi berdasarkan anggaran waktu, jadwal pengulangan, tenggat, dan prioritas; tersedia sesi manual. |
| Checkpoint pemahaman | Isi ringkasan serta penilaian sudah paham, masih ragu, atau perlu mengulang setelah sesi fokus. |
| Pengulangan berjarak | Jadwalkan pengulangan dengan interval 1/3/7/14/30 hari sesuai hasil checkpoint; jadwal dapat diubah atau ditunda. |
| Evaluasi belajar | Lihat waktu fokus, riwayat sesi, grafik mingguan, pemahaman, hambatan, dan sesi yang terhenti. |
| Target dan suasana | Atur target harian, pantau hari beruntun dan kebun fokus, serta pilih suasana Hutan, Senja, atau Malam. |
| Penyimpanan dan cadangan | Simpan data lokal, pulihkan timer saat dibuka kembali, serta ekspor/impor cadangan JSON. |

Durasi awal adalah **25 menit fokus**, **5 menit istirahat pendek**, **15 menit istirahat panjang**, dengan target **150 menit per hari**. Hanya sesi fokus yang selesai yang menambah waktu belajar. Materi ditandai selesai berdasarkan pilihan pengguna pada checkpoint.

## Teknologi yang digunakan

| Bagian | Teknologi |
| --- | --- |
| Antarmuka | HTML5, CSS3, JavaScript tanpa framework frontend |
| Aplikasi desktop | Electron 45.6.0 dengan Chromium dan Node.js bawaan |
| Database desktop | SQLite melalui modul `node:sqlite` |
| Mode browser | `localStorage`; server pratinjau memakai modul HTTP bawaan Node.js |
| Backend alternatif | Python 3.10+, Eel, `mysql-connector-python` |
| Database alternatif | MySQL/MariaDB lokal, misalnya melalui XAMPP |
| Build EXE | electron-builder 26.18.0, target Windows portable x64 |
| Pengujian | Node.js Test Runner, pengujian alur browser, dan pengujian EXE portable |
| Otomasi build | GitHub Actions melalui [build-windows.yml](.github/workflows/build-windows.yml) |

### Arsitektur dan penyimpanan

| Mode | Alur aplikasi | Lokasi data |
| --- | --- | --- |
| Desktop portable | Antarmuka `web/` → preload/IPC Electron → SQLite | `%APPDATA%\Pomo\pomo.sqlite` |
| Browser | Antarmuka `web/` → penyimpanan browser | `localStorage` pada browser/perangkat yang digunakan |
| Python + MySQL | Antarmuka `web/` → Eel → Python → MySQL | Database `pomo_db` pada server MySQL lokal |

SQLite desktop menyimpan snapshot state aplikasi yang sudah divalidasi, termasuk timer, pengaturan, materi, dan riwayat. Penyimpanan berlangsung dalam transaksi, dengan snapshot sebelumnya tetap tersedia di database. Mode MySQL menggunakan sembilan tabel relasional yang didefinisikan di [schema.sql](schema.sql): `courses`, `topics`, `reviews`, `sessions`, `plans`, `checkpoints`, `distractions`, `interruptions`, dan `preferences`.

## Panduan instalasi dan menjalankan aplikasi

### 1. Menjalankan EXE portable

**Kebutuhan:** Windows 10/11 64-bit.

1. Ekstrak ZIP pengumpulan apabila aplikasi diterima dalam bentuk ZIP.
2. Buka **`Pomo.exe`** dari paket pengumpulan, atau **`Pomo-Portable-1.0.0-x64.exe`** dari hasil build.
3. Tunggu jendela Pomo terbuka, lalu mulai menggunakan aplikasi.

Tidak diperlukan instalasi tambahan atau koneksi internet saat menggunakan EXE. Runtime diekstrak otomatis ke folder sementara saat aplikasi dibuka. File EXE tidak disimpan langsung dalam riwayat Git; gunakan paket pengumpulan atau buat melalui langkah build di bawah.

Build belum ditandatangani dengan sertifikat penerbit Windows, sehingga nama penerbit dapat ditampilkan sebagai tidak dikenal.

### 2. Menjalankan versi desktop dari kode sumber

**Kebutuhan pengembang:** Git dan Node.js **22.12 atau lebih baru**. Koneksi internet diperlukan untuk mengunduh dependensi dan runtime pada persiapan awal.

Jalankan dari PowerShell atau terminal Windows:

```powershell
git clone https://github.com/selofrisiliasirait/pomo-eapp.git
cd pomo-eapp
npm.cmd ci
npx.cmd install-electron --no
npm.cmd start
```

Jika menggunakan ZIP pengumpulan, buka terminal pada folder **`Kode_Sumber`** dan mulai dari `npm.cmd ci`; tidak perlu melakukan clone lagi. Perintah `npm.cmd` dipakai agar tetap bekerja pada PowerShell yang membatasi skrip `npm.ps1`.

### 3. Menjalankan pratinjau browser

Dari direktori kode sumber, jalankan:

```powershell
node web/serve.cjs 4175
```

Buka **http://127.0.0.1:4175/** pada browser. Mode ini memakai penyimpanan browser lokal dan tidak membutuhkan XAMPP. Alternatifnya, buka [web/index.html](web/index.html) langsung pada browser modern. Data mode browser terpisah dari data versi desktop.

### 4. Menjalankan backend Python + MySQL

**Kebutuhan:** Python 3.10+, MySQL/MariaDB yang aktif pada port 3306, serta Google Chrome atau Microsoft Edge. Jika menggunakan XAMPP, aktifkan modul MySQL melalui Control Panel.

Dari direktori kode sumber, buat lingkungan Python dan pasang dependensi:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe main.py
```

Konfigurasi bawaan adalah host `localhost`, port `3306`, pengguna `root`, kata sandi kosong, dan database `pomo_db`. Jika konfigurasi server berbeda, sesuaikan variabel lingkungan `POMO_DB_HOST`, `POMO_DB_PORT`, `POMO_DB_USER`, dan `POMO_DB_PASSWORD` sebelum menjalankan `main.py`. Akun MySQL perlu memiliki izin membuat database dan tabel saat inisialisasi pertama.

Aplikasi akan membaca `schema.sql`, membuat database beserta tabel yang dibutuhkan, lalu membuka antarmuka melalui Eel. Status penyimpanan menampilkan koneksi MySQL ketika backend berhasil terhubung.

## Panduan penggunaan

1. **Buat peta materi.** Buka **Peta materi**, tambahkan mata pelajaran, lalu materi beserta estimasi waktu, tenggat, prioritas, dan target pemahaman.
2. **Atur ritme belajar.** Buka **Pengaturan** untuk menyesuaikan durasi fokus dan istirahat. Atur target harian pada kartu target belajar.
3. **Susun rencana.** Buka **Rencana belajar**, pilih tanggal dan anggaran waktu, lalu klik **Susun rencana otomatis**. Sesi juga dapat ditambahkan secara manual.
4. **Mulai sesi fokus.** Klik **Mulai** pada sesi rencana atau mulai dari ruang fokus. Gunakan jeda/lanjutkan bila perlu dan catat hambatan saat mengalami gangguan.
5. **Isi checkpoint.** Setelah sesi fokus selesai, tulis ringkasan dan pilih penilaian pemahaman. Tandai materi selesai jika targetnya sudah tercapai.
6. **Lakukan pengulangan.** Buka **Pengulangan** untuk melihat materi yang perlu ditinjau. Penilaian sudah paham memulai pengulangan tiga hari kemudian; masih ragu atau perlu ulang dijadwalkan besok. Pengulangan yang berhasil berlanjut ke interval 7, 14, dan 30 hari.
7. **Evaluasi hasil.** Buka **Evaluasi belajar**, riwayat sesi, dan statistik untuk meninjau waktu fokus, refleksi, serta hambatan yang tercatat.

Pengingat pengulangan ditampilkan saat aplikasi dibuka. Timer aktif dipulihkan berdasarkan waktu yang tersimpan ketika aplikasi dibuka kembali; pengguna juga dapat melanjutkan timer yang sebelumnya dijeda.

### Mencadangkan dan memindahkan data

1. Buka **Data & cadangan**.
2. Pilih **Ekspor** untuk mengunduh cadangan JSON.
3. Untuk memulihkan, pilih berkas JSON melalui **Impor**, periksa pratinjau, lalu konfirmasi penggantian data.

Mengirim EXE saja memberikan aplikasi kosong kepada pengguna lain. Sertakan cadangan JSON jika ingin memindahkan data belajar ke perangkat lain. File database desktop terpisah dari EXE, sehingga mengganti atau memindahkan EXE tidak menghapus data pada akun Windows yang sama. Data tidak disinkronkan otomatis antarperangkat.

## Build EXE Windows

Setelah dependensi terpasang, jalankan dari direktori kode sumber pada Windows:

```powershell
npm.cmd test
npm.cmd run test:desktop
npm.cmd run dist:win
npm.cmd run test:portable
```

Hasilnya adalah **`dist/Pomo-Portable-1.0.0-x64.exe`**. Cukup distribusikan file tersebut; folder `win-unpacked`, `node_modules`, dan kode sumber tidak diperlukan untuk menjalankannya.

Build juga dapat dijalankan melalui GitHub: buka **Actions → Build Windows portable → Run workflow**. Setelah berhasil, unduh artifact **Pomo-Windows-Portable** yang berisi EXE dan checksum SHA-256.

## Pengujian

Hasil verifikasi versi portable pada **2 Desember 2026**:

| Pemeriksaan | Perintah | Hasil |
| --- | --- | --- |
| Logika belajar dan penyimpanan SQLite | `npm.cmd test` | 27 pengujian lulus |
| Desktop dari kode sumber | `npm.cmd run test:desktop` | 27 pemeriksaan lulus |
| Alur antarmuka browser | `npm.cmd run test:browser` | 68 pemeriksaan lulus |
| EXE portable | `npm.cmd run test:portable` | 27 pemeriksaan lulus |

Untuk pengujian browser, jalankan `node web/serve.cjs 4175` terlebih dahulu di terminal lain. Pengujian membutuhkan Chrome atau Edge; lokasi browser dapat ditentukan melalui `POMO_BROWSER_PATH` bila tidak ditemukan otomatis.

Pengujian EXE menyalin hanya file executable ke folder terpisah, mematikan jaringan aplikasi, dan menghilangkan akses alat pengembangan dari `PATH` proses aplikasi. Alur mencakup pembuatan materi, rencana, timer, checkpoint, ekspor/impor JSON, penghapusan, serta pemulihan data dan timer setelah proses ditutup lalu dibuka ulang. Profil pengujian disimpan terpisah di `.preview/`.

Pengujian MySQL tersedia melalui perintah berikut dan membutuhkan layanan database aktif:

```powershell
.\.venv\Scripts\python.exe test_database.py
```

Skrip MySQL mencakup operasi data, validasi, query berparameter, serta relasi `CASCADE`/`SET NULL`. Pengujian MySQL tidak dijalankan dalam verifikasi paket desktop portable di atas.

## Struktur proyek

```text
pomo-eapp/
├── README.md                     # Deskripsi, fitur, instalasi, dan penggunaan
├── package.json                  # Dependensi dan perintah desktop/build/test
├── package-lock.json             # Versi dependensi yang dikunci
├── desktop/
│   ├── main.cjs                  # Jendela desktop, protokol lokal, dan IPC
│   ├── preload.cjs               # Penghubung antarmuka dengan penyimpanan
│   ├── storage.cjs               # Penyimpanan SQLite dan transaksi
│   ├── smoke-test.cjs            # Pengujian alur desktop/portable
│   └── assets/icon.ico           # Ikon aplikasi
├── web/
│   ├── index.html                # Antarmuka utama
│   ├── app.js                    # Timer, suasana, riwayat, dan statistik
│   ├── learning.js               # Materi, rencana, checkpoint, dan evaluasi
│   ├── learning-core.js          # Aturan belajar dan validasi state
│   ├── data-store.js             # Penyimpanan desktop/browser/Eel
│   ├── backend.js                # Pemilihan penghubung backend
│   ├── styles.css                # Tampilan utama
│   ├── learning.css              # Tampilan fitur belajar
│   └── serve.cjs                 # Server pratinjau browser lokal
├── tests/                        # Pengujian logika, penyimpanan, dan alur
├── main.py                       # Titik masuk backend Python/Eel
├── database.py                   # Operasi dan validasi database MySQL
├── schema.sql                    # Skema sembilan tabel MySQL
├── requirements.txt              # Dependensi Python
├── test_database.py              # Skrip pengujian MySQL
├── docs/screenshots/             # Gambar tampilan aplikasi untuk README
└── .github/workflows/
    └── build-windows.yml          # Build dan pengujian EXE di GitHub Actions
```

Gambar pada bagian Tampilan aplikasi disertakan di [docs/screenshots](docs/screenshots), sehingga dapat ditampilkan di GitHub maupun saat README dibuka dari kode sumber dalam paket pengumpulan.
