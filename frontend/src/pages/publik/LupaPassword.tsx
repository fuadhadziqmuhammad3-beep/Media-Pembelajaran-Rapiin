import { useState } from "react";
import type { FormEvent } from "react";
import { AlertCircle, Send } from "lucide-react";
import { Link } from "react-router-dom";
import KerangkaAuth from "../../components/KerangkaAuth";
import { GalatApi, lupaPassword } from "../../services/api";
import "./LupaPassword.css";

export default function LupaPassword() {
  const [email, setEmail] = useState("");
  const [terkirim, setTerkirim] = useState(false);
  const [memproses, setMemproses] = useState(false);
  const [galat, setGalat] = useState("");

  async function kirim(e: FormEvent) {
    e.preventDefault();
    setMemproses(true);
    setGalat("");
    setTerkirim(false);
    try {
      await lupaPassword({ email });
      // Server membalas sama untuk email terdaftar maupun tidak (sengaja, agar email tidak bisa ditebak).
      setTerkirim(true);
    } catch (err) {
      setGalat(err instanceof GalatApi ? err.message : "Terjadi kesalahan");
    } finally {
      setMemproses(false);
    }
  }

  return (
    <KerangkaAuth kelas="lupa">
      <form onSubmit={kirim}>
        <h3>Lupa Kata Sandi?</h3>
        <small>Masukkan email terdaftar milikmu. Kami mengirim tautan khusus untuk mengatur ulang kata sandi</small>
        <label htmlFor="email">Email Akun</label>
        <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        {galat && <p className="err" role="alert">{galat}</p>}
        {terkirim && (
          <div className="info">
            <AlertCircle size={18} />
            <span>Kalau emailmu terdaftar, kami mengirim tautan ke emailmu. Klik tautan itu untuk membuat kata sandi baru. Tautan berlaku 30 menit dan hanya bisa dipakai sekali.</span>
          </div>
        )}
        <button className="utama" disabled={memproses}>
          {memproses ? "Mengirim..." : <>Kirim Tautan <Send size={22} /></>}
        </button>
        <Link className="tautan" to="/masuk">Kembali ke Halaman Masuk</Link>
      </form>
    </KerangkaAuth>
  );
}
