import { useState } from "react";
import type { FormEvent } from "react";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import KerangkaAuth from "../../components/KerangkaAuth";
import { GalatApi, resetPassword } from "../../services/api";
import "./ResetPassword.css";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [baru, setBaru] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [lihat, setLihat] = useState<[boolean, boolean]>([false, false]);
  const [memproses, setMemproses] = useState(false);
  const [galat, setGalat] = useState("");
  const [selesai, setSelesai] = useState(false);

  const toggle = (i: 0 | 1) => setLihat((l) => (i === 0 ? [!l[0], l[1]] : [l[0], !l[1]]));

  async function kirim(e: FormEvent) {
    e.preventDefault();
    setGalat("");
    if (baru.length < 6) return setGalat("Panjang kata sandi minimal 6 karakter");
    if (baru !== konfirmasi) return setGalat("Konfirmasi kata sandi tidak sama");
    setMemproses(true);
    try {
      await resetPassword({ token, password_baru: baru });
      setSelesai(true);
    } catch (err) {
      setGalat(err instanceof GalatApi ? err.message : "Terjadi kesalahan");
    } finally {
      setMemproses(false);
    }
  }

  if (!token) {
    return (
      <KerangkaAuth kelas="reset">
        <h3>Tautan tidak valid</h3>
        <small>Tautan atur ulang kata sandi tidak lengkap. Minta tautan baru.</small>
        <Link className="tautan" to="/lupa-password">Minta tautan baru</Link>
      </KerangkaAuth>
    );
  }

  if (selesai) {
    return (
      <KerangkaAuth kelas="reset">
        <h3>Kata sandi diperbarui</h3>
        <p className="ok">Kata sandimu berhasil diatur ulang.</p>
        <Link className="tautan" to="/masuk">Masuk sekarang</Link>
      </KerangkaAuth>
    );
  }

  return (
    <KerangkaAuth kelas="reset">
      <form onSubmit={kirim}>
        <h3>Kata Sandi Baru</h3>
        <small>Silakan buat kata sandi baru untuk akunmu.</small>
        <label htmlFor="baru">Kata Sandi Baru</label>
        <div className="isi">
          <input id="baru" type={lihat[0] ? "text" : "password"} value={baru} onChange={(e) => setBaru(e.target.value)} maxLength={72} required />
          <button type="button" className="mata" aria-label="Tampilkan kata sandi" onClick={() => toggle(0)}>{lihat[0] ? <EyeOff size={20} /> : <Eye size={20} />}</button>
        </div>
        {baru.length > 0 && baru.length < 6 && <div className="info"><AlertCircle size={18} />Panjang kata sandi minimal 6 karakter</div>}
        <label htmlFor="konfirmasi">Konfirmasi Kata Sandi</label>
        <div className="isi">
          <input id="konfirmasi" type={lihat[1] ? "text" : "password"} value={konfirmasi} onChange={(e) => setKonfirmasi(e.target.value)} maxLength={72} required />
          <button type="button" className="mata" aria-label="Tampilkan konfirmasi" onClick={() => toggle(1)}>{lihat[1] ? <EyeOff size={20} /> : <Eye size={20} />}</button>
        </div>
        {galat && <p className="err" role="alert">{galat}</p>}
        <button className="utama" disabled={memproses}>{memproses ? "Menyimpan..." : "Simpan Kata Sandi Baru"}</button>
      </form>
    </KerangkaAuth>
  );
}
