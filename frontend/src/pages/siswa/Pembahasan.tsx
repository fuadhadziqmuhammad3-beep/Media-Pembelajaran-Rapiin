import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useDataSiswa } from "../../components/dataSiswa";
import PemutarLangkah from "../../components/PemutarLangkah";
import { evaluasiTerakhir, GalatApi, kuisTerakhir, pembahasanSesi, pesanGalat, spesialTerakhir, urlBackend } from "../../services/api";
import type { PembahasanResp, PembahasanSoal, SesiTerakhirResp } from "../../types/api";
import "./Pembahasan.css";

interface Data { kuis: PembahasanResp | null; spesial: PembahasanResp | null }

const LABEL_STATUS = { benar: "Benar", gagal: "Salah", belum: "Belum dijawab" } as const;

/** Mengisi kotak {{n}} dengan jawaban kunci pertama. */
function isiKunci(soal: PembahasanSoal): string {
  const kode = soal.kode_soal ?? "";
  return kode.replace(/\{\{(\d+)\}\}/g, (_, n: string) => {
    const k = soal.kunci.find((x) => x.nomor_kosong === Number(n));
    return k && k.jawaban.length > 0 ? k.jawaban[0] : "?";
  });
}

async function muatPembahasan(t: SesiTerakhirResp): Promise<PembahasanResp | null> {
  return t.terakhir_selesai ? pembahasanSesi(t.terakhir_selesai.id_sesi_kuis) : null;
}

function KartuSoal({ soal }: { soal: PembahasanSoal }) {
  return (
    <div className="card soal-bahas">
      <div>
        <span className="no">Soal {soal.nomor}</span>
        <span className={`status ${soal.status}`}>{LABEL_STATUS[soal.status]}</span>
        {soal.judul_materi && <span className="materi-label">{soal.judul_materi}</span>}
      </div>
      <p>{soal.pertanyaan}</p>
      {soal.gambar && <img className="gambar" src={urlBackend(soal.gambar)} alt="" />}

      {soal.tipe_soal === "fill_blank" && soal.kode_soal && (
        <>
          <pre className="kode-kunci blok-kode">{isiKunci(soal)}</pre>
          {soal.jawaban_user.length > 0 && (
            <div className="jawabanmu">Jawabanmu terakhir: <b>{soal.jawaban_user.join(" · ")}</b></div>
          )}
        </>
      )}

      {soal.tipe_soal === "drag_drop" && soal.spesial && (
        <>
          <div className="jawabanmu">
            Langkah benar kamu: <b>{soal.spesial.langkah_diterima} / {soal.spesial.langkah_benar.length}</b> · Petunjuk dipakai: <b>{soal.spesial.jumlah_petunjuk}</b> · Poin: <b>{soal.spesial.point_didapat}</b>
          </div>
          <PemutarLangkah dataAwal={soal.spesial.data_awal} kodeC={soal.spesial.kode_c} langkah={soal.spesial.langkah_benar} />
        </>
      )}

      {soal.pembahasan && <div className="bahas">{soal.pembahasan}</div>}
    </div>
  );
}

function Bagian({ judul, data, kosong }: { judul: string; data: PembahasanResp | null; kosong: string }) {
  return (
    <>
      <h2 className="bagian">{judul}</h2>
      {!data && <div className="card"><p>{kosong}</p></div>}
      {data?.pembahasan.map((s) => <KartuSoal key={s.id_soal} soal={s} />)}
    </>
  );
}

export default function Pembahasan() {
  const { materi } = useDataSiswa();
  const [params, setParams] = useSearchParams();
  const evaluasi = params.get("tab") === "evaluasi";
  const idDipilih = Number(params.get("materi")) || materi[0]?.id_materi;
  const [data, setData] = useState<Data | undefined>(undefined);
  const [galat, setGalat] = useState("");

  useEffect(() => {
    if (!evaluasi && idDipilih === undefined) return;
    let batal = false;
    setData(undefined);
    setGalat("");
    (async () => {
      try {
        let d: Data;
        if (evaluasi) {
          try {
            d = { kuis: null, spesial: await evaluasiTerakhir() };
          } catch (e) {
            if (e instanceof GalatApi && e.status === 404) d = { kuis: null, spesial: null }; // belum ada evaluasi selesai
            else throw e;
          }
        } else {
          const [tk, ts] = await Promise.all([kuisTerakhir(idDipilih!), spesialTerakhir(idDipilih!)]);
          const [kuis, spesial] = await Promise.all([muatPembahasan(tk), muatPembahasan(ts)]);
          d = { kuis, spesial };
        }
        if (!batal) setData(d);
      } catch (e) {
        if (!batal) { setGalat(pesanGalat(e)); setData({ kuis: null, spesial: null }); }
      }
    })();
    return () => { batal = true; };
  }, [evaluasi, idDipilih]);

  const judulMateri = materi.find((m) => m.id_materi === idDipilih)?.judul ?? "";

  return (
    <div className="bahas-hal">
      <small className="crumb"><Link to="/">Beranda</Link> / Pembahasan</small>
      <h1>Pembahasan</h1>
      <div className="tabs">
        {materi.map((m) => (
          <button key={m.id_materi} type="button" className={!evaluasi && m.id_materi === idDipilih ? "on" : ""}
            onClick={() => setParams({ materi: String(m.id_materi) })}>{m.judul}</button>
        ))}
        <button type="button" className={evaluasi ? "on" : ""} onClick={() => setParams({ tab: "evaluasi" })}>Evaluasi Akhir</button>
      </div>

      {galat && <p className="galat" role="alert">{galat}</p>}
      {data === undefined && !galat && <p className="sub">Memuat pembahasan...</p>}

      {data && !evaluasi && (
        <>
          <Bagian judul={`Kuis ${judulMateri}`} data={data.kuis} kosong="Belum ada kuis yang selesai. Selesaikan kuis untuk membuka pembahasannya." />
          <Bagian judul={`Soal Spesial ${judulMateri}`} data={data.spesial} kosong="Belum ada Soal Spesial yang selesai." />
        </>
      )}
      {data && evaluasi && (
        <Bagian judul="Evaluasi Akhir" data={data.spesial} kosong="Belum ada Evaluasi Akhir yang selesai." />
      )}

      <div className="foot"><Link className="btn ghost" to="/">Kembali ke Beranda</Link></div>
    </div>
  );
}
