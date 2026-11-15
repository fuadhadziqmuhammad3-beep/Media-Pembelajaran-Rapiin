import type { AuthResp, StatusEvaluasi, ErrorResp, JawabKuisInput, LangkahInput, LangkahResp, PembahasanResp, PetunjukResp, JawabKuisResp, LoginInput, LupaPasswordInput, MateriBerProgres, MeResp, PesanResp, Progres, RegisterInput, ResetPasswordInput, RingkasanProgres, SesiResp, SesiTerakhirResp, SimulasiInput, SimulasiResp } from "../types/api";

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
    if (res.status === 401 && token && !jalur.startsWith("/api/auth/login")) {
      simpanToken(null); // token habis atau tidak sah
    }
    throw new GalatApi(res.status, galat.error ?? "Terjadi kesalahan", galat.detail);
  }
  return data as T;
}

export const masuk = (input: LoginInput) => panggil<AuthResp>("POST", "/api/auth/login", input);
export const dataAkun = () => panggil<MeResp>("GET", "/api/auth/me");
export const ringkasanProgres = () => panggil<RingkasanProgres>("GET", "/api/progres");
export const daftar = (input: RegisterInput) => panggil<AuthResp>("POST", "/api/auth/register", input);
export const lupaPassword = (input: LupaPasswordInput) => panggil<PesanResp>("POST", "/api/auth/lupa-password", input);
export const resetPassword = (input: ResetPasswordInput) => panggil<PesanResp>("POST", "/api/auth/reset-password", input);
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
