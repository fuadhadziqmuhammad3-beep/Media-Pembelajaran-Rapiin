import { useParams } from "react-router-dom";
import type { MateriBerProgres } from "../types/api";
import { useDataSiswa } from "./dataSiswa";

/** Materi yang sedang dibuka (dari /materi/:id), diambil dari data yang sudah dimuat LayoutSiswa. */
export function useMateriIni(): MateriBerProgres | undefined {
  const { id } = useParams();
  const { materi } = useDataSiswa();
  return materi.find((m) => String(m.id_materi) === id);
}
