import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import KerangkaMateri from "../../components/KerangkaMateri";
import { useMateriIni } from "../../components/useMateriIni";
import { kuisTerakhir, mulaiKuis, pesanGalat } from "../../services/api";
import type { SesiRingkas } from "../../types/api";
import "./KuisHasil.css";

function komentar(benar: number, total: number): string {
  if (total > 0 && benar === total) return "Sempurna! Semua soal terjawab benar.";
  if (total > 0 && benar / total >= 0.6) return "Bagus! Sebagian besar soal sudah benar. Cek pembahasan untuk yang belum.";
  return "Belum maksimal. Baca pembahasan lalu coba ulangi kuisnya.";
}

export default function KuisHasil() {
  const materi = useMateriIni();
  const navigate = useNavigate();
  const [hasil, setHasil] = useState<SesiRingkas | null | undefined>(undefined); // undefined = memuat
  const [galat, setGalat] = useState("");
  const [memproses, setMemproses] = useState(false);
  const id = materi?.id_materi;

  useEffect(() => {
    if (id === undefined) return;
    let batal = false;
    kuisTerakhir(id)
      .then((t) => { if (!batal) setHasil(t.terakhir_selesai); })
      .catch((e: unknown) => { if (!batal) { setGalat(pesanGalat(e)); setHasil(null); } });
    return () => { batal = true; };
  }, [id]);

  if (!materi) return <Navigate to="/" replace />;
  const dasar = `/materi/${materi.id_materi}`;

  async function ulangi() {
    setMemproses(true);
    setGalat("");
    try {
      await mulaiKuis(materi!.id_materi);
      navigate(`${dasar}/kuis`);
    } catch (e) {
      setGalat(pesanGalat(e));
    } finally {
      setMemproses(false);
    }
  }

  return (
    <KerangkaMateri
      materi={materi}
      sekarang="kuis"
      kembali={`${dasar}/kuis`}
      lanjut={materi.progres.terbuka.spesial
        ? <Link className="btn pink" to={`${dasar}/spesial`}>Lanjut</Link>
        : <button type="button" className="btn pink" disabled>Lanjut</button>}
    >
      {galat && <p className="galat" role="alert">{galat}</p>}
      {hasil === undefined && !galat && <p className="sub">Memuat hasil...</p>}
      {hasil === null && !galat && (
        <div className="card"><p>Belum ada kuis yang selesai.</p><Link className="btn" style={{ marginTop: 12 }} to={`${dasar}/kuis`}>Mulai kuis</Link></div>
      )}
      {hasil && (
        <div className="card hasil-kuis">
          <h2>Kuis Selesai</h2>
          <div className="skor"><b>{hasil.jumlah_benar}</b><span>/ {hasil.jumlah_soal}</span></div>
          <p>{komentar(hasil.jumlah_benar, hasil.jumlah_soal)}</p>
          <div className="bar">
            {Array.from({ length: hasil.jumlah_soal }, (_, k) => <s key={k} className={k < hasil.jumlah_benar ? "sel" : ""} />)}
          </div>
          <div className="aksi">
            {materi.progres.terbuka.spesial && <Link className="btn red" to={`${dasar}/spesial`}>Lanjut Soal Spesial</Link>}
            <Link className="btn" to={`/pembahasan?materi=${materi.id_materi}`}>Lihat pembahasan</Link>
            <button type="button" className="btn ghost" style={{ border: "1px solid var(--pink)" }} disabled={memproses} onClick={() => void ulangi()}>
              {memproses ? "Memproses..." : "Ulangi kuis"}
            </button>
          </div>
        </div>
      )}
    </KerangkaMateri>
  );
}
