import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GalatApi, masuk, simpanToken } from "../../services/api";
import "./Masuk.css";

export default function Masuk() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [galat, setGalat] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setGalat("");
    try {
      const r = await masuk({ email, password });
      simpanToken(r.token);
      navigate(r.role === "admin" ? "/admin" : "/");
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
        <div className="footer-text">Web Interaktif 2026 &copy;</div>
      </div>

      {/* Panel Kanan */}
      <div className="right-panel">
        <div className="card">
          <div className="toggle-buttons">
            <button type="button" className="toggle-btn active">Masuk</button>
            <button type="button" className="toggle-btn" onClick={() => navigate("/daftar")}>Daftar</button>
          </div>

          <h2 className="card-title">Masuk ke Akunmu</h2>
          <p className="card-subtitle">Progres belajarmu tersimpan di akun ini</p>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" className="form-control" value={email}
                onChange={(e) => setEmail(e.target.value)} required />
            </div>

            <div className="form-group">
              <label htmlFor="password">Kata Sandi</label>
              <input id="password" type="password" className="form-control" value={password}
                onChange={(e) => setPassword(e.target.value)} required />
            </div>

            {galat && <p className="error-text" role="alert">{galat}</p>}

            <button type="submit" className="btn-submit" disabled={loading}>
              {loading ? "Memproses..." : "Masuk"}
            </button>

            <Link to="/lupa-password" className="forgot-link">Lupa kata sandi?</Link>
          </form>
        </div>
      </div>
    </div>
  );
}