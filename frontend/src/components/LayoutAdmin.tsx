import { useEffect, useState } from "react";
import { ArrowDownToLine, BarChart3, Bookmark, Expand, FileText, FolderOpen, Home, KeyRound, LogOut, Star, Target, User } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { daftarMateriAdmin, daftarPengguna } from "../services/api";
import type { Materi } from "../types/api";
import logo from "../assets/logo/rapiin-logo.png";
import "./LayoutAdmin.css";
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

/** Kerangka halaman admin: rel ikon, sidebar menu admin, dan area isi (<Outlet/>). */
export default function LayoutAdmin() {
  const { sesi, keluar } = useAuth();
  const navigate = useNavigate();
  const lokasi = useLocation();
  const [materi, setMateri] = useState<Materi[]>([]);
  const [jumlahSiswa, setJumlahSiswa] = useState<number | null>(null);
  const nama = sesi?.akun.nama ?? "";
  const email = sesi?.akun.email ?? "";

  // Pintasan sidebar bersifat tambahan: kalau gagal dimuat, halaman tetap berfungsi.
  useEffect(() => {
    daftarMateriAdmin().then((r) => setMateri(r.data)).catch(() => undefined);
    daftarPengguna(1, "").then((r) => setJumlahSiswa(r.total)).catch(() => undefined);
  }, []);

  const [tanyaKeluar, setTanyaKeluar] = useState(false);

  function keluarAkun() {
    keluar();
    navigate("/masuk", { replace: true });
  }

  const diBankSoal = lokasi.pathname === "/admin/bank-soal";
  const params = new URLSearchParams(lokasi.search);
  const evaluasiAktif = diBankSoal && params.get("tab") === "evaluasi";
  const idAktif = diBankSoal && !evaluasiAktif ? Number(params.get("materi")) || materi[0]?.id_materi : undefined;

  // Pill harus diukur ulang kalau path ATAU query (?materi=, ?tab=) berubah.
  const kunci = lokasi.pathname + lokasi.search;

  return (
    <div className="app">
      <PillWadah as="aside" className="rail" varian="rail" kunci={kunci}>
        <img className="logo-img" src={logo} alt="Rapiin" />
        <NavLink to="/admin" end className={aktif} aria-label="Dashboard"><Home /></NavLink>
        <NavLink to="/admin/pengguna" className={aktif} aria-label="Pengguna"><User /></NavLink>
        <NavLink to="/admin/bank-soal" className={aktif} aria-label="Bank Soal"><Bookmark /></NavLink>
        <NavLink to="/admin/akun" className={aktif} aria-label="Ganti kata sandi"><KeyRound /></NavLink>
        <button type="button" className="out" onClick={() => setTanyaKeluar(true)} aria-label="Keluar"><LogOut size={32} /></button>
      </PillWadah>

      <aside className="side">
        <div className="who adm">
          <i className="av a">{nama.charAt(0).toUpperCase()}</i>
          <div>
            <div>{nama}</div>
            <small className="mail">{email}</small>
          </div>
        </div>
        <span className="badge">Admin</span>
        <p className="lbl">Menu</p>
        <PillWadah className="nav" kunci={kunci} tunggu={[jumlahSiswa]}>
          <NavLink to="/admin" end className={aktif}><Home size={18} />Dashboard</NavLink>
          <NavLink to="/admin/pengguna" className={aktif}>
            <User size={18} />Pengguna
            {jumlahSiswa !== null && <span className="jml" aria-label={`${jumlahSiswa} siswa`}>{jumlahSiswa}</span>}
          </NavLink>
          <NavLink to="/admin/materi" className={aktif}><FolderOpen size={18} />Materi</NavLink>
          <NavLink to="/admin/bank-soal" end className={() => (diBankSoal ? "on" : "")}><FileText size={18} />Bank Soal</NavLink>
        </PillWadah>

        {materi.length > 0 && (
          <>
            <hr />
            <p className="lbl">Bank soal per materi</p>
            <PillWadah className="nav" kunci={kunci} tunggu={[materi]}>
              {materi.map((m) => {
                const Ikon = IKON[m.algoritma] ?? FolderOpen;
                return <Link key={m.id_materi} to={`/admin/bank-soal?materi=${m.id_materi}`} className={idAktif === m.id_materi ? "on" : ""}><Ikon size={18} />{m.judul}</Link>;
              })}
              <Link to="/admin/bank-soal?tab=evaluasi" className={evaluasiAktif ? "on" : ""}><Star size={18} />Evaluasi Akhir</Link>
            </PillWadah>
          </>
        )}
      </aside>

      <main className="main">
        <Outlet />
      </main>

      {tanyaKeluar && <KonfirmasiKeluar onYa={keluarAkun} onBatal={() => setTanyaKeluar(false)} />}
    </div>
  );
}