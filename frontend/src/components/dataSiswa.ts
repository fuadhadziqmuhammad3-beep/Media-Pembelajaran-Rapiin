import { useOutletContext } from "react-router-dom";
import type { MateriBerProgres, RingkasanProgres } from "../types/api";

/** Data yang dimuat sekali oleh LayoutSiswa dan dibagikan ke semua halaman siswa. */
export interface DataSiswa {
  materi: MateriBerProgres[];
  ringkasan: RingkasanProgres;
  /** Muat ulang setelah progres berubah (misalnya selesai kuis). */
  muatUlang: () => Promise<void>;
}

export function useDataSiswa(): DataSiswa {
  return useOutletContext<DataSiswa>();
}
