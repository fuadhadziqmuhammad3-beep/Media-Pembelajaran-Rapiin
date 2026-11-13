import { mount } from '../shared/mount';
import { AdminShell } from '../shared/Layout';
import './admin-pengguna.css';

mount(
  <AdminShell aktif="admin-pengguna">
    <h1>Pengguna</h1>
    <p className="sub" style={{ marginTop: -14 }}>Daftar siswa beserta progres dan skornya.</p>
    <div className="card" style={{ borderRadius: 24, padding: '10px 14px' }}>
      <table className="tbl">
        <thead><tr><th>Nama</th><th>Email</th><th>Progres</th><th>Kuis</th><th>Soal Animasi</th><th>Evaluasi</th></tr></thead>
        <tbody><tr className="merah">
          <td><a href="#admin-pengguna-detail" className="garis">elbim</a></td><td>elbim@gmail.com</td>
          <td className="pg">100% <i /></td><td>4/4</td><td>4/4</td><td>0/10</td>
        </tr></tbody>
      </table>
    </div>
    <h2 className="akt-judul">Aktivitas Terbaru</h2>
    <b className="nm">Nama</b>
  </AdminShell>
);
