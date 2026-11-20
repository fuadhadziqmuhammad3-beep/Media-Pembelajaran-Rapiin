import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";
import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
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
  const akhir = total > 0 && posisi === total;
  const n = susunan.length;
  const u = n <= 5 ? 52 : n <= 7 ? 44 : n <= 9 ? 38 : 30;
  const dibanding = (i: number) => !!aktif && !gabung && !akhir && (i === aktif.i || i === aktif.j);

  return (
    <div className="pemutar kodec">
      <div className="anim" style={{ "--u": `${u}px` } as CSSProperties}>
        <div className="label-j">
          {susunan.map((_, i) => (
            <span key={i}>{aktif && !gabung && !akhir ? (i === aktif.i ? "j" : i === aktif.j ? "j+1" : "") : ""}</span>
          ))}
        </div>
        <div className="kotak-baris">
          {susunan.map((v, i) => (
            <b key={`${posisi}-${i}`} className={`kt statis ${akhir ? "akhir" : dibanding(i) ? "banding" : ""}`}>{v}</b>
          ))}
        </div>
        <div className="indeks">{susunan.map((_, i) => <span key={i}>{i}</span>)}</div>

        {gabung && (
          <div className="gabung">
            <small>Kiri</small><div className="tiles kecil">{aktif.kiri?.map((v, i) => <b key={i} className="kt statis">{v}</b>)}</div>
            <small>Kanan</small><div className="tiles kecil">{aktif.kanan?.map((v, i) => <b key={i} className="kt statis">{v}</b>)}</div>
            <small>Hasil gabungan</small><div className="tiles kecil">{aktif.hasil?.map((v, i) => <b key={i} className="kt statis akhir">{v}</b>)}</div>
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
        <div className="legenda">
          <span><i className="banding" />dibandingkan</span>
          <span><i className="akhir" />posisi akhir</span>
        </div>
      </div>
      <div>
        <h2>Kode C</h2>
        <pre className="blok-kode">
          {kodeC.map((baris, i) => (
            <div key={i} className={sorot.includes(i + 1) ? "baris sorot" : "baris"}><span className="no">{i + 1}</span>{baris}</div>
          ))}
        </pre>
      </div>
    </div>
  );
}