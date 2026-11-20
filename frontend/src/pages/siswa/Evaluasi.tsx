import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDataSiswa } from "../../components/dataSiswa";
import KodeIsian from "../../components/KodeIsian";
import MaskotKuis from "../../components/MaskotKuis";
import { useMaskotKuis } from "../../components/useMaskotKuis";
import { jawabKuis, mulaiEvaluasi, pesanGalat, statusEvaluasi } from "../../services/api";
import type { Sesi, SoalUser, StatusEvaluasi } from "../../types/api";
import "./Kuis.css";
import "./Evaluasi.css";

function jawabanAwal(sesi: Sesi): Record<number, string[]> {
  const hasil: Record<number, string[]> = {};
  for (const q of sesi.soal) {
    hasil[q.id_soal] = Array.from({ length: q.jumlah_kosong }, (_, i) => q.jawaban_terakhir[i] ?? "");
  }
  return hasil;
}

export default function Evaluasi() {
  const { muatUlang } = useDataSiswa();
  const [status, setStatus] = useState<StatusEvaluasi | null>(null);
  const [sesi, setSesi] = useState<Sesi | null>(null);
  const [jawaban, setJawaban] = useState<Record<number, string[]>>({});
  const [pesan, setPesan] = useState<Record<number, string>>({});
  const [kirim, setKirim] = useState<number | null>(null);
  const [memulai, setMemulai] = useState(false);
  const [galat, setGalat] = useState("");
  const maskot = useMaskotKuis();

  const muatStatus = useCallback(async () => {
    setStatus(await statusEvaluasi());
  }, []);

  useEffect(() => {
    muatStatus().catch((e: unknown) => setGalat(pesanGalat(e)));
  }, [muatStatus]);

  async function mulai() {
    setMemulai(true);
    setGalat("");
    try {
      const { sesi: s } = await mulaiEvaluasi();
      setSesi(s);
      setJawaban(jawabanAwal(s));
      setPesan({});
    } catch (e) {
      setGalat(pesanGalat(e));
    } finally {
      setMemulai(false);
    }
  }

  function ubah(idSoal: number, indeks: number, nilai: string) {
    setJawaban((j) => {
      const baru = [...(j[idSoal] ?? [])];
      baru[indeks] = nilai;
      return { ...j, [idSoal]: baru };
    });
  }

  async function cek(q: SoalUser) {
    if (!sesi) return;
    const isi = jawaban[q.id_soal] ?? [];
    if (isi.length < q.jumlah_kosong || isi.some((x) => x.trim() === "")) {
      setPesan((p) => ({ ...p, [q.id_soal]: "Isi semua kotak kosong dulu." }));
      return;
    }
    setKirim(q.id_soal);
    setGalat("");
    setPesan((p) => ({ ...p, [q.id_soal]: "" }));
    try {
      const { hasil } = await jawabKuis(sesi.id_sesi_kuis, q.id_soal, { jawaban: isi });
      setSesi((s) => s && {
        ...s,
        soal: s.soal.map((x) => x.id_soal === q.id_soal
          ? { ...x, status: hasil.status, jumlah_salah: hasil.jumlah_salah, sisa_kesempatan: hasil.sisa_kesempatan, jawaban_terakhir: isi }
          : x),
      });
        maskot.tampilkan(hasil.status === "benar" ? "benar" : hasil.status === "gagal" ? "gagal" : "salah");
      if (hasil.sesi_selesai) {
        setSesi(null);
        await muatUlang();
        await muatStatus();
      }
    } catch (e) {
      setGalat(pesanGalat(e));
    } finally {
      setKirim(null);
    }
  }

  return (
    <div className="eval-hal">
      <small className="crumb"><Link to="/">Beranda</Link> / Evaluasi Akhir</small>
      <h1>Evaluasi Akhir</h1>
      {galat && <p className="galat" role="alert">{galat}</p>}
      {!status && !galat && <p className="sub">Memuat...</p>}

      {status && !sesi && (
        <div className="card ringkas">
          <h2>{status.terakhir_selesai ? "Evaluasi terakhirmu" : "Siap mengerjakan evaluasi?"}</h2>
          {status.terakhir_selesai && (
            <div className="skor"><b>{status.terakhir_selesai.jumlah_benar}</b><span>/ {status.terakhir_selesai.jumlah_soal} soal benar</span></div>
          )}
          <p>Soal diambil acak dari materi yang sudah kamu selesaikan sampai Soal Spesial. Setiap soal punya batas kesempatan salah.</p>
          <div className="angka">
            <span><b>{status.materi_selesai}</b>materi selesai</span>
            <span><b>{status.soal_tersedia}</b>soal tersedia</span>
            <span><b>{status.jumlah_tampil}</b>soal per evaluasi</span>
          </div>
          {!status.terbuka && <p className="galat">{status.alasan.charAt(0).toUpperCase() + status.alasan.slice(1)}.</p>}
          <div className="aksi">
            {status.terbuka && (
              <button type="button" className="btn red" disabled={memulai} onClick={() => void mulai()}>
                {memulai ? "Memuat..." : status.berlangsung ? "Lanjutkan evaluasi" : status.terakhir_selesai ? "Kerjakan lagi" : "Mulai evaluasi"}
              </button>
            )}
            {status.terakhir_selesai && <Link className="btn" to="/pembahasan?tab=evaluasi">Lihat pembahasan</Link>}
            <Link className="btn ghost" to="/">Ke Beranda</Link>
          </div>
        </div>
      )}

      {sesi?.soal.map((q) => {
        const selesai = q.status !== "belum";
        return (
          <div key={q.id_soal} className="card kuis-soal">
            <h2>Soal {q.nomor} dari {sesi.jumlah_soal}</h2>
            <p>{q.pertanyaan}</p>
            {q.kode_soal ? (
              <KodeIsian kode={q.kode_soal} nilai={jawaban[q.id_soal] ?? []} terkunci={selesai}
                onUbah={(i, v) => ubah(q.id_soal, i, v)} />
            ) : (
              <p className="galat">Jenis soal ini belum didukung di Evaluasi Akhir.</p>
            )}
            <div className="kuis-aksi">
              {!selesai && q.kode_soal && (
                <button type="button" className="btn red" disabled={kirim === q.id_soal} onClick={() => void cek(q)}>
                  {kirim === q.id_soal ? "Memeriksa..." : "Cek Jawaban"}
                </button>
              )}
              {q.status === "benar" && <span className="kuis-status benar">Benar!</span>}
              {q.status === "gagal" && <span className="kuis-status salah">Kesempatan habis. Lihat jawabannya di Pembahasan.</span>}
              {q.status === "belum" && q.jumlah_salah > 0 && (
                <span className="kuis-status salah">Belum tepat. Sisa kesempatan: {q.sisa_kesempatan}.</span>
              )}
              {pesan[q.id_soal] && <span className="kuis-status salah">{pesan[q.id_soal]}</span>}
            </div>
          </div>
        );
      })}
      <MaskotKuis status={maskot.status} pemicu={maskot.pemicu} />
    </div>
  );
}
