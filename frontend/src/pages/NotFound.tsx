import { ArrowRight, Home } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./NotFound.css";

/** Halaman 404 (rute yang tidak dikenal). Tombol menyesuaikan peran: admin ke /admin, lainnya ke beranda. */
export default function NotFound() {
  const { sesi } = useAuth();
  const admin = sesi?.role === "admin";
  return (
    <div className="nf">
      <div className="nf-luar">
        <header className="nf-atas">
          <div className="nf-merek"><i aria-hidden="true" /><b>Rapiin</b></div>
          <span className="nf-pil"><s aria-hidden="true" />Error 404 • Indeks di luar jangkauan</span>
        </header>
        <main className="nf-isi">
          <h1>404</h1>
          <h2>Waduh, Halaman Tidak Ditemukan</h2>
          <p>Sepertinya halaman yang kamu cari tersesat di luar array atau belum masuk dalam urutan materi.</p>
          <div className="nf-aksi">
            <Link className="nf-btn utama" to={admin ? "/admin" : "/"}><Home size={22} />Kembali ke Beranda</Link>
            <Link className="nf-btn" to={admin ? "/admin/materi" : "/"}>Lihat Daftar Materi<ArrowRight size={18} /></Link>
          </div>
        </main>
      </div>
    </div>
  );
}
