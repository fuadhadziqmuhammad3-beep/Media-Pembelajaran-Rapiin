import { useCallback, useEffect, useState } from "react";

export type StatusMaskot = "benar" | "salah" | null;

export function useMaskotKuis(durasi = 2000) {
  const [status, setStatus] = useState<StatusMaskot>(null);
  // naik setiap kali maskot dipanggil, supaya animasi mengulang
  // walaupun hasilnya sama dua kali berturut-turut
  const [pemicu, setPemicu] = useState(0);

  useEffect(() => {
    if (!status) return;
    const t = setTimeout(() => setStatus(null), durasi);
    return () => clearTimeout(t);
  }, [status, pemicu, durasi]);

  const tampilkan = useCallback((s: "benar" | "salah") => {
    setStatus(s);
    setPemicu((n) => n + 1);
  }, []);

  return { status, pemicu, tampilkan };
}