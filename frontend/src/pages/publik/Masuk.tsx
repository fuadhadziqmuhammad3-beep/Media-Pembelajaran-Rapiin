import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import KerangkaAuth from "../../components/KerangkaAuth";
import { useAuth } from "../../context/AuthContext";
import { GalatApi, masuk, simpanToken } from "../../services/api";

export default function Masuk() {
  const navigate = useNavigate();
  const pesanMasuk = (useLocation().state as { pesan?: string } | null)?.pesan;
  const { masukDengan } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [memproses, setMemproses] = useState(false);
  const [galat, setGalat] = useState("");

  async function kirim(e: FormEvent) {
    e.preventDefault();
    setMemproses(true);
    setGalat("");
    try {
      const r = await masuk({ email, password });
      simpanToken(r.token);
      masukDengan(r);
      navigate(r.role === "admin" ? "/admin" : "/", { replace: true });
    } catch (err) {
      setGalat(err instanceof GalatApi ? err.message : "Terjadi kesalahan");
    } finally {
      setMemproses(false);
    }
  }

  return (
    <KerangkaAuth tab="masuk" kelas="masuk">
      <form onSubmit={kirim}>
        <h3>Masuk ke Akunmu</h3>
        <small>Progres belajarmu tersimpan di akun ini</small>
        {pesanMasuk && <p role="status" style={{ color: "#1a7a2e", fontSize: 13, fontWeight: 700, margin: "6px 0" }}>{pesanMasuk}</p>}
        <label htmlFor="email">Email</label>
        <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label htmlFor="password">Kata Sandi</label>
        <input id="password" type="password" className={galat ? "salah" : ""} value={password}
          onChange={(e) => setPassword(e.target.value)} required />
        {galat && <p className="err" role="alert">{galat}</p>}
        <button className="utama" disabled={memproses}>{memproses ? "Memproses..." : "Masuk"}</button>
        <Link className="tautan" to="/lupa-password">Lupa kata sandi?</Link>
      </form>
    </KerangkaAuth>
  );
}
