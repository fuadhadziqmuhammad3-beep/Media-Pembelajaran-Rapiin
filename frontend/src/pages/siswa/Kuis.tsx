import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useDataSiswa } from "../../components/dataSiswa";
import KerangkaMateri from "../../components/KerangkaMateri";
import KodeIsian from "../../components/KodeIsian";
import { useMateriIni } from "../../components/useMateriIni";
import MaskotKuis from "../../components/MaskotKuis";
import { useMaskotKuis } from "../../components/useMaskotKuis";
import { detailSesi, jawabKuis, kuisTerakhir, mulaiKuis, pesanGalat } from "../../services/api";
import type { Sesi, SoalUser } from "../../types/api";
import "./Kuis.css";

/** Nilai awal kolom isian dari jawaban terakhir yang tersimpan di server. */
function jawabanAwal(sesi: Sesi): Record<number, string[]> {
  const hasil: Record<number, string[]> = {};
  for (const q of sesi.soal) {
    hasil[q.id_soal] = Array.from({ length: q.jumlah_kosong }, (_, i) => q.jawaban_terakhir[i] ?? "");
  }
  return hasil;
}

export default function Kuis() {
  const materi = useMateriIni();
  const { muatUlang } = useDataSiswa();
  const navigate = useNavigate();
  const [sesi, setSesi] = useState<Sesi | null>(null);
  const [jawaban, setJawaban] = useState<Record<number, string[]>>({});
  const [pesan, setPesan] = useState<Record<number, string>>({});
  const [kirim, setKirim] = useState<number | null>(null);
  const [galat, setGalat] = useState("");
  const maskot = useMaskotKuis();

  const id = materi?.id_materi;
  const terbuka = materi?.progres.terbuka.kuis ?? false;

  // Lanjutkan sesi yang berjalan; kalau belum pernah, mulai baru; kalau sudah selesai, tampilkan hasilnya.
  useEffect(() => {
    if (id === undefined || !terbuka) return;
    let batal = false;
    (async () => {
      try {
        const t = await kuisTerakhir(id);
        let s: Sesi;
        if (t.berlangsung) {
          s = (await detailSesi(t.berlangsung.id_sesi_kuis)).sesi;
        } else if (t.terakhir_selesai) {
          navigate(`/materi/${id}/kuis/hasil`, { replace: true });
          return;
        } else {
          s = (await mulaiKuis(id)).sesi;
        }
        if (!batal) {
          setSesi(s);
          setJawaban(jawabanAwal(s));
        }
      } catch (e) {
        if (!batal) setGalat(pesanGalat(e));
      }
    })();
    return () => { batal = true; };
  }, [id, terbuka, navigate]);

  if (!materi) return <Navigate to="/" replace />;
  if (!terbuka) return <Navigate to={`/materi/${materi.id_materi}`} replace />;

  const dasar = `/materi/${materi.id_materi}`;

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
        await new Promise((r) => setTimeout(r, 1800));
        await muatUlang();
        navigate(`${dasar}/kuis/hasil`);
      }
    } catch (e) {
      setGalat(pesanGalat(e));
    } finally {
      setKirim(null);
    }
  }

  return (
    <KerangkaMateri
      materi={materi}
      sekarang="kuis"
      kembali={`${dasar}/animasi`}
      lanjut={materi.progres.kuis_selesai
        ? <Link className="btn pink" to={`${dasar}/spesial`}>Lanjut</Link>
        : <button type="button" className="btn pink" disabled title="Selesaikan semua soal kuis dulu">Lanjut</button>}
    >
      {galat && <p className="galat" role="alert">{galat}</p>}
      {!sesi && !galat && <p className="sub">Memuat soal...</p>}
      {sesi?.soal.map((q) => {
        const selesai = q.status !== "belum";
        return (
          <div key={q.id_soal} className="card kuis-soal">
            <h2>Soal {q.nomor} dari {sesi.jumlah_soal}</h2>
            <p>{q.pertanyaan}</p>
            {q.kode_soal && (
              <KodeIsian kode={q.kode_soal} nilai={jawaban[q.id_soal] ?? []} terkunci={selesai}
                onUbah={(i, v) => ubah(q.id_soal, i, v)} />
            )}
            <div className="kuis-aksi">
              {!selesai && (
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
    </KerangkaMateri>
  );
}
