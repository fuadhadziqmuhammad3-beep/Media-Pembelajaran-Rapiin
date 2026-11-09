import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
// Asumsi ada fungsi daftar/register di file api.ts Anda
import { GalatApi, daftar, simpanToken } from "../../services/api";
import "./Daftar.css";

export default function Daftar() {
const navigate = useNavigate();
const [nama, setNama] = useState("");
const [username, setUsername] = useState("");
const [email, setEmail] = useState("");
const [password, setPassword] = useState("");
const [loading, setLoading] = useState(false);
const [galat, setGalat] = useState("");

async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setGalat("");
    try {
      const r = await daftar({ nama, username, email, password });
      simpanToken(r.token);
      navigate("/");
    } catch (err) {
      setGalat(err instanceof GalatApi ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      {/* Panel Kiri */}
      <div className="left-panel">
        <div className="left-content">
          <h1>Belajar sorting dengan website interaktif.</h1>
          <p>Empat algoritma, animasi langkah demi langkah, kuis kode C, dan soal deret lepas</p>
        </div>
        <div className="footer-left">Web Interaktif 2026 &copy;</div>
      </div>

      {/* Panel Kanan */}
      <div className="right-panel">
        <div className="right-content">
          <div className="card">
            <div className="toggle-buttons">
              {/* Catatan: Di gambar referensi, toggle "Masuk" yang berwarna pink meskipun ini halaman Daftar. 
                  Saya pertahankan class 'active' di "Masuk" agar desainnya sama persis dengan foto. */}
              <button type="button" className="toggle-btn active" onClick={() => navigate("/masuk")}>Masuk</button>
              <button type="button" className="toggle-btn">Daftar</button>
            </div>

            <h2 className="card-title">Buat akun baru</h2>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="nama">Nama</label>
                <input id="nama" type="text" className="form-control" value={nama}
                  onChange={(e) => setNama(e.target.value)} required />
              </div>

              <div className="form-group">
                <label htmlFor="username">Username</label>
                <input id="username" type="text" className="form-control" value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required minLength={3} maxLength={50} pattern="[A-Za-z0-9]+"
                  title="Hanya huruf dan angka, 3 sampai 50 karakter" />
              </div>
              
              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input id="email" type="email" className="form-control" value={email}
                  onChange={(e) => setEmail(e.target.value)} required />
              </div>

              <div className="form-group">
                <label htmlFor="password">Kata Sandi (minimal 6 karakter)</label>
                <input id="password" type="password" className="form-control" value={password}
                  onChange={(e) => setPassword(e.target.value)} required minLength={6} />
              </div>

              {galat && <p className="error-text" role="alert">{galat}</p>}

              <button type="submit" className="btn-submit" disabled={loading}>
                {loading ? "Memproses..." : "Daftar dan mulai belajar"}
              </button>
            </form>
          </div>
        </div>
        <div className="footer-right">Pemrograman Internet Pendidikan Ilmu Komputer</div>
      </div>
    </div>
  );
}