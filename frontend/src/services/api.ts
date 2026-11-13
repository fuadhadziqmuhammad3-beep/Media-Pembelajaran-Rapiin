import type { AuthResp, ErrorResp, LoginInput, MeResp, RegisterInput, RingkasanProgres } from "../types/api";

const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
const KUNCI_TOKEN = "rapiin_token";

export function ambilToken(): string | null {
  try { return localStorage.getItem(KUNCI_TOKEN); } catch { return null; }
}
export function simpanToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(KUNCI_TOKEN, token);
    else localStorage.removeItem(KUNCI_TOKEN);
  } catch { /* penyimpanan diblokir: abaikan */ }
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

// Satu fungsi kecil per endpoint, dengan tipe dari types/api.ts
export const masuk = (input: LoginInput) => panggil<AuthResp>("POST", "/api/auth/login", input);
export const dataAkun = () => panggil<MeResp>("GET", "/api/auth/me");
export const ringkasanProgres = () => panggil<RingkasanProgres>("GET", "/api/progres");
export const daftar = (input: RegisterInput) => panggil<AuthResp>("POST", "/api/auth/register", input);

// TAMBAHAN: halaman Lupa Kata Sandi, Kata Sandi Baru, Tambah Soal, dan tombol keluar
export type PesanResp = { pesan?: string };
export type SoalInput = { materi: string; pertanyaan: string; kode: string; penjelasan: string };

export const lupaSandi = (email: string) =>
  panggil<PesanResp>("POST", "/api/auth/lupa-sandi", { email });
export const resetSandi = (token: string, password: string) =>
  panggil<PesanResp>("POST", "/api/auth/reset-sandi", { token, password });
export const tambahSoal = (input: SoalInput) =>
  panggil<PesanResp>("POST", "/api/admin/soal", input);
export const keluar = () => simpanToken(null);