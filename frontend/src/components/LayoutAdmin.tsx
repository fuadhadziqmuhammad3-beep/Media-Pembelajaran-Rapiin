import { Bookmark, FileText, FolderOpen, Home, KeyRound, LogOut, User } from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./LayoutAdmin.css";

const aktif = ({ isActive }: { isActive: boolean }) => (isActive ? "on" : "");

/** Kerangka halaman admin: rel ikon, sidebar menu admin, dan area isi (<Outlet/>). */
export default function LayoutAdmin() {
  const { sesi, keluar } = useAuth();
  const navigate = useNavigate();
  const nama = sesi?.akun.nama ?? "";
  const email = sesi?.akun.email ?? "";

  function keluarAkun() {
    keluar();
    navigate("/masuk", { replace: true });
  }

  return (
    <div className="app">
      <aside className="rail">
        <span className="logo">Logo</span>
        <NavLink to="/admin" end className={aktif} aria-label="Dashboard"><Home /></NavLink>
        <NavLink to="/admin/pengguna" className={aktif} aria-label="Pengguna"><User /></NavLink>
        <NavLink to="/admin/bank-soal" className={aktif} aria-label="Bank Soal"><Bookmark /></NavLink>
        <button type="button" className="out" onClick={keluarAkun} aria-label="Keluar"><LogOut size={32} /></button>
      </aside>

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
        <nav className="nav">
          <NavLink to="/admin" end className={aktif}><Home size={18} />Dashboard</NavLink>
          <NavLink to="/admin/pengguna" className={aktif}><User size={18} />Pengguna</NavLink>
          <NavLink to="/admin/materi" className={aktif}><FolderOpen size={18} />Materi</NavLink>
          <NavLink to="/admin/bank-soal" className={aktif}><FileText size={18} />Bank Soal</NavLink>
          <NavLink to="/admin/akun" className={aktif}><KeyRound size={18} />Ganti Kata Sandi</NavLink>
        </nav>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
