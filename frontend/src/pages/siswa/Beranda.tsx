import { useState } from "react";
import { Search } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useDataSiswa } from "../../components/dataSiswa";
import type { Progres } from "../../types/api";
import AxolotlAnim from "../../components/AxolotlAnim";
import AnimasiSortingMini from "../../components/AnimasiSortingMini";
import MaskotProgres from "../../components/MaskotProgres";
import "./Beranda.css";

const FILTER = ["Semua", "Berjalan", "Selesai"] as const;
type Filter = (typeof FILTER)[number];

/** Empat tahap berurutan: materi → animasi → kuis → soal spesial. */
const tahap = (p: Progres) => [p.materi_dibaca, p.animasi_dibuka, p.kuis_selesai, p.spesial_selesai];

export default function Beranda() {
  const { sesi } = useAuth();
  const { materi, ringkasan } = useDataSiswa();
  const [filter, setFilter] = useState<Filter>("Semua");
  const [cari, setCari] = useState("");

  const kata = cari.trim().toLowerCase();
  const tampil = materi.filter(
    (m) => (filter === "Semua" || m.progres.status === filter.toLowerCase()) && m.judul.toLowerCase().includes(kata),
  );

  return (
    <div className="beranda">
      <h1>Selamat datang, {sesi?.akun.nama}</h1>
      <p className="sub" style={{ marginTop: -14 }}>Mari mempelajari algoritma pengurutan data secara interaktif.</p>

      <div className="hero">
        <div className="card progres-card">
          <MaskotProgres persen={ringkasan.persen} ukuran={130} />
          <div className="progres-isi">
            <small className="sub">Progres Belajar</small>
            <div className="besar">{ringkasan.persen}%</div>
            <span className="chip">{ringkasan.tahap_selesai} dari {ringkasan.tahap_total} tahap selesai</span>
            <Link className="sub lihat" to="/pembahasan">Lihat pembahasan →</Link>
          </div>
        </div>
        <div className="card anim-card">
        <div className="anim-row">
          <AxolotlAnim size={100} />
            <AnimasiSortingMini />
        </div>
      </div>
      </div>

      <h2 style={{ color: "#000" }}>Materi</h2>
      <div className="filter">
        {FILTER.map((n) => (
          <button key={n} type="button" className={filter === n ? "on" : ""} onClick={() => setFilter(n)}>{n}</button>
        ))}
        <label className="cari">
          <Search size={14} />
          <input placeholder="Cari Algoritma" value={cari} onChange={(e) => setCari(e.target.value)} />
        </label>
      </div>

      {tampil.length === 0 ? (
        <p className="sub">{materi.length === 0 ? "Belum ada materi." : "Tidak ada materi yang cocok."}</p>
      ) : (
        <div className="grid2">
          {tampil.map((m) => (
            <Link key={m.id_materi} to={`/materi/${m.id_materi}`} className="card mat">
              <div className="sq">{tahap(m.progres).map((selesai, i) => <i key={i} className={selesai ? "m" : ""} />)}</div>
              <h3>{m.judul}</h3>
              <div className={"bar" + (m.progres.status === "belum" ? " gelap" : "")}>
                {tahap(m.progres).map((selesai, i) => <s key={i} className={selesai ? "sel" : ""} />)}
              </div>
              <small className="sub">{m.progres.tahap_selesai} dari 4 tahap selesai</small>
            </Link>
          ))}
        </div>
      )}

      <div className="card akhir">
        <div>
          <h3>Evaluasi akhir</h3>
          <small className="sub">
            {ringkasan.evaluasi_terbuka
              ? "Sudah ada materi yang selesai sampai Soal Spesial. Saatnya menguji pemahamanmu."
              : "Selesaikan satu materi sampai Soal Spesial untuk membuka evaluasi."}
          </small>
        </div>
        {ringkasan.evaluasi_terbuka
          ? <Link className="btn pink" to="/evaluasi">Mulai Evaluasi</Link>
          : <button type="button" className="btn abu" disabled>Mulai Evaluasi</button>}
      </div>
    </div>
  );
}
