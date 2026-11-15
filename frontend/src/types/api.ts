// types/api.ts — tipe respons API backend RAPIIN (Go + Gin).
// Sumber: struct + tag json di backend/handlers dan backend/models, dicocokkan dengan c.JSON(...).
// Tanda [BELUM TERVERIFIKASI] = bagian yang belum dicek langsung ke kode Go, bisa kurang atau berbeda.
// Waktu (time.Time) dikirim sebagai string ISO 8601. Pointer Go (*T) menjadi `T | null`.

// ───────── Umum ─────────
export type ISOWaktu = string;
export type Peran = "admin" | "user";
export type ArahUrutan = "naik" | "turun";
export type NamaAlgoritma = "bubble_sort" | "selection_sort" | "merge_sort" | "quick_sort";
export type TahapSesi = "kuis" | "spesial" | "evaluasi";
export type TipeSoal = "fill_blank" | "drag_drop";
export type StatusJawaban = "belum" | "benar" | "gagal";
export type StatusSesi = "berlangsung" | "selesai";
export type StatusMateri = "belum" | "berjalan" | "selesai";

export interface ErrorResp {
  error: string;
  detail?: string; // hanya pada 400 validasi
}
export interface PesanResp {
  pesan: string;
}
export interface Paginasi<T> {
  total: number;
  halaman: number;
  per_halaman: number;
  total_halaman: number;
  data: T[];
}

// ───────── Autentikasi ─────────
export interface Admin {
  id_admin: number;
  nama: string;
  username: string;
  email: string;
}
export interface User {
  id_user: number;
  nama: string;
  username: string;
  email: string;
  tanggal_bergabung: ISOWaktu;
  is_aktif: boolean;
}
// POST /api/auth/register (201), POST /api/auth/login (200)
export type AuthResp =
  | { token: string; role: "admin"; akun: Admin }
  | { token: string; role: "user"; akun: User };
// GET /api/auth/me
export type MeResp =
  | { role: "admin"; akun: Admin }
  | { role: "user"; akun: User };

export interface RegisterInput { nama: string; username: string; email: string; password: string } // password 6–72
export interface LoginInput { email: string; password: string }
export interface GantiPasswordInput { password_lama: string; password_baru: string } // PUT /api/auth/password
export interface LupaPasswordInput { email: string }                                 // POST /api/auth/lupa-password
export interface ResetPasswordInput { token: string; password_baru: string }         // POST /api/auth/reset-password (token 64 karakter hex)

// ───────── Materi ─────────
export interface AdminRingkas { id_admin: number; nama: string }
export interface GambarMateri { id_gambar: number; url: string; urutan: number }

export interface Materi {
  id_materi: number;
  judul: string;
  isi_materi?: string; // omitempty: kosong pada daftar
  algoritma: string;
  urutan: number;
  pertanyaan_pemantik: string | null;
  petunjuk_pemantik: string | null;
  petunjuk_pengerjaan: string | null;
  tanggal_dibuat: ISOWaktu;
  admin: AdminRingkas;
  gambar: GambarMateri[];
}
export interface MateriInput {
  judul: string;
  isi_materi: string;
  algoritma: string;
  urutan: number; // >= 1
  pertanyaan_pemantik?: string | null;
  petunjuk_pemantik?: string | null;
  petunjuk_pengerjaan?: string | null;
}
export interface TahapTerbuka { materi: boolean; animasi: boolean; kuis: boolean; spesial: boolean }
export interface Progres {
  materi_dibaca: boolean;
  animasi_dibuka: boolean;
  kuis_selesai: boolean;
  spesial_selesai: boolean;
  tahap_selesai: number;
  status: StatusMateri;
  terbuka: TahapTerbuka;
}
// GET /api/materi/:id → { materi: MateriBerProgres } (terverifikasi).
// GET /api/materi → { data: MateriBerProgres[] } (terverifikasi; isi_materi dikosongkan, urut urutan ASC).
export interface MateriBerProgres extends Materi { progres: Progres }
export type AlgoritmaInfo = NamaAlgoritma[]; // terverifikasi: algoritma.Daftar = ["bubble_sort","selection_sort","merge_sort","quick_sort"]

// Ringkasan beranda: GET /api/progres
export interface RingkasanProgres {
  tahap_selesai: number;
  tahap_total: number;
  persen: number;
  evaluasi_terbuka: boolean;
}

// ───────── Sesi kuis / spesial / evaluasi ─────────
export interface Pasangan { i: number; j: number }
export interface MergeInfo {
  penggabungan: number;
  total_penggabungan: number;
  kiri: number[];
  kanan: number[];
  hasil: number[];
}
export interface SpesialInfo {
  algoritma: string;
  arah_urutan: ArahUrutan;
  data_awal: number[];
  kode_c: string[];
  susunan_sekarang: number[];
  langkah_diterima: number;
  total_langkah: number;
  pasangan_sekarang: Pasangan | null;
  jumlah_petunjuk: number;
  poin_sekarang: number;
  merge?: MergeInfo;
}
export interface SoalUser {
  nomor: number;
  id_soal: number;
  tipe_soal: TipeSoal;
  pertanyaan: string;
  gambar: string | null;
  kode_soal: string | null;
  jumlah_kosong: number;
  status: StatusJawaban;
  jumlah_salah: number;
  sisa_kesempatan: number;
  jawaban_terakhir: string[];
  spesial?: SpesialInfo; // hanya drag_drop
}
export interface Sesi {
  id_sesi_kuis: number;
  id_materi: number | null; // null untuk Evaluasi
  tahap: TahapSesi;
  status: StatusSesi;
  waktu_mulai: ISOWaktu;
  waktu_selesai: ISOWaktu | null;
  total_waktu_detik: number;
  total_point: number;
  jumlah_soal: number;
  jumlah_benar: number;
  soal: SoalUser[];
}
export interface SesiRingkas {
  id_sesi_kuis: number;
  status: StatusSesi;
  jumlah_soal: number;
  jumlah_benar: number;
  total_point: number;
  waktu_mulai: ISOWaktu;
  waktu_selesai: ISOWaktu | null;
}
// POST mulai kuis / spesial / evaluasi (201 baru, 200 lanjutan), GET /api/sesi/:id → { sesi }
export interface SesiResp { sesi: Sesi }
// GET .../terakhir (kuis, spesial, evaluasi)
export interface SesiTerakhirResp { berlangsung: SesiRingkas | null; terakhir_selesai: SesiRingkas | null }

// Jawab soal fill_blank. Body: { jawaban: string[] } → { hasil }
export interface JawabKuisInput { jawaban: string[] }
export interface HasilJawabKuis {
  benar: boolean;
  status: StatusJawaban;
  jumlah_salah: number;
  sisa_kesempatan: number;
  sesi_selesai: boolean;
}
export interface JawabKuisResp { hasil: HasilJawabKuis }

// Soal Spesial (drag_drop). Aksi: "tukar" | "lewati" (bubble/selection/quick) | "ambil" (merge, pakai `sisi`).
export type AksiLangkah = "tukar" | "lewati" | "ambil";
export interface LangkahInput { aksi: AksiLangkah; i?: number; j?: number; sisi?: "kiri" | "kanan" }
export interface HasilLangkah {
  diterima: boolean;
  status: StatusJawaban;
  jumlah_salah: number;
  sisa_kesempatan: number;
  penjelasan: string;
  susunan_sekarang: number[];
  pasangan_sekarang: Pasangan | null;
  point_didapat: number;
  sesi_selesai: boolean;
  merge?: MergeInfo;
}
export interface LangkahResp { hasil: HasilLangkah }
export interface Petunjuk {
  aksi: AksiLangkah;
  i: number;
  j: number;
  penjelasan: string;
  jumlah_petunjuk: number;
  poin_sekarang: number;
  sisi?: "kiri" | "kanan";
}
export interface PetunjukResp { petunjuk: Petunjuk }

// Simulasi animasi: POST /api/algoritma/:nama/simulasi (terverifikasi dari handler SimulasiAlgoritma:
// data 2–12 angka, tiap angka -999..999; keempat algoritma sudah punya mesin).
export interface SimulasiInput { data: number[]; arah: ArahUrutan }
export interface LangkahSimulasi {
  aksi: AksiLangkah;
  i: number;
  j: number;
  putaran: number;
  penjelasan: string;
  baris_kode: number[]; // nomor baris Kode C yang disorot (mulai 1)
  susunan_sesudah: number[];
  // Khusus merge sort (terverifikasi dari algoritma/mesin.go; i = posisi depan di kiri, j = di kanan)
  sisi?: "kiri" | "kanan";
  kiri?: number[];
  kanan?: number[];
  hasil?: number[];
}
export interface SimulasiResp {
  algoritma: string;
  arah_urutan: ArahUrutan;
  data_awal: number[];
  kode_c: string[];
  jumlah_langkah: number;
  langkah: LangkahSimulasi[];
}

// Evaluasi Akhir: GET /api/evaluasi/status (terverifikasi dari evaluasi_user.go).
export interface StatusEvaluasi {
  terbuka: boolean;
  alasan: string;
  materi_selesai: number;
  soal_tersedia: number;
  jumlah_tampil: number;
  berlangsung: SesiRingkas | null;
  terakhir_selesai: SesiRingkas | null;
}

// ───────── Pembahasan ─────────
export interface Kunci { nomor_kosong: number; jawaban: string[] }
export interface PembahasanSpesial {
  algoritma: string;
  arah_urutan: ArahUrutan;
  data_awal: number[];
  kode_c: string[];
  langkah_benar: LangkahSimulasi[];
  langkah_diterima: number;
  jumlah_petunjuk: number;
  point_didapat: number;
}
export interface PembahasanSoal {
  nomor: number;
  id_soal: number;
  id_materi: number;
  judul_materi: string;
  tipe_soal: TipeSoal;
  pertanyaan: string;
  gambar: string | null;
  kode_soal: string | null;
  status: StatusJawaban;
  jumlah_salah: number;
  jawaban_user: string[];
  kunci: Kunci[];
  pembahasan: string | null;
  spesial?: PembahasanSpesial;
}
export interface PembahasanResp { sesi: SesiRingkas; pembahasan: PembahasanSoal[] }

// ───────── Admin: form & soal ─────────
export interface FormSoal {
  id_form: number;
  id_materi: number | null;
  tahap: TahapSesi;
  tipe_soal: TipeSoal;
  jumlah_tampil: number;
  jumlah_soal: number;
  tanggal_dibuat: ISOWaktu;
  admin: AdminRingkas;
}
export interface SoalAdmin {
  id_soal: number;
  id_form: number;
  id_materi: number;
  nomor_urut: number;
  pertanyaan: string;
  gambar: string | null;
  pembahasan: string | null;
  batas_salah: number;
  kode_soal: string | null;  // fill_blank
  arah_urutan: string | null; // drag_drop
  data_awal?: number[];       // drag_drop
  kunci?: Kunci[];            // fill_blank
}
export interface FormDetail extends FormSoal { soal: SoalAdmin[] }
export interface RingkasanMateriEvaluasi {
  id_materi: number;
  judul: string;
  jumlah_soal: number;
  cukup: boolean;
  kurang: number;
}
export interface FormEvaluasiResp { form: FormDetail; ringkasan_materi: RingkasanMateriEvaluasi[] }
export interface SoalInput {
  id_materi?: number;     // hanya untuk soal form Evaluasi
  nomor_urut?: number | null;
  pertanyaan: string;
  pembahasan?: string | null;
  batas_salah?: number | null;
  kode_soal?: string | null;                              // fill_blank
  kunci?: { nomor_kosong: number; jawaban: string[] }[];  // fill_blank
  arah_urutan?: string | null;                            // drag_drop
  data_awal?: number[];                                   // drag_drop
}

// ───────── Admin: akun, dashboard, pengguna ─────────
export interface TambahAdminInput { nama: string; username: string; email: string; password: string } // password 8–72
export interface SkorRingkas { jumlah_benar: number; jumlah_soal: number }

export interface PenggunaRingkas {
  id_user: number;
  nama: string;
  username: string;
  email: string;
  is_aktif: boolean;
  tanggal_bergabung: ISOWaktu;
  jumlah_materi: number;
  tahap_selesai: number;
  tahap_total: number;
  persen: number;
  kuis_selesai: number;
  spesial_selesai: number;
  evaluasi: SkorRingkas | null;
  aktivitas_terakhir: ISOWaktu;
}
// GET /api/admin/pengguna?halaman=&per_halaman=&cari=
export type DaftarPenggunaResp = Paginasi<PenggunaRingkas>;

export interface PenggunaDetail {
  id_user: number;
  nama: string;
  username: string;
  email: string;
  is_aktif: boolean;
  tanggal_bergabung: ISOWaktu;
  aktivitas_terakhir: ISOWaktu;
}
export interface RincianMateri {
  id_materi: number;
  judul: string;
  materi_dibaca: boolean;
  animasi_dibuka: boolean;
  kuis_selesai: boolean;
  spesial_selesai: boolean;
  skor_kuis: SkorRingkas | null;
  ketepatan_spesial: number | null;
}
// GET /api/admin/pengguna/:id
export interface DetailPenggunaResp {
  pengguna: PenggunaDetail;
  progres: { tahap_selesai: number; tahap_total: number; persen: number };
  skor_evaluasi: SkorRingkas | null;
  rincian_materi: RincianMateri[];
}
export interface ResetProgresResp {
  pesan: string;
  jawaban_dihapus: number;
  sesi_dihapus: number;
  progres_dihapus: number;
}
export interface UbahStatusPenggunaResp { pengguna: { id_user: number; is_aktif: boolean } }
export interface ResetPasswordPenggunaResp {
  pesan: string;
  id_user: number;
  email: string;
  password_sementara: string; // tampil sekali saja
}

export interface RekapMateriDashboard {
  id_materi: number;
  judul: string;
  materi_dibaca: number;
  animasi_dibuka: number;
  kuis_selesai: number;
  spesial_selesai: number;
  total_siswa: number;
}
export interface AktivitasDashboard {
  id_user: number;
  nama: string;
  persen: number;
  aktivitas_terakhir: ISOWaktu;
}
// GET /api/admin/dashboard (terverifikasi dari admin_dashboard.go).
// Catatan: tipe angka pasti `rata_rata_progres` dan `rata_rata_skor_evaluasi` (bulat atau desimal, bisa null)
// belum dicek di kode; bila perlu cek variabel rataProgres dan rataEvaluasi.
export interface DashboardResp {
  ringkasan: {
    total_siswa: number;
    siswa_diblokir: number;
    jumlah_materi: number;
    rata_rata_progres: number;
    selesai_semua_materi: number;
    siswa_mengerjakan_evaluasi: number;
    rata_rata_skor_evaluasi: number;
  };
  progres_per_materi: RekapMateriDashboard[];
  aktivitas_terbaru: AktivitasDashboard[];
}
