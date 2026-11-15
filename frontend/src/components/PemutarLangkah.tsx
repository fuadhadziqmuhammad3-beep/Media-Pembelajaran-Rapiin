import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";
import { useEffect, useState } from "react";
import type { LangkahSimulasi } from "../types/api";
import "./PemutarLangkah.css";

interface Props {
  dataAwal: number[];
  kodeC: string[];
  langkah: LangkahSimulasi[];
}

/** Memutar ulang langkah yang benar (dipakai di Pembahasan Soal Spesial). */
export default function PemutarLangkah({ dataAwal, kodeC, langkah }: Props) {
  const [posisi, setPosisi] = useState(0);
  const [main, setMain] = useState(false);
  const total = langkah.length;

  useEffect(() => {
    if (!main) return;
    const t = setInterval(() => setPosisi((p) => Math.min(p + 1, total)), 1100);
    return () => clearInterval(t);
  }, [main, total]);
  useEffect(() => {
    if (main && posisi >= total) setMain(false);
  }, [main, posisi, total]);

  const aktif = posisi > 0 ? langkah[posisi - 1] : null;
  const susunan = aktif ? aktif.susunan_sesudah : dataAwal;
  const sorot = aktif?.baris_kode ?? [];
  const gabung = aktif && aktif.kiri && aktif.kiri.length > 0;

  return (
    <div className="pemutar kodec">
      <div className="anim">
        <div className="boxes">
          {susunan.map((n, i) => (
            <b key={i} className={aktif && !gabung && (i === aktif.i || i === aktif.j) ? "red" : "mint"}>{n}</b>
          ))}
        </div>
        {gabung && (
          <div className="gabung">
            <small>Kiri</small><div className="tiles kecil">{aktif.kiri?.map((n, i) => <b key={i}>{n}</b>)}</div>
            <small>Kanan</small><div className="tiles kecil">{aktif.kanan?.map((n, i) => <b key={i}>{n}</b>)}</div>
            <small>Hasil gabungan</small><div className="tiles kecil">{aktif.hasil?.map((n, i) => <b key={i}>{n}</b>)}</div>
          </div>
        )}
        <div className="expl">{aktif ? aktif.penjelasan : "Tekan putar atau langkah berikutnya untuk melihat urutan yang benar."}</div>
        <div className="ctl">
          <button type="button" aria-label="Ulang dari awal" onClick={() => { setMain(false); setPosisi(0); }}><RotateCcw size={16} /></button>
          <button type="button" aria-label="Langkah sebelumnya" disabled={posisi === 0} onClick={() => { setMain(false); setPosisi((p) => Math.max(0, p - 1)); }}><SkipBack size={16} /></button>
          <button type="button" className="go" aria-label={main ? "Jeda" : "Putar"} onClick={() => { if (posisi >= total) setPosisi(0); setMain((v) => !v); }}>{main ? <Pause size={16} /> : <Play size={16} />}</button>
          <button type="button" aria-label="Langkah berikutnya" disabled={posisi >= total} onClick={() => { setMain(false); setPosisi((p) => Math.min(total, p + 1)); }}><SkipForward size={16} /></button>
          <input type="range" min={0} max={total} value={posisi} aria-label="Posisi langkah" onChange={(e) => { setMain(false); setPosisi(Number(e.target.value)); }} />
          <small>{posisi} / {total}</small>
        </div>
      </div>
      <div>
        <h2>Kode C</h2>
        <pre className="grey kode">
          {kodeC.map((baris, i) => (
            <div key={i} className={sorot.includes(i + 1) ? "baris sorot" : "baris"}><span className="no">{i + 1}</span>{baris}</div>
          ))}
        </pre>
      </div>
    </div>
  );
}
