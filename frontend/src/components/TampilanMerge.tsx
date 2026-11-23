import type { LangkahMerge, StatusKotak } from "../types/animasiMerge";
import "./TampilanMerge.css";

interface Props {
  susunan: number[];
  langkah: LangkahMerge | null; // null = sebelum langkah pertama
  nomor: number; // nomor langkah, supaya animasi "ditulis" berulang tiap langkah
}

const JENIS_ADA_SALINAN = ["gabung_mulai", "bandingkan", "tulis", "salin_sisa"];
const JENIS_ADA_K = ["bandingkan", "tulis", "salin_sisa"];

function BarisSalinan({ nama, nilai, terpakai }: { nama: string; nilai: number[]; terpakai: number }) {
  return (
    <div className="am-sal">
      <span className="am-nama">{nama}</span>
      <div className="am-isi">
        {nilai.map((v, i) => (
          <b key={i} className={`am-kecil ${i < terpakai ? "pakai" : i === terpakai ? "depan" : ""}`}>{v}</b>
        ))}
      </div>
    </div>
  );
}

/** Kotak array, penanda k, indeks, dan salinan L/R untuk animasi merge sort. */
export default function TampilanMerge({ susunan, langkah, nomor }: Props) {
  const info = langkah?.merge;
  const status: StatusKotak[] = susunan.map((_, i) => info?.status[i] ?? "aktif");
  const tampilK = !!langkah && !!info && JENIS_ADA_K.includes(langkah.jenis) && info.k >= 0;
  const tampilSalinan = !!langkah && !!info && JENIS_ADA_SALINAN.includes(langkah.jenis);

  return (
    <>
      <div className="am-baris am-label">
        {susunan.map((_, i) => <span key={i}>{tampilK && info?.k === i ? "k" : ""}</span>)}
      </div>
      <div className="am-baris">
        {susunan.map((v, i) => (
          <b key={`${nomor}-${i}`} className={`am-kotak ${status[i]}`}>{v}</b>
        ))}
      </div>
      <div className="am-baris am-indeks">
        {susunan.map((_, i) => <span key={i}>{i}</span>)}
      </div>
      {tampilSalinan && info && (
        <div className="am-salinan">
          <BarisSalinan nama="L" nilai={info.L} terpakai={info.pi} />
          <BarisSalinan nama="R" nilai={info.R} terpakai={info.pj} />
        </div>
      )}
    </>
  );
}
