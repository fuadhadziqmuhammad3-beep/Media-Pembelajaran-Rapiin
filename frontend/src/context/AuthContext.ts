import { createContext, useContext } from "react";
import type { AuthResp, MeResp } from "../types/api";

export interface NilaiAuth {
  /** Data akun yang sedang masuk (role + akun), atau null kalau belum masuk. */
  sesi: MeResp | null;
  /** true selama token yang tersimpan masih diperiksa ke server. */
  memuat: boolean;
  /** Dipanggil setelah login/daftar berhasil. */
  masukDengan: (r: AuthResp) => void;
  /** Hapus token dan data akun. */
  keluar: () => void;
}

export const AuthContext = createContext<NilaiAuth | null>(null);

export function useAuth(): NilaiAuth {
  const nilai = useContext(AuthContext);
  if (!nilai) throw new Error("useAuth harus dipakai di dalam <AuthProvider>");
  return nilai;
}
