import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { daftarFormMateri, daftarMateriAdmin, detailForm, formEvaluasi, pesanGalat } from "../../services/api";
import type { FormDetail, FormEvaluasiResp, Materi } from "../../types/api";
import BagianForm from "./BagianForm";
import "./Admin.css";

interface Isi {
  kuis: FormDetail | null;
  spesial: FormDetail | null;
  evaluasi: FormEvaluasiResp | null;
}

export default function AdminBankSoal() {
  const [params, setParams] = useSearchParams();
  const [materi, setMateri] = useState<Materi[] | null>(null);
  const [isi, setIsi] = useState<Isi | null>(null);
  const [galat, setGalat] = useState("");

  const evaluasi = params.get("tab") === "evaluasi";
  const idDipilih = Number(params.get("materi")) || materi?.[0]?.id_materi;

  useEffect(() => {
    daftarMateriAdmin().then((r) => setMateri(r.data)).catch((e: unknown) => setGalat(pesanGalat(e)));
  }, []);

  const muat = useCallback(async () => {
    if (!evaluasi && idDipilih === undefined) return;
    try {
      if (evaluasi) {
        setIsi({ kuis: null, spesial: null, evaluasi: await formEvaluasi() });
      } else {
        const { data } = await daftarFormMateri(idDipilih!);
        const fKuis = data.find((f) => f.tahap === "kuis");
        const fSpesial = data.find((f) => f.tahap === "spesial");
        const [kuis, spesial] = await Promise.all([
          fKuis ? detailForm(fKuis.id_form).then((r) => r.form) : Promise.resolve(null),
          fSpesial ? detailForm(fSpesial.id_form).then((r) => r.form) : Promise.resolve(null),
        ]);
        setIsi({ kuis, spesial, evaluasi: null });
      }
      setGalat("");
    } catch (e) {
      setGalat(pesanGalat(e));
      setIsi(null);
    }
  }, [evaluasi, idDipilih]);

  useEffect(() => {
    setIsi(null);
    void muat();
  }, [muat]);

  const judul = materi?.find((m) => m.id_materi === idDipilih)?.judul ?? "";

  return (
    <div className="adm-hal">
      <h1>Bank Soal</h1>
      <p className="sub" style={{ marginTop: -10 }}>Kelola soal kuis, Soal Spesial, dan Evaluasi Akhir.</p>

      <div className="tabs">
        {(materi ?? []).map((m) => (
          <button key={m.id_materi} type="button" className={!evaluasi && m.id_materi === idDipilih ? "on" : ""}
            onClick={() => setParams({ materi: String(m.id_materi) })}>{m.judul}</button>
        ))}
        <button type="button" className={evaluasi ? "on" : ""} onClick={() => setParams({ tab: "evaluasi" })}>Evaluasi Akhir</button>
      </div>

      {galat && <p className="galat" role="alert">{galat}</p>}
      {!isi && !galat && <p className="sub">Memuat...</p>}

      {isi && !evaluasi && idDipilih !== undefined && (
        <>
          <BagianForm judul={`Kuis ${judul}`} tipe="fill_blank" form={isi.kuis} idMateri={idDipilih} muatUlang={muat} />
          <BagianForm judul={`Soal Spesial ${judul}`} tipe="drag_drop" form={isi.spesial} idMateri={idDipilih} muatUlang={muat} />
        </>
      )}
      {isi?.evaluasi && (
        <BagianForm judul="Evaluasi Akhir" tipe={isi.evaluasi.form.tipe_soal} form={isi.evaluasi.form}
          evaluasi={isi.evaluasi.ringkasan_materi} muatUlang={muat} />
      )}
    </div>
  );
}
