import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import KerangkaAuth from "../../components/KerangkaAuth";
import { useAuth } from "../../context/AuthContext";
import { daftar, GalatApi, simpanToken } from "../../services/api";
import "./Daftar.css";

export default function Daftar() {
  const navigate = useNavigate();
  const { masukDengan } = useAuth();
  const [nama, setNama] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [memproses, setMemproses] = useState(false);
  const [galat, setGalat] = useState("");

  async function kirim(e: FormEvent) {
    e.preventDefault();
    setMemproses(true);
    setGalat("");
    try {
      const r = await daftar({ nama, username, email, password });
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
    <KerangkaAuth tab="daftar" kampus kelas="daftar">
      <form onSubmit={kirim}>
        <h3>Buat akun baru</h3>
        <label htmlFor="nama">Nama</label>
        <input id="nama" type="text" value={nama} onChange={(e) => setNama(e.target.value)} required />
        <label htmlFor="username">Username (huruf dan angka, 3–50 karakter)</label>
        <input id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)}
          minLength={3} maxLength={50} pattern="[A-Za-z0-9]+" required />
        <label htmlFor="email">Email</label>
        <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label htmlFor="password">Kata Sandi (minimal 6 karakter)</label>
        <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
          minLength={6} maxLength={72} required />
        {galat && <p className="err" role="alert">{galat}</p>}
        <button className="utama" disabled={memproses}>{memproses ? "Memproses..." : "Daftar dan mulai belajar"}</button>
      </form>
    </KerangkaAuth>
  );
}
