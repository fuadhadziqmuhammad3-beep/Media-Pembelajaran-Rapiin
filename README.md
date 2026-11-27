# RAPIIN – Media Pembelajaran Algoritma Pengurutan (Sorting)

Website pembelajaran materi algoritma pengurutan (bubble, selection, merge, quick sort).
Proyek UAS Pemrograman Internet.

- **Backend:** Go, Gin, GORM, MySQL
- **Frontend:** React, TypeScript

## Demo online

- **Aplikasi (frontend):** https://media-pembelajaran-rapiin.rapiin-net.workers.dev
- **API (backend):** https://media-pembelajaran-rapiin-d5759.containers.snapdeploy.app

Backend memakai paket gratis yang tidur saat tidak dipakai. Permintaan pertama bisa memakan waktu sekitar 1 menit,
setelah itu berjalan normal.

Akun uji dan kata sandinya diberikan terpisah di laporan (tidak dicantumkan di repositori publik).

## Hosting

| Bagian | Layanan |
|---|---|
| Frontend (React + Vite) | Cloudflare Workers (aset statis) |
| Backend (Go + Gin, Docker) | SnapDeploy |
| Database (MySQL kompatibel) | TiDB Cloud |

Di server, pengaturan diisi lewat variabel lingkungan hosting, bukan file `.env`. Koneksi ke TiDB Cloud
memerlukan `DB_TLS=true`. Pengiriman email reset kata sandi belum diaktifkan di versi online (`SMTP_*` kosong),
sehingga tautan reset hanya dicetak di log server.

Catatan: gambar yang diunggah disimpan di folder `uploads/` pada container dan dapat hilang saat container
dimulai ulang.

## Struktur repositori

```
.
├── backend/      API (Go + Gin + GORM + MySQL)
│   ├── algoritma/    mesin langkah tiap algoritma (bubble, selection, merge, quick)
│   ├── config/       koneksi database dan seed
│   ├── handlers/     logika tiap endpoint
│   ├── middleware/   CORS, batas body, autentikasi JWT
│   ├── models/       tabel database
│   ├── utils/        JWT, hash kata sandi
│   ├── main.go       daftar rute
│   └── .env.example  contoh pengaturan (salin menjadi .env)
├── frontend/     antarmuka pengguna (React + TypeScript + Vite)
└── README.md
```

## Menjalankan backend

Kebutuhan: Go, MySQL (contoh: XAMPP), dan opsional [Air](https://github.com/air-verse/air) untuk hot reload.

1. Nyalakan MySQL (XAMPP) dan buat database kosong di phpMyAdmin dengan nama yang sama
   dengan `DB_NAME` di `.env` (contoh: `rapiin_db`). Tabel dibuat otomatis saat server menyala.
2. Masuk ke folder backend dan buat `.env` dengan skrip bantu. `JWT_SECRET` terisi otomatis dan
   `.env` yang sudah ada tidak akan ditimpa:

   ```powershell
   cd backend
   powershell -ExecutionPolicy Bypass -File .\siapkan-env.ps1
   ```

   Lalu isi sisanya sendiri (`ADMIN_*`, dan `DB_*` bila pengaturan MySQL berbeda). **Jangan pernah commit `.env`** (sudah ada di `.gitignore`).
   Setiap orang memakai database dan akun admin lokalnya sendiri.
3. (Opsional) membuat `JWT_SECRET` baru secara manual (PowerShell):

   ```powershell
   $b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
   ```
4. Jalankan:

   ```powershell
   air          # dengan hot reload
   # atau
   go run .
   ```

   Server berjalan di `http://localhost:8080` (sesuai `PORT`). Cek: `GET /ping`.
   Perubahan `.env` baru terbaca setelah server dimulai ulang.
5. Tes: `go build ./...` lalu `go test ./...`

### Variabel `.env`

| Variabel | Fungsi |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | koneksi MySQL |
| `JWT_SECRET` | kunci penandatangan token (wajib, rahasia, acak panjang) |
| `JWT_EXPIRE_HOURS` | masa berlaku token dalam jam (bawaan 24) |
| `ADMIN_NAMA`, `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | data akun admin awal |
| `FRONTEND_ORIGIN` | alamat frontend yang diizinkan CORS, pisahkan dengan koma |
| `PORT` | port server (bawaan 8080) |
| `GIN_MODE` | `release` atau `debug` |
| `FRONTEND_URL` | alamat dasar frontend untuk tautan reset kata sandi di email (bawaan `http://localhost:5173`) |
| `RESET_TOKEN_MENIT` | masa berlaku tautan reset kata sandi dalam menit (bawaan 30, maksimum 1440) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | pengiriman email. **Kosongkan semuanya untuk mode pengembangan**: tautan reset hanya dicetak di terminal server, tanpa email sungguhan. Untuk Gmail: `smtp.gmail.com`, port `587`, dan sandi aplikasi (bukan kata sandi akun). Port 465 tidak didukung. |

## Menjalankan frontend

Kebutuhan: Node.js (versi LTS) dan backend yang sudah menyala.

1. Masuk ke folder frontend dan pasang dependensi:

   ```powershell
   cd frontend
   npm install
   ```
2. Salin contoh pengaturan menjadi `.env`. Isinya hanya alamat backend (`VITE_API_URL`, bawaan `http://localhost:8080`);
   ubah bila port backend berbeda:

   ```powershell
   Copy-Item .env.example .env
   ```
3. Jalankan server pengembangan, lalu buka `http://localhost:5173`:

   ```powershell
   npm run dev
   ```
4. Build produksi (hasilnya di `dist/`): `npm run build`

Perubahan `.env` frontend baru terbaca setelah `npm run dev` dimulai ulang.

## Aturan umum API

- Semua endpoint berada di bawah `/api` (kecuali `/ping`).
- Format JSON. Batas ukuran body JSON 1 MB; unggah gambar (multipart) dikecualikan dan dibatasi sendiri.
- Endpoint terlindungi memerlukan header: `Authorization: Bearer <token>`.
- Satu halaman login untuk admin dan pengguna. Respons login memuat `role` (`admin` atau `user`) dan `token`.
- Format error: `{"error": "pesan"}`, kadang disertai `"detail"`.
- Kode status yang dipakai: `200`/`201` sukses, `400` data tidak valid, `401` belum login atau token tidak valid,
  `403` peran tidak sesuai atau akun diblokir, `404` tidak ditemukan, `409` bentrok (data sudah dipakai atau masih terpakai).
- Gambar yang diunggah dilayani dari `/uploads/...` (materi dan soal): maksimum 2 MB, format jpg, png, atau webp.
- Satu pengguna dapat memiliki beberapa sesi; kunci tahap pembelajaran dijelaskan di bawah.

## Alur belajar pengguna

Tiap materi punya 4 tahap yang harus diselesaikan **berurutan**:
membaca materi, membuka animasi, mengerjakan kuis, mengerjakan Soal Spesial (susun langkah algoritma).
Setelah materi selesai, pengguna dapat mengerjakan Evaluasi Akhir (soal diambil dari materi yang sudah diselesaikan).

## Daftar endpoint

Penanda akses: **publik**, **login** (admin atau pengguna), **pengguna** (peran `user`), **admin** (peran `admin`).

### Umum dan autentikasi

| Metode | Jalur | Akses | Keterangan |
|---|---|---|---|
| GET | `/ping` | publik | cek server hidup (tanpa awalan `/api`) |
| POST | `/api/auth/register` | publik | daftar pengguna baru |
| POST | `/api/auth/login` | publik | login admin atau pengguna |
| GET | `/api/auth/me` | login | data akun yang sedang login |
| PUT | `/api/auth/password` | login | ganti kata sandi sendiri |
| POST | `/api/auth/lupa-password` | publik | minta tautan reset kata sandi lewat email |
| POST | `/api/auth/reset-password` | publik | atur kata sandi baru memakai token dari email |
| POST | `/api/algoritma/:nama/simulasi` | login | simulasi langkah algoritma |

**Register** `POST /api/auth/register`

```json
{ "nama": "Nama Lengkap", "username": "hurufangka", "email": "a@b.com", "password": "min6karakter" }
```
`201` → `{ "token": "...", "role": "user", "akun": { ... } }`. `409` jika email atau username sudah dipakai.
`username` hanya huruf dan angka (3–50), `password` 6–72 karakter.

**Login** `POST /api/auth/login`

```json
{ "email": "a@b.com", "password": "..." }
```
`200` → `{ "token": "...", "role": "user" | "admin", "akun": { ... } }`.
`401` jika email atau kata sandi salah, `403` jika akun diblokir.

**Ganti kata sandi** `PUT /api/auth/password`

```json
{ "password_lama": "...", "password_baru": "..." }
```
`200` → `{ "pesan": "kata sandi berhasil diubah" }`. Kata sandi baru minimal 6 karakter (admin: minimal 8) dan tidak boleh
sama dengan yang lama. Kata sandi lama salah dibalas `400`, bukan `401`, agar frontend tidak mengira token habis.

**Lupa kata sandi lewat email** (untuk pengguna yang tidak bisa login)

1. `POST /api/auth/lupa-password`

   ```json
   { "email": "a@b.com" }
   ```
   Selalu `200` dengan pesan yang sama, baik email terdaftar maupun tidak (supaya email tidak bisa diperiksa orang lain):
   `{ "pesan": "jika email terdaftar, tautan untuk mengatur ulang kata sandi telah dikirim" }`.
   Bila terdaftar dan akun aktif, server mengirim email berisi tautan
   `FRONTEND_URL/reset-password?token=<64 karakter>`. Permintaan baru untuk akun yang sama dalam 60 detik diabaikan.
2. `POST /api/auth/reset-password`

   ```json
   { "token": "<64 karakter dari tautan>", "password_baru": "minimal6karakter" }
   ```
   `200` → `{ "pesan": "kata sandi berhasil diatur ulang, silakan login" }`.
   `400` bila token salah, sudah dipakai, atau kedaluwarsa (`"tautan reset tidak valid atau sudah kedaluwarsa"`),
   atau bila `token` bukan tepat 64 karakter heksadesimal / kata sandi kurang dari 6 karakter
   (`"data tidak valid"`; untuk admin minimal 8 karakter).
   Token hanya berlaku sekali dan semua token lain milik akun itu ikut dicabut.

Alternatif tanpa email: admin dapat membuat kata sandi sementara lewat `PUT /api/admin/pengguna/:id/password`.

**Simulasi** `POST /api/algoritma/:nama/simulasi` dengan `:nama` salah satu dari
`bubble_sort`, `selection_sort`, `merge_sort`, `quick_sort`.

```json
{ "data": [5, 1, 3, 12, 10], "arah": "naik" }
```
Mengembalikan `jumlah_langkah` dan daftar `langkah` (untuk animasi). Semua langkah dihitung penuh di backend,
jadi frontend cukup membaca `langkah[n]` untuk maju, mundur, jeda, dan menggeser slider.

Merge sort memakai bentuk langkah sendiri (`algoritma/merge_animasi.go`). Selain `i`, `j`, `susunan_sesudah`,
`baris_kode`, dan `penjelasan`, tiap langkah punya `jenis` (`mulai`, `bagi`, `gabung_mulai`, `bandingkan`, `tulis`,
`salin_sisa`, `terurut`, `selesai`) dan objek `merge`: rentang aktif `l`, `m`, `r`; salinan `L` dan `R`; jumlah elemen
yang sudah terpakai `pi` dan `pj`; indeks tulis `k`; serta `status` (satu per kotak: `pudar`, `aktif`, `banding`,
`ditulis`, `terurut`, `akhir`). Objek `merge` tidak ada pada langkah `mulai`. Contoh: `[19, 2, 5, 99]` menghasilkan
24 langkah dan `[27, 38, 43, 3, 9, 82, 10]` menghasilkan 54 langkah. Soal Spesial merge sort memakai mesin langkah
yang berbeda (`sisi`, `kiri`, `kanan`, `hasil`).

### Pengguna (peran `user`)

| Metode | Jalur | Keterangan |
|---|---|---|
| GET | `/api/materi` | daftar materi |
| GET | `/api/materi/:id` | isi satu materi |
| POST | `/api/materi/:id/progres/:tahap` | tandai tahap selesai (berurutan) |
| GET | `/api/progres` | ringkasan progres belajar |
| POST | `/api/materi/:id/kuis/mulai` | mulai kuis, membuat sesi |
| GET | `/api/materi/:id/kuis/terakhir` | kuis terakhir pada materi |
| GET | `/api/sesi/:id` | detail sesi |
| POST | `/api/sesi/:id/soal/:id_soal/jawab` | kirim jawaban satu soal |
| POST | `/api/sesi/:id/selesai` | akhiri sesi dan hitung skor |
| GET | `/api/sesi/:id/pembahasan` | pembahasan setelah sesi selesai |
| POST | `/api/materi/:id/spesial/mulai` | mulai Soal Spesial |
| GET | `/api/materi/:id/spesial/terakhir` | Soal Spesial terakhir |
| POST | `/api/sesi/:id/soal/:id_soal/langkah` | kirim satu langkah algoritma |
| POST | `/api/sesi/:id/soal/:id_soal/petunjuk` | minta petunjuk (mengurangi poin) |
| GET | `/api/evaluasi/status` | apakah Evaluasi Akhir sudah bisa dikerjakan |
| POST | `/api/evaluasi/mulai` | mulai Evaluasi Akhir |
| GET | `/api/evaluasi/terakhir` | hasil Evaluasi Akhir terakhir |

### Admin (peran `admin`)

Semua di bawah `/api/admin`.

| Metode | Jalur | Keterangan |
|---|---|---|
| GET, POST | `/admins` | daftar dan tambah admin |
| GET | `/algoritma` | daftar algoritma yang tersedia |
| GET, POST | `/materi` | daftar dan tambah materi |
| GET, PUT, DELETE | `/materi/:id` | detail, ubah, hapus materi (409 bila masih punya form, soal, sesi, atau progres) |
| POST | `/materi/:id/gambar` | unggah gambar materi |
| DELETE | `/materi/:id/gambar/:id_gambar` | hapus gambar materi |
| GET, POST | `/materi/:id/form` | daftar dan tambah form (kuis atau Soal Spesial) |
| GET | `/evaluasi/form` | detail form Evaluasi Akhir |
| GET, PUT, DELETE | `/form/:id` | detail, ubah, hapus form |
| POST | `/form/:id/soal` | tambah soal |
| GET, PUT, DELETE | `/soal/:id` | detail, ubah, hapus soal |
| POST, DELETE | `/soal/:id/gambar` | unggah dan hapus gambar soal (satu gambar per soal) |
| GET | `/dashboard` | ringkasan untuk dashboard admin |
| GET | `/pengguna` | daftar pengguna (lihat paginasi) |
| GET | `/pengguna/:id` | detail dan progres satu pengguna |
| POST | `/pengguna/:id/reset-progres` | hapus progres, sesi, dan jawaban pengguna (akun tetap) |
| PATCH | `/pengguna/:id/status` | blokir atau aktifkan akun |
| PUT | `/pengguna/:id/password` | reset kata sandi pengguna |

**Paginasi pengguna** `GET /api/admin/pengguna?cari=&halaman=1&per_halaman=10`

- `cari` (opsional): mencocokkan nama, email, atau username.
- `halaman` mulai dari 1 (bawaan 1). `per_halaman` bawaan 10, maksimum 100.
- Respons:

```json
{
  "total": 3,
  "halaman": 1,
  "per_halaman": 2,
  "total_halaman": 2,
  "data": [ { "id_user": 1, "nama": "...", "username": "...", "email": "...", "is_aktif": true,
              "tanggal_bergabung": "...", "jumlah_materi": 5, "tahap_selesai": 4, "tahap_total": 20,
              "persen": 20, "kuis_selesai": 1, "spesial_selesai": 1,
              "evaluasi": { "jumlah_benar": 1, "jumlah_soal": 10 }, "aktivitas_terakhir": "..." } ]
}
```
`total` adalah jumlah semua pengguna yang cocok, bukan jumlah pada halaman itu. `evaluasi` bernilai `null` bila belum pernah selesai.

**Blokir atau aktifkan** `PATCH /api/admin/pengguna/:id/status`

```json
{ "is_aktif": false }
```

**Reset kata sandi pengguna** `PUT /api/admin/pengguna/:id/password` (tanpa body)

```json
{ "pesan": "...", "id_user": 13, "email": "...", "password_sementara": "xxxxxxxxxx" }
```
Kata sandi sementara hanya ditampilkan satu kali. Berikan ke pengguna, lalu pengguna menggantinya sendiri
lewat `PUT /api/auth/password`. Token yang sudah terbit tetap berlaku sampai kedaluwarsa.

## Pengujian dengan Postman

Atur variabel `base` (misal `http://localhost:8080`). Login dulu, lalu pakai token pada tab Authorization (Bearer Token).
Gunakan akun uji, jangan akun asli, dan jangan menempelkan token atau kata sandi ke chat atau repositori.

## Frontend

Kode frontend ada di `frontend/` (cara menjalankan: lihat "Menjalankan frontend"). Alamat dev yang diizinkan CORS
secara bawaan: `http://localhost:5173` dan `http://127.0.0.1:5173` (ubah lewat `FRONTEND_ORIGIN` di `.env` backend).

Halaman yang tersedia:

- **Publik:** `/masuk`, `/daftar`, `/lupa-password`, dan `/reset-password?token=...`. Alamat terakhir harus sama dengan
  yang dibentuk backend dari `FRONTEND_URL`.
- **Pengguna:** beranda (`/`), materi dengan 4 tahap (`/materi/:id`, `/animasi`, `/kuis`, `/spesial`), `/evaluasi`,
  `/pembahasan`, dan ganti kata sandi (`/akun`).
- **Admin:** `/admin` (dashboard), `/admin/pengguna` dan detailnya, `/admin/materi`, `/admin/bank-soal`, dan ganti
  kata sandi (`/admin/akun`).
