import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { daftarPengguna, pesanGalat } from "../../services/api";
import type { DaftarPenggunaResp } from "../../types/api";
import { waktuLokal } from "./AdminDashboard";
import "./Admin.css";

export default function AdminPengguna() {
  const [data, setData] = useState<DaftarPenggunaResp | null>(null);
  const [halaman, setHalaman] = useState(1);
  const [cari, setCari] = useState("");
  const [kata, setKata] = useState("");
  const [galat, setGalat] = useState("");

  useEffect(() => {
    let batal = false;
    daftarPengguna(halaman, kata)
      .then((d) => { if (!batal) { setData(d); setGalat(""); } })
      .catch((e: unknown) => { if (!batal) setGalat(pesanGalat(e)); });
    return () => { batal = true; };
  }, [halaman, kata]);

  function kirimCari(e: FormEvent) {
    e.preventDefault();
    setHalaman(1);
    setKata(cari.trim());
  }

  return (
    <div className="adm-hal">
      <h1>Pengguna</h1>
      <p className="sub" style={{ marginTop: -10 }}>Daftar siswa beserta progres dan skornya.</p>

      <form className="cari" onSubmit={kirimCari}>
        <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nama, email, atau username" aria-label="Cari pengguna" />
        <button className="btn">Cari</button>
      </form>

      {galat && <p className="galat" role="alert">{galat}</p>}
      {!data && !galat && <p className="sub">Memuat...</p>}

      {data && (
        <>
          <div className="card tabel">
            <table className="tbl">
              <thead><tr><th>Nama</th><th>Email</th><th>Progres</th><th>Kuis</th><th>Soal Spesial</th><th>Evaluasi</th><th>Terakhir aktif</th></tr></thead>
              <tbody>
                {data.data.length === 0 && <tr><td colSpan={7}>Tidak ada pengguna yang cocok.</td></tr>}
                {data.data.map((p) => (
                  <tr key={p.id_user}>
                    <td><Link to={`/admin/pengguna/${p.id_user}`}>{p.nama}</Link>{!p.is_aktif && <> <span className="chip blok">Diblokir</span></>}</td>
                    <td>{p.email}</td>
                    <td className="pg"><b>{p.persen}%</b><i><b style={{ width: `${p.persen}%` }} /></i></td>
                    <td>{p.kuis_selesai}/{p.jumlah_materi}</td>
                    <td>{p.spesial_selesai}/{p.jumlah_materi}</td>
                    <td>{p.evaluasi ? `${p.evaluasi.jumlah_benar}/${p.evaluasi.jumlah_soal}` : "-"}</td>
                    <td>{waktuLokal(p.aktivitas_terakhir)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="halaman">
            <span>{data.total} pengguna · halaman {data.halaman} dari {Math.max(1, data.total_halaman)}</span>
            <button type="button" className="btn" disabled={data.halaman <= 1} onClick={() => setHalaman((h) => h - 1)}>Sebelumnya</button>
            <button type="button" className="btn" disabled={data.halaman >= data.total_halaman} onClick={() => setHalaman((h) => h + 1)}>Berikutnya</button>
          </div>
        </>
      )}
    </div>
  );
}
