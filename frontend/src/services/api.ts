import type { GantiPasswordInput, FormDetail, FormEvaluasiResp, FormSoal, SoalAdmin, SoalInput, Materi, MateriInput, AuthResp, DashboardResp, DaftarPenggunaResp, DetailPenggunaResp, ResetPasswordPenggunaResp, ResetProgresResp, UbahStatusPenggunaResp, StatusEvaluasi, ErrorResp, JawabKuisInput, LangkahInput, LangkahResp, PembahasanResp, PetunjukResp, JawabKuisResp, LoginInput, LupaPasswordInput, MateriBerProgres, MeResp, PesanResp, Progres, RegisterInput, ResetPasswordInput, RingkasanProgres, SesiResp, SesiTerakhirResp, SimulasiInput, SimulasiResp } from "../types/api";

const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
const KUNCI_TOKEN = "rapiin_token";

export function ambilToken(): string | null {
  try {
    return localStorage.getItem(KUNCI_TOKEN);
  } catch {
    return null;
  }
}

export function simpanToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(KUNCI_TOKEN, token);
    else localStorage.removeItem(KUNCI_TOKEN);
  } catch {
    /* penyimpanan diblokir: abaikan */
  }
}

export class GalatApi extends Error {
  status: number;
  detail?: string;
  constructor(status: number, pesan: string, detail?: string) {
    super(pesan);
    this.status = status;
    this.detail = detail;
  }
}

export async function panggil<T>(metode: string, jalur: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  const token = ambilToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${jalur}`, {
      method: metode,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new GalatApi(0, "Tidak bisa terhubung ke server. Pastikan backend menyala.");
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const galat = (data ?? {}) as Partial<ErrorResp>;
    // 401 di login / ganti password berarti "kata sandi salah", bukan token habis.
    if (res.status === 401 && token && !jalur.startsWith("/api/auth/login") && jalur !== "/api/auth/password") {
      simpanToken(null); // token habis atau tidak sah
    }
    const teks = galat.error ?? "Terjadi kesalahan";
    throw new GalatApi(res.status, teks.charAt(0).toUpperCase() + teks.slice(1), galat.detail);
  }
  return data as T;
}

export const masuk = (input: LoginInput) => panggil<AuthResp>("POST", "/api/auth/login", input);
export const dataAkun = () => panggil<MeResp>("GET", "/api/auth/me");
export const ringkasanProgres = () => panggil<RingkasanProgres>("GET", "/api/progres");
export const daftar = (input: RegisterInput) => panggil<AuthResp>("POST", "/api/auth/register", input);
export const lupaPassword = (input: LupaPasswordInput) => panggil<PesanResp>("POST", "/api/auth/lupa-password", input);
export const resetPassword = (input: ResetPasswordInput) => panggil<PesanResp>("POST", "/api/auth/reset-password", input);
export const gantiPassword = (input: GantiPasswordInput) => panggil<unknown>("PUT", "/api/auth/password", input);
export const daftarMateri = () => panggil<{ data: MateriBerProgres[] }>("GET", "/api/materi");

/** Pesan galat yang aman ditampilkan ke pengguna. */
export const pesanGalat = (err: unknown): string => (err instanceof GalatApi ? err.message : "Terjadi kesalahan");
/** Alamat gambar dari backend berbentuk "/uploads/materi/xxx.jpg": awali dengan alamat server. */
export const urlBackend = (jalur: string): string => (jalur.startsWith("http") ? jalur : `${BASE_URL}${jalur}`);

export const detailMateri = (id: number) => panggil<{ materi: MateriBerProgres }>("GET", `/api/materi/${id}`);
/** Hanya "materi" dan "animasi" yang ditandai manual; kuis dan soal spesial otomatis saat selesai. */
export const tandaiTahap = (id: number, tahap: "materi" | "animasi") =>
  panggil<{ progres: Progres }>("POST", `/api/materi/${id}/progres/${tahap}`);
export const simulasi = (algoritma: string, input: SimulasiInput) =>
  panggil<SimulasiResp>("POST", `/api/algoritma/${algoritma}/simulasi`, input);

// ───────── Kuis (fill_blank) ─────────
export const kuisTerakhir = (idMateri: number) => panggil<SesiTerakhirResp>("GET", `/api/materi/${idMateri}/kuis/terakhir`);
/** 201 = sesi baru, 200 = melanjutkan sesi yang masih berlangsung. */
export const mulaiKuis = (idMateri: number) => panggil<SesiResp>("POST", `/api/materi/${idMateri}/kuis/mulai`);
export const detailSesi = (idSesi: number) => panggil<SesiResp>("GET", `/api/sesi/${idSesi}`);
export const jawabKuis = (idSesi: number, idSoal: number, input: JawabKuisInput) =>
  panggil<JawabKuisResp>("POST", `/api/sesi/${idSesi}/soal/${idSoal}/jawab`, input);

// ───────── Soal Spesial (drag_drop) ─────────
export const spesialTerakhir = (idMateri: number) => panggil<SesiTerakhirResp>("GET", `/api/materi/${idMateri}/spesial/terakhir`);
/** 201 = sesi baru, 200 = melanjutkan. 404 bila materi belum punya soal spesial. */
export const mulaiSpesial = (idMateri: number) => panggil<SesiResp>("POST", `/api/materi/${idMateri}/spesial/mulai`);
export const langkahSpesial = (idSesi: number, idSoal: number, input: LangkahInput) =>
  panggil<LangkahResp>("POST", `/api/sesi/${idSesi}/soal/${idSoal}/langkah`, input);
/** Setiap pemanggilan menambah jumlah petunjuk (potong 5 poin). */
export const petunjukSpesial = (idSesi: number, idSoal: number) =>
  panggil<PetunjukResp>("POST", `/api/sesi/${idSesi}/soal/${idSoal}/petunjuk`);

// ───────── Pembahasan ─────────
export const pembahasanSesi = (idSesi: number) => panggil<PembahasanResp>("GET", `/api/sesi/${idSesi}/pembahasan`);
/** Terverifikasi (evaluasi_user.go): pembahasan evaluasi terakhir yang SELESAI, bentuknya sama dengan pembahasan sesi. 404 bila belum ada. */
export const evaluasiTerakhir = () => panggil<PembahasanResp>("GET", "/api/evaluasi/terakhir");

// ───────── Evaluasi Akhir ─────────
export const statusEvaluasi = () => panggil<StatusEvaluasi>("GET", "/api/evaluasi/status");
/** 201 = sesi baru, 200 = melanjutkan sesi yang berlangsung. */
export const mulaiEvaluasi = () => panggil<SesiResp>("POST", "/api/evaluasi/mulai");

// ───────── Admin: dashboard & pengguna ─────────
export const dashboardAdmin = () => panggil<DashboardResp>("GET", "/api/admin/dashboard");
export const daftarPengguna = (halaman: number, cari: string) => {
  const q = new URLSearchParams({ halaman: String(halaman), per_halaman: "10" });
  if (cari) q.set("cari", cari);
  return panggil<DaftarPenggunaResp>("GET", `/api/admin/pengguna?${q.toString()}`);
};
export const detailPengguna = (id: number) => panggil<DetailPenggunaResp>("GET", `/api/admin/pengguna/${id}`);
export const resetProgresPengguna = (id: number) => panggil<ResetProgresResp>("POST", `/api/admin/pengguna/${id}/reset-progres`);
export const ubahStatusPengguna = (id: number, isAktif: boolean) =>
  panggil<UbahStatusPenggunaResp>("PATCH", `/api/admin/pengguna/${id}/status`, { is_aktif: isAktif });
/** [BELUM TERVERIFIKASI] path dan body: diasumsikan tanpa body, membalas password sementara satu kali. */
export const resetPasswordPengguna = (id: number) => panggil<ResetPasswordPenggunaResp>("PUT", `/api/admin/pengguna/${id}/password`);

// ───────── Admin: materi ─────────
export const daftarMateriAdmin = () => panggil<{ data: Materi[] }>("GET", "/api/admin/materi");
export const detailMateriAdmin = (id: number) => panggil<{ materi: Materi }>("GET", `/api/admin/materi/${id}`);
export const tambahMateri = (input: MateriInput) => panggil<{ materi: Materi }>("POST", "/api/admin/materi", input);
export const ubahMateri = (id: number, input: MateriInput) => panggil<{ materi: Materi }>("PUT", `/api/admin/materi/${id}`, input);
/** 409 bila materi sudah dipakai (soal, sesi, atau progres user). */
export const hapusMateri = (id: number) => panggil<PesanResp>("DELETE", `/api/admin/materi/${id}`);
export const hapusGambarMateri = (id: number, idGambar: number) =>
  panggil<PesanResp>("DELETE", `/api/admin/materi/${id}/gambar/${idGambar}`);

/** Unggah gambar materi (multipart, field "gambar"; jpg/png/webp, maks 2 MB, maks 5 gambar per materi). */
export async function unggahGambarMateri(id: number, berkas: File): Promise<void> {
  const form = new FormData();
  form.append("gambar", berkas);
  const token = ambilToken();
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/api/admin/materi/${id}/gambar`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
  } catch {
    throw new GalatApi(0, "Tidak bisa terhubung ke server. Pastikan backend menyala.");
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as Partial<ErrorResp> | null;
    throw new GalatApi(res.status, data?.error ?? "Gagal mengunggah gambar");
  }
}

// ───────── Admin: bank soal (form + soal) ─────────
// Form: tipe fill_blank = tahap Kuis, drag_drop = tahap Soal Spesial; satu form per materi per tahap.
export const daftarFormMateri = (idMateri: number) => panggil<{ data: FormSoal[] }>("GET", `/api/admin/materi/${idMateri}/form`);
export const tambahForm = (idMateri: number, tipe: "fill_blank" | "drag_drop", jumlahTampil: number) =>
  panggil<{ form: FormSoal }>("POST", `/api/admin/materi/${idMateri}/form`, { tipe_soal: tipe, jumlah_tampil: jumlahTampil });
export const detailForm = (idForm: number) => panggil<{ form: FormDetail }>("GET", `/api/admin/form/${idForm}`);
export const ubahForm = (idForm: number, jumlahTampil: number) =>
  panggil<{ form: FormSoal }>("PUT", `/api/admin/form/${idForm}`, { jumlah_tampil: jumlahTampil });
/** 409 bila soal di form sudah pernah dijawab siswa; form Evaluasi tidak bisa dihapus. */
export const hapusForm = (idForm: number) => panggil<PesanResp>("DELETE", `/api/admin/form/${idForm}`);
export const formEvaluasi = () => panggil<FormEvaluasiResp>("GET", "/api/admin/evaluasi/form");
export const tambahSoal = (idForm: number, input: SoalInput) => panggil<{ soal: SoalAdmin }>("POST", `/api/admin/form/${idForm}/soal`, input);
export const ubahSoal = (idSoal: number, input: SoalInput) => panggil<{ soal: SoalAdmin }>("PUT", `/api/admin/soal/${idSoal}`, input);
/** 409 bila soal sudah pernah dijawab siswa. */
export const hapusSoal = (idSoal: number) => panggil<PesanResp>("DELETE", `/api/admin/soal/${idSoal}`);
