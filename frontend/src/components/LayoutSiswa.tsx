import { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ArrowDownToLine, BarChart3, Bookmark, Expand, Folder, HelpCircle, Home, KeyRound, LogOut, Move, Star, Target, Trophy } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { daftarMateri, GalatApi, ringkasanProgres } from "../services/api";
import type { MateriBerProgres, RingkasanProgres } from "../types/api";
import type { DataSiswa } from "./dataSiswa";
import logo from "../assets/logo/rapiin-logo.png";
import "./LayoutSiswa.css";
import KonfirmasiKeluar from "./KonfirmasiKeluar";
import PillWadah from "./PillWadah";
import "./Rail.css";

const IKON: Record<string, LucideIcon> = {
  bubble_sort: BarChart3,
  selection_sort: Target,
  merge_sort: ArrowDownToLine,
  quick_sort: Expand,
};
const aktif = ({ isActive }: { isActive: boolean }) => (isActive ? "on" : "");

/** Kerangka halaman siswa: rel ikon, sidebar, dan area isi (<Outlet/>). */
export default function LayoutSiswa() {
  const { sesi, keluar } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [materi, setMateri] = useState<MateriBerProgres[] | null>(null);
  const [ringkasan, setRingkasan] = useState<RingkasanProgres | null>(null);
  const [galat, setGalat] = useState("");

  const muatUlang = useCallback(async () => {
    try {
      const [m, r] = await Promise.all([daftarMateri(), ringkasanProgres()]);
      setMateri(m.data);
      setRingkasan(r);
      setGalat("");
    } catch (err) {
      setGalat(err instanceof GalatApi ? err.message : "Terjadi kesalahan");
    }
  }, []);

  useEffect(() => {
    void muatUlang();
  }, [muatUlang]);

  const nama = sesi?.akun.nama ?? "";
  const email = sesi?.akun.email ?? "";
  const evaluasiTerbuka = ringkasan?.evaluasi_terbuka ?? false;

  // Ikon Materi di rel: menuju materi pertama, menyala selama siswa berada di halaman materi mana pun.
  const materiPertama = materi?.[0]?.id_materi;
  const diMateri = pathname.startsWith("/materi");

  const [tanyaKeluar, setTanyaKeluar] = useState(false);

  function keluarAkun() {
    keluar();
    navigate("/masuk", { replace: true });
  }

  return (
    <div className="app">
      <PillWadah as="aside" className="rail" varian="rail" kunci={pathname} tunggu={[materiPertama]}>
        <img className="logo-img" src={logo} alt="Rapiin" />
        <NavLink to="/" end className={aktif} aria-label="Beranda"><Home /></NavLink>
        <NavLink
          to={materiPertama ? `/materi/${materiPertama}` : "/"}
          className={diMateri ? "on" : ""}
          aria-label="Materi"
        ><BarChart3 /></NavLink>
        <NavLink to="/evaluasi" className={aktif} aria-label="Evaluasi"><Trophy /></NavLink>
        <NavLink to="/pembahasan" className={aktif} aria-label="Pembahasan"><Bookmark /></NavLink>
        <NavLink to="/akun" className={aktif} aria-label="Ganti kata sandi"><KeyRound /></NavLink>
        <button type="button" className="out" onClick={() => setTanyaKeluar(true)} aria-label="Keluar"><LogOut size={32} /></button>
      </PillWadah>

      <aside className="side">
        <div className="who">
          <i className="av p">{nama.charAt(0).toUpperCase()}</i>
          <div>
            <div>{nama}</div>
            <small className="mail">{email}</small>
          </div>
        </div>
        <p className="lbl">Menu</p>
        <PillWadah className="nav" kunci={pathname} tunggu={[evaluasiTerbuka]}>
          <NavLink to="/" end className={aktif}><Home size={18} />Beranda</NavLink>
          {evaluasiTerbuka
            ? <NavLink to="/evaluasi" className={aktif}><Trophy size={18} />Evaluasi</NavLink>
            : <a aria-disabled="true" title="Selesaikan satu materi sampai Soal Spesial untuk membuka evaluasi"><Trophy size={18} />Evaluasi</a>}
          <NavLink to="/pembahasan" className={aktif}><Bookmark size={18} />Pembahasan</NavLink>
        </PillWadah>
        <p className="lbl" style={{ marginTop: 70 }}>Materi</p>
        <PillWadah className="nav" kunci={pathname} tunggu={[materi]}>
          {(materi ?? []).map((m) => {
            const Ikon = IKON[m.algoritma] ?? Folder;
            return <NavLink key={m.id_materi} to={`/materi/${m.id_materi}`} className={aktif}><Ikon size={18} />{m.judul}</NavLink>;
          })}
        </PillWadah>
        <hr />
        <div className="tree">
          {(materi ?? []).map((m) => (
            <div key={m.id_materi}>
              <div className="t"><Folder size={18} />{m.judul}</div>
              <div className="c">
                <span><HelpCircle size={12} />Kuis</span>
                <span><Move size={12} />Soal Spesial</span>
              </div>
            </div>
          ))}
          <div className="t"><Star size={18} />Evaluasi Akhir</div>
        </div>
      </aside>

      <main className="main">
        {galat ? (
          <div className="card">
            <p>{galat}</p>
            <button type="button" className="btn" style={{ marginTop: 12 }} onClick={() => void muatUlang()}>Coba lagi</button>
          </div>
        ) : !materi || !ringkasan ? (
          <p className="sub">Memuat...</p>
        ) : (
          <Outlet context={{ materi, ringkasan, muatUlang } satisfies DataSiswa} />
        )}
      </main>

      {tanyaKeluar && <KonfirmasiKeluar onYa={keluarAkun} onBatal={() => setTanyaKeluar(false)} />}
    </div>
  );
}