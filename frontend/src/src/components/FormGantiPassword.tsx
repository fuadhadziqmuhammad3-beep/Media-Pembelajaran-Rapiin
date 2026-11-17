import { useState } from "react";
import type { FormEvent } from "react";
import { gantiPassword, pesanGalat } from "../services/api";
import "./FormGantiPassword.css";

/** Formulir ganti kata sandi. Aturan panjang minimal mengikuti backend: siswa 6, admin 8. */
export default function FormGantiPassword({ minimal }: { minimal: number }) {
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [lihat, setLihat] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const [ok, setOk] = useState(false);

  async function kirim(e: FormEvent) {
    e.preventDefault();
    setGalat("");
    setOk(false);
    if (baru.trim() === "") return setGalat("Kata sandi baru tidak boleh kosong.");
    if (baru.length < minimal) return setGalat(`Kata sandi baru minimal ${minimal} karakter.`);
    if (baru === lama) return setGalat("Kata sandi baru harus berbeda dari yang lama.");
    if (baru !== konfirmasi) return setGalat("Konfirmasi kata sandi tidak sama.");
    setSibuk(true);
    try {
      await gantiPassword({ password_lama: lama, password_baru: baru });
      setOk(true);
      setLama("");
      setBaru("");
      setKonfirmasi("");
    } catch (err) {
      setGalat(pesanGalat(err));
    } finally {
      setSibuk(false);
    }
  }

  const tipe = lihat ? "text" : "password";
  return (
    <form className="gp card" onSubmit={kirim}>
      <label>Kata sandi lama
        <input type={tipe} value={lama} onChange={(e) => setLama(e.target.value)} maxLength={72} autoComplete="current-password" required />
      </label>
      <label>Kata sandi baru
        <input type={tipe} value={baru} onChange={(e) => setBaru(e.target.value)} maxLength={72} autoComplete="new-password" required />
        <small>Minimal {minimal} karakter.</small>
      </label>
      <label>Ulangi kata sandi baru
        <input type={tipe} value={konfirmasi} onChange={(e) => setKonfirmasi(e.target.value)} maxLength={72} autoComplete="new-password" required />
      </label>
      <label className="cek"><input type="checkbox" checked={lihat} onChange={(e) => setLihat(e.target.checked)} /> Tampilkan kata sandi</label>
      {galat && <p className="gp-galat" role="alert">{galat}</p>}
      {ok && <p className="gp-ok" role="status">Kata sandi berhasil diganti.</p>}
      <button type="submit" className="btn red" disabled={sibuk}>{sibuk ? "Menyimpan..." : "Simpan kata sandi"}</button>
    </form>
  );
}
