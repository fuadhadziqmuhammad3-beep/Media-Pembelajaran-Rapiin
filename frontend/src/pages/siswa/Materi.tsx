import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDataSiswa } from "../../components/dataSiswa";
import IsiMarkdown from "../../components/IsiMarkdown";
import KerangkaMateri from "../../components/KerangkaMateri";
import Pemantik from "../../components/Pemantik";
import { useMateriIni } from "../../components/useMateriIni";
import { detailMateri, pesanGalat, tandaiTahap, urlBackend } from "../../services/api";
import type { MateriBerProgres } from "../../types/api";
import "./Materi.css";

export default function Materi() {
  const materi = useMateriIni();
  const { muatUlang } = useDataSiswa();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<MateriBerProgres | null>(null);
  const [galat, setGalat] = useState("");
  const [memproses, setMemproses] = useState(false);
  const id = materi?.id_materi;

  useEffect(() => {
    if (id === undefined) return;
    let batal = false;
    detailMateri(id)
      .then((r) => { if (!batal) setDetail(r.materi); })
      .catch((e: unknown) => { if (!batal) setGalat(pesanGalat(e)); });
    return () => { batal = true; };
  }, [id]);

  if (!materi) {
    return (
      <div className="card">
        <p>Materi tidak ditemukan.</p>
        <Link className="btn" style={{ marginTop: 12 }} to="/">Kembali ke Beranda</Link>
      </div>
    );
  }

  const isi = detail && detail.id_materi === materi.id_materi ? detail : null;

  /** Tandai materi sudah dibaca (sekali), lalu buka tahap Animasi. */
  async function lanjut() {
    if (!materi) return;
    setMemproses(true);
    setGalat("");
    try {
      if (!materi.progres.materi_dibaca) {
        await tandaiTahap(materi.id_materi, "materi");
        await muatUlang();
      }
      navigate(`/materi/${materi.id_materi}/animasi`);
    } catch (e) {
      setGalat(pesanGalat(e));
    } finally {
      setMemproses(false);
    }
  }

  return (
    <KerangkaMateri
      materi={materi}
      sekarang="materi"
      kembali="/"
      lanjut={<button type="button" className="btn pink" disabled={memproses || !isi} onClick={() => void lanjut()}>
        {memproses ? "Memproses..." : "Lanjut"}
      </button>}
    >
      <Pemantik pertanyaan={materi.pertanyaan_pemantik} petunjuk={materi.petunjuk_pemantik} />
      <div className="card isi-materi">
        {isi ? (
          <>
            <IsiMarkdown teks={isi.isi_materi ?? ""} />
            {isi.gambar.length > 0 && (
              <div className="gambar">
                {[...isi.gambar].sort((a, b) => a.urutan - b.urutan).map((g) => (
                  <img key={g.id_gambar} src={urlBackend(g.url)} alt={`Gambar ${materi.judul}`} />
                ))}
              </div>
            )}
          </>
        ) : galat ? null : <p>Memuat isi materi...</p>}
      </div>
      {galat && <p className="galat" role="alert">{galat}</p>}
    </KerangkaMateri>
  );
}
