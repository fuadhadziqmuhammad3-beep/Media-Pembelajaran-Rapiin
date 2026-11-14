import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { MateriBerProgres } from "../types/api";
import "./KerangkaMateri.css";

export type TahapAktif = "materi" | "animasi" | "kuis" | "spesial";

interface Props {
  materi: MateriBerProgres;
  sekarang: TahapAktif;
  /** Tujuan tombol Kembali. */
  kembali: string;
  /** Tombol Lanjut (Link atau button), disiapkan oleh halaman. */
  lanjut: ReactNode;
  children: ReactNode;
}

/** Kerangka satu materi: judul, empat tahap berurutan (terkunci sesuai progres), isi, dan tombol bawah. */
export default function KerangkaMateri({ materi, sekarang, kembali, lanjut, children }: Props) {
  const p = materi.progres;
  const dasar = `/materi/${materi.id_materi}`;
  const tahap = [
    { k: "materi" as const, nama: "Materi", path: dasar, selesai: p.materi_dibaca, terbuka: p.terbuka.materi },
    { k: "animasi" as const, nama: "Animasi", path: `${dasar}/animasi`, selesai: p.animasi_dibuka, terbuka: p.terbuka.animasi },
    { k: "kuis" as const, nama: "Kuis", path: `${dasar}/kuis`, selesai: p.kuis_selesai, terbuka: p.terbuka.kuis },
    { k: "spesial" as const, nama: "Soal Spesial", path: `${dasar}/spesial`, selesai: p.spesial_selesai, terbuka: p.terbuka.spesial },
  ];

  return (
    <div className="pelajaran">
      <small className="crumb"><Link to="/">Beranda</Link> / {materi.judul}</small>
      <h1>{materi.judul}</h1>
      <div className="steps">
        {tahap.map((t, i) => {
          const isi = <><b className={t.selesai ? "" : "belum"}>{t.selesai ? "✓" : i + 1}</b>{t.nama}</>;
          const kelas = t.k === sekarang ? "on" : "";
          return t.terbuka
            ? <Link key={t.k} to={t.path} className={kelas}>{isi}</Link>
            : <a key={t.k} className="kunci" aria-disabled="true" title="Selesaikan tahap sebelumnya dulu">{isi}</a>;
        })}
      </div>
      {children}
      <div className="foot">
        <Link className="btn ghost" to={kembali}>Kembali</Link>
        {lanjut}
      </div>
    </div>
  );
}
