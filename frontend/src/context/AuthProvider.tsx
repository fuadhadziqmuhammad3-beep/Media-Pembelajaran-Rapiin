import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ambilToken, dataAkun, simpanToken } from "../services/api";
import type { AuthResp, MeResp } from "../types/api";
import { AuthContext } from "./AuthContext";

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [sesi, setSesi] = useState<MeResp | null>(null);
  // Kalau ada token tersimpan, kita belum tahu itu masih sah atau tidak: tunggu server.
  const [memuat, setMemuat] = useState<boolean>(() => ambilToken() !== null);

  useEffect(() => {
    if (ambilToken() === null) return;
    let dibatalkan = false;
    dataAkun()
      .then((r) => {
        if (!dibatalkan) setSesi(r);
      })
      .catch(() => simpanToken(null)) // token kedaluwarsa / akun diblokir
      .finally(() => {
        if (!dibatalkan) setMemuat(false);
      });
    return () => {
      dibatalkan = true;
    };
  }, []);

  const nilai = useMemo(
    () => ({
      sesi,
      memuat,
      masukDengan: (r: AuthResp) => {
        setSesi(r);
        setMemuat(false);
      },
      keluar: () => {
        simpanToken(null);
        setSesi(null);
      },
    }),
    [sesi, memuat],
  );

  return <AuthContext.Provider value={nilai}>{children}</AuthContext.Provider>;
}
