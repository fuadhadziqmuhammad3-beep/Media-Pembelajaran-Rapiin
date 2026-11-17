import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { dashboardAdmin, pesanGalat } from "../../services/api";
import type { DashboardResp } from "../../types/api";
import "./Admin.css";

const lebar = (n: number, total: number) => `${total > 0 ? Math.min(100, (n * 100) / total) : 0}%`;
export const waktuLokal = (iso: string) =>
  new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });

export default function AdminDashboard() {
  const [data, setData] = useState<DashboardResp | null>(null);
  const [galat, setGalat] = useState("");

  useEffect(() => {
    dashboardAdmin().then(setData).catch((e: unknown) => setGalat(pesanGalat(e)));
  }, []);

  if (galat) return <div className="adm-hal"><h1>Dashboard Admin</h1><p className="galat" role="alert">{galat}</p></div>;
  if (!data) return <p className="sub">Memuat...</p>;
  const r = data.ringkasan;

  return (
    <div className="adm-hal">
      <h1>Dashboard Admin</h1>
      <p className="sub" style={{ marginTop: -10 }}>Pantau progres belajar siswa Rapiin</p>

      <div className="stat">
        <div className="card"><b className="sub">Total siswa</b><div className="num">{r.total_siswa}</div><span className="pill">{r.siswa_diblokir} diblokir</span></div>
        <div className="card"><b className="sub">Rata-rata progres</b><div className="num">{r.rata_rata_progres}<small>%</small></div><span className="pill">dari semua tahap</span></div>
        <div className="card"><b className="sub">Selesai semua materi</b><div className="num">{r.selesai_semua_materi}<small>/{r.total_siswa}</small></div><span className="pill">siswa</span></div>
        <div className="card"><b className="sub">Rata-rata skor evaluasi</b><div className="num">{r.rata_rata_skor_evaluasi === null ? "-" : r.rata_rata_skor_evaluasi}{r.rata_rata_skor_evaluasi !== null && <small>%</small>}</div><span className="pill">{r.siswa_mengerjakan_evaluasi} siswa mengerjakan</span></div>
      </div>

      <h2>Progres per materi</h2>
      <div className="grid2">
        {data.progres_per_materi.map((m) => (
          <div key={m.id_materi} className="card prog">
            <h3>{m.judul}</h3>
            {([
              ["Materi dibaca", m.materi_dibaca, ""],
              ["Animasi dibuka", m.animasi_dibuka, ""],
              ["Kuis selesai", m.kuis_selesai, ""],
              ["Soal Spesial", m.spesial_selesai, "mint"],
            ] as const).map(([label, n, kelas]) => (
              <div key={label} className="brs">
                <small>{label}</small>
                <i className={kelas}><b style={{ width: lebar(n, m.total_siswa) }} /></i>
                <small>{n}/{m.total_siswa}</small>
              </div>
            ))}
          </div>
        ))}
      </div>

      <h2>Aktivitas Terbaru</h2>
      <div className="card tabel">
        <table className="tbl">
          <thead><tr><th>Nama</th><th>Progres</th><th>Terakhir aktif</th></tr></thead>
          <tbody>
            {data.aktivitas_terbaru.length === 0 && <tr><td colSpan={3}>Belum ada siswa.</td></tr>}
            {data.aktivitas_terbaru.map((a) => (
              <tr key={a.id_user}>
                <td><Link to={`/admin/pengguna/${a.id_user}`}>{a.nama}</Link></td>
                <td className="pg"><b>{a.persen}%</b><i><b style={{ width: `${a.persen}%` }} /></i></td>
                <td>{waktuLokal(a.aktivitas_terakhir)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
