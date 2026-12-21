# K-PRO | Analitik Performa Karate

Prototipe sistem analisis performa dan pemeringkatan atlet
karate berbasis web yang berfokus pada nomor pertandingan
kumite.

## Deskripsi

Sistem ini dikembangkan untuk mendukung pengelolaan data
pertandingan, pemantauan perkembangan performa atlet,
pemeringkatan berdasarkan kategori, serta evaluasi
oleh pelatih.

## Fitur Utama

- Autentikasi pengguna
- Pengaturan hak akses berdasarkan peran
- Manajemen data atlet dan kategori
- Manajemen kejuaraan dan peserta
- Pencatatan hasil pertandingan AKA dan AO
- Analisis statistik performa atlet
- Visualisasi perkembangan performa
- Analisis distribusi teknik Yuko, Waza-ari, dan Ippon
- Pemeringkatan atlet berdasarkan kategori
- Evaluasi atlet oleh pelatih
- Manajemen penugasan pelatih
- Pengelolaan foto profil atlet

## Hak Akses Pengguna

| Peran | Hak Akses |
|---|---|
| Administrator | Mengelola data dan pengguna sistem |
| Pelatih | Memantau serta mengevaluasi atlet binaan |
| Atlet | Melihat performa pribadi, ranking, dan evaluasi yang dibagikan |

## Teknologi

- Next.js
- TypeScript
- Tailwind CSS
- Node.js
- SQLite
- Git

## Struktur Proyek

- app/ : Halaman dan logika aplikasi
- app/components/ : Komponen antarmuka
- app/lib/ : Pengelolaan database dan autentikasi
- app/v2/ : Modul utama aplikasi
- scripts/ : Skrip pengelolaan database
- public/ : Aset statis

## Menjalankan Aplikasi

Setelah dependensi dan database lokal yang sesuai tersedia,
jalankan perintah berikut:

    npm run dev

Akses aplikasi melalui:

    http://127.0.0.1:3000/v2/login

## Status Pengembangan

Aplikasi dikembangkan sebagai prototipe dan diuji
menggunakan data simulasi pada lingkungan lokal.

Database, foto atlet, dan kredensial pengguna tidak
disertakan dalam repositori.

Petunjuk inisialisasi database dari instalasi baru
masih perlu dilengkapi.

## Developer

**Leica Al Humaira Lubis (221401027)**  
Program Studi S1 Ilmu Komputer  
Fakultas Ilmu Komputer dan Teknologi Informasi  
Universitas Sumatera Utara