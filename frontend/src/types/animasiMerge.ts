import type { LangkahSimulasi } from "./api";

// Bentuk langkah animasi merge sort dari POST /api/algoritma/merge_sort/simulasi
// (backend: algoritma.HitungAnimasiMerge). Field lain (i, j, susunan_sesudah, baris_kode,
// penjelasan) sama dengan algoritma lain.
export type StatusKotak = "pudar" | "aktif" | "banding" | "ditulis" | "terurut" | "akhir";

export type JenisMerge =
  | "mulai"
  | "bagi"
  | "gabung_mulai"
  | "bandingkan"
  | "tulis"
  | "salin_sisa"
  | "terurut"
  | "selesai";

export interface InfoMerge {
  l: number;
  m: number;
  r: number;
  L: number[];
  R: number[];
  pi: number; // jumlah elemen L yang sudah terpakai
  pj: number; // jumlah elemen R yang sudah terpakai
  k: number; // indeks arr yang akan/sedang ditulis, -1 bila tidak ada
  status: StatusKotak[]; // satu status per indeks arr
}

export interface LangkahMerge {
  jenis: JenisMerge;
  i: number;
  j: number;
  susunan_sesudah: number[];
  baris_kode: number[];
  penjelasan: string;
  merge?: InfoMerge; // tidak ada pada langkah "mulai"
}

/** Mengembalikan langkah sebagai LangkahMerge bila bentuknya memang langkah merge baru, selain itu null. */
export function ambilLangkahMerge(l: LangkahSimulasi | null): LangkahMerge | null {
  if (!l) return null;
  const x = l as unknown as Partial<LangkahMerge>;
  return typeof x.jenis === "string" ? (x as LangkahMerge) : null;
}
