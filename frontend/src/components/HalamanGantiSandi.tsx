import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { TriangleAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { gantiPassword, pesanGalat } from "../services/api";
import "./HalamanGantiSandi.css";

/** Setelah sekian kali gagal berturut-turut, formulir dikunci sementara. Ini hanya jeda di sisi tampilan. */
const BATAS_GAGAL = 5;
const JEDA_DETIK = 60;

interface Props {
  /** Panjang minimal kata sandi baru mengikuti backend: siswa 6, admin 8. */
  minimal: number;
  /** Tujuan tombol Batal pada peringatan (beranda siswa atau dashboard admin). */
  asal: string;
}

/** Halaman ganti kata sandi. Setiap kali dibuka, peringatan keamanan tampil lebih dulu sebelum formulirnya. */
export default function HalamanGantiSandi({ minimal, asal }: Props) {
  const navigate = useNavigate();
  const { keluar } = useAuth();
  const [mengerti, setMengerti] = useState(false);
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [ulang, setUlang] = useState("");
  const [lihat, setLihat] = useState(false);
  const [tahap, setTahap] = useState<"isi" | "konfirmasi">("isi");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const [gagal, setGagal] = useState(0);
  const [sisa, setSisa] = useState(0);

  useEffect(() => {
    if (sisa <= 0) return;
    const t = setTimeout(() => setSisa((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [sisa]);

  function periksa(e: FormEvent) {
    e.preventDefault();
    setGalat("");
    if (sisa > 0) return;
    if (baru.trim() === "") return setGalat("Kata sandi baru tidak boleh kosong.");
    if (baru.length < minimal) return setGalat(`Kata sandi baru minimal ${minimal} karakter.`);
    if (baru === lama) return setGalat("Kata sandi baru harus berbeda dari yang lama.");
    if (baru !== ulang) return setGalat("Konfirmasi kata sandi tidak sama.");
    setTahap("konfirmasi");
  }

  async function ganti() {
    setSibuk(true);
    setGalat("");
    try {
      await gantiPassword({ password_lama: lama, password_baru: baru });
      // Pindah dulu (membawa pesan), baru keluar. Kalau dibalik, RuteLindung melihat sesi kosong
      // lalu mengalihkan ke /masuk tanpa pesan dan menimpa navigasi ini.
      navigate("/masuk", { replace: true, state: { pesan: "Kata sandi diganti. Silakan masuk lagi dengan kata sandi baru." } });
      keluar();
    } catch (err) {
      setGalat(pesanGalat(err));
      setTahap("isi");
      const n = gagal + 1;
      if (n >= BATAS_GAGAL) {
        setGagal(0);
        setSisa(JEDA_DETIK);
      } else {
        setGagal(n);
      }
    } finally {
      setSibuk(false);
    }
  }

  if (!mengerti) {
    return (
      <div className="gs">
        <h1>Ganti Kata Sandi</h1>
        <div className="gs-peringatan" role="alertdialog" aria-labelledby="gs-judul">
          <div className="gs-judul" id="gs-judul"><TriangleAlert size={26} />Peringatan keamanan</div>
          <ul>
            <li>Kamu akan mengganti kata sandi akunmu. Kata sandi lama tidak bisa dipakai lagi.</li>
            <li>Setelah berhasil, kamu otomatis keluar dan harus masuk lagi dengan kata sandi baru.</li>
            <li>Pastikan tidak ada orang lain yang melihat layarmu, dan jangan bagikan kata sandi barumu kepada siapa pun.</li>
          </ul>
          <div className="gs-aksi">
            <button type="button" className="btn red" onClick={() => setMengerti(true)}>Saya mengerti, lanjutkan</button>
            <button type="button" className="btn" onClick={() => navigate(asal, { replace: true })}>Batal</button>
          </div>
        </div>
      </div>
    );
  }

  const tipe = lihat ? "text" : "password";
  const kunci = tahap === "konfirmasi" || sibuk;
  return (
    <div className="gs">
      <h1>Ganti Kata Sandi</h1>
      <p className="sub">Masukkan kata sandi lamamu, lalu pilih kata sandi baru.</p>
      <form className="card gs-form" onSubmit={periksa}>
        <label>Kata sandi lama
          <input type={tipe} value={lama} onChange={(e) => setLama(e.target.value)} maxLength={72} autoComplete="current-password" disabled={kunci} required />
        </label>
        <label>Kata sandi baru
          <input type={tipe} value={baru} onChange={(e) => setBaru(e.target.value)} maxLength={72} autoComplete="new-password" disabled={kunci} required />
          <small>Minimal {minimal} karakter.</small>
        </label>
        <label>Ulangi kata sandi baru
          <input type={tipe} value={ulang} onChange={(e) => setUlang(e.target.value)} maxLength={72} autoComplete="new-password" disabled={kunci} required />
        </label>
        <label className="cek"><input type="checkbox" checked={lihat} onChange={(e) => setLihat(e.target.checked)} /> Tampilkan kata sandi</label>

        {galat && <p className="gs-galat" role="alert">{galat}</p>}
        {sisa > 0 && <p className="gs-galat" role="alert">Terlalu banyak percobaan gagal. Coba lagi dalam {sisa} detik.</p>}

        {tahap === "isi" ? (
          <button type="submit" className="btn red" disabled={sisa > 0}>Simpan kata sandi</button>
        ) : (
          <div className="gs-konfirmasi" role="alertdialog" aria-label="Konfirmasi ganti kata sandi">
            <b>Yakin ganti kata sandi?</b>
            <p>Kamu akan keluar dan harus masuk lagi dengan kata sandi baru.</p>
            <div className="gs-aksi">
              <button type="button" className="btn red" disabled={sibuk} onClick={() => void ganti()}>{sibuk ? "Menyimpan..." : "Ya, ganti"}</button>
              <button type="button" className="btn" disabled={sibuk} onClick={() => setTahap("isi")}>Batal</button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
