import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { detailPengguna, pesanGalat, resetPasswordPengguna, resetProgresPengguna, ubahStatusPengguna } from "../../services/api";
import type { DetailPenggunaResp } from "../../types/api";
import { waktuLokal } from "./AdminDashboard";
import "./Admin.css";

const Pil = ({ ok, children }: { ok: boolean; children: string }) => <span className={`p ${ok ? "ok" : "no"}`}>{children}</span>;

export default function AdminPenggunaDetail() {
  const id = Number(useParams().id);
  const [data, setData] = useState<DetailPenggunaResp | null>(null);
  const [galat, setGalat] = useState("");
  const [info, setInfo] = useState("");
  const [sandi, setSandi] = useState("");
  const [bukaSandi, setBukaSandi] = useState(false);
  const [sibuk, setSibuk] = useState(false);

  const muat = useCallback(async () => {
    try {
      setData(await detailPengguna(id));
      setGalat("");
    } catch (e) {
      setGalat(pesanGalat(e));
    }
  }, [id]);

  useEffect(() => { void muat(); }, [muat]);

  function tutupSandi() {
    setBukaSandi(false);
    setSandi("");
  }

  async function salinLaluTutup() {
    try {
      await navigator.clipboard.writeText(sandi);
    } catch {
      /* clipboard diblokir: kata sandi tetap bisa disalin manual dari kotaknya */
      setInfo("Tidak bisa menyalin otomatis. Salin kata sandi dari kotak lalu tutup panel.");
      return;
    }
    tutupSandi();
    setInfo("Kata sandi sementara disalin.");
  }

  async function jalankan(kerja: () => Promise<string>) {
    setSibuk(true);
    setGalat("");
    setInfo("");
    setSandi("");
    try {
      const pesan = await kerja();
      setInfo(pesan.charAt(0).toUpperCase() + pesan.slice(1));
      await muat();
    } catch (e) {
      setGalat(pesanGalat(e));
    } finally {
      setSibuk(false);
    }
  }

  if (!data) {
    return <div className="adm-hal"><small className="crumb"><Link to="/admin/pengguna">Pengguna</Link></small>{galat ? <p className="galat" role="alert">{galat}</p> : <p className="sub">Memuat...</p>}</div>;
  }
  const u = data.pengguna;

  return (
    <div className="adm-hal">
      <small className="crumb"><Link to="/admin/pengguna">Pengguna</Link> / {u.nama}</small>
      <h1>{u.nama} {!u.is_aktif && <span className="chip blok">Diblokir</span>}</h1>
      <small style={{ color: "var(--red)", fontSize: 12, marginTop: -10 }}>{u.email} · @{u.username} · aktif terakhir {waktuLokal(u.aktivitas_terakhir)}</small>

      <div className="dua">
        <div className="card"><h3>Progres</h3><div className="num">{data.progres.persen}<small>%</small></div><small className="sub">{data.progres.tahap_selesai} dari {data.progres.tahap_total} tahap</small></div>
        <div className="card"><h3>Skor Evaluasi</h3><div className="num">{data.skor_evaluasi ? <>{data.skor_evaluasi.jumlah_benar}<small>/{data.skor_evaluasi.jumlah_soal}</small></> : "-"}</div></div>
      </div>

      <h2>Rincian per materi</h2>
      <div className="card tabel">
        <table className="tbl">
          <thead><tr><th>Materi</th><th>Materi dibaca</th><th>Animasi</th><th>Skor Kuis</th><th>Soal Spesial</th><th>Ketepatan soal spesial</th></tr></thead>
          <tbody>
            {data.rincian_materi.map((m) => (
              <tr key={m.id_materi}>
                <td>{m.judul}</td>
                <td><Pil ok={m.materi_dibaca}>{m.materi_dibaca ? "Ya" : "Belum"}</Pil></td>
                <td><Pil ok={m.animasi_dibuka}>{m.animasi_dibuka ? "Ya" : "Belum"}</Pil></td>
                <td>{m.skor_kuis ? <Pil ok={m.skor_kuis.jumlah_benar === m.skor_kuis.jumlah_soal}>{`${m.skor_kuis.jumlah_benar}/${m.skor_kuis.jumlah_soal}`}</Pil> : "-"}</td>
                <td><Pil ok={m.spesial_selesai}>{m.spesial_selesai ? "Selesai" : "Belum"}</Pil></td>
                <td>{m.ketepatan_spesial === null ? "-" : <Pil ok={m.ketepatan_spesial >= 50}>{`${m.ketepatan_spesial}%`}</Pil>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {galat && <p className="galat" role="alert">{galat}</p>}
      {info && <p className="ok-pesan">{info}</p>}

      <div className="aksi3">
        <button type="button" className="btn" disabled={sibuk} onClick={() => {
          if (window.confirm(`Reset progres ${u.nama}? Semua progres, sesi, dan jawabannya dihapus. Akun tetap ada.`)) {
            void jalankan(async () => { const r = await resetProgresPengguna(id); return `${r.pesan}. ${r.sesi_dihapus} sesi dihapus.`; });
          }
        }}>Reset progres</button>
        <button type="button" className="btn" disabled={sibuk} onClick={() => { setSandi(""); setBukaSandi(true); }}>Reset Kata Sandi Pengguna</button>
        <button type="button" className={u.is_aktif ? "btn blokir" : "btn red"} disabled={sibuk} onClick={() => {
          const aksi = u.is_aktif ? "Blokir" : "Aktifkan kembali";
          if (window.confirm(`${aksi} akun ${u.nama}?`)) {
            void jalankan(async () => { const r = await ubahStatusPengguna(id, !u.is_aktif); return r.pengguna.is_aktif ? "Akun diaktifkan." : "Akun diblokir."; });
          }
        }}>{u.is_aktif ? "Blokir akun" : "Aktifkan akun"}</button>
      </div>

      {bukaSandi && (
        <div className="panel-sandi">
          {!sandi ? (
            <>
              <b>Reset kata sandi pengguna ini?</b>
              <p>Sistem membuat kata sandi sementara. Kata sandi lamanya tidak berlaku lagi.</p>
              <div className="aksi3">
                <button type="button" className="btn red" disabled={sibuk} onClick={() => void jalankan(async () => { const r = await resetPasswordPengguna(id); setSandi(r.password_sementara); return r.pesan; })}>Buat kata sandi sementara</button>
                <button type="button" className="btn" onClick={tutupSandi}>Batal</button>
              </div>
            </>
          ) : (
            <>
              <b>Kata sandi sementara dibuat</b>
              <p>Hanya tampil sekali. Sampaikan kata sandi ini ke siswa secara pribadi.</p>
              <code className="kotak-sandi">{sandi}</code>
              <div className="aksi3">
                <button type="button" className="btn red" onClick={() => void salinLaluTutup()}>Salin dan selesai</button>
                <button type="button" className="btn" onClick={tutupSandi}>Tutup</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
