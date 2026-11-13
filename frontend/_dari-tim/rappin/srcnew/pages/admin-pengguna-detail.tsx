import { mount } from '../shared/mount';
import { AdminShell } from '../shared/Layout';
import './admin-pengguna-detail.css';

const BARIS: [string, string, string, string][] = [['Bubble Sort', 'Ya', '0/5', '90%'], ['Selection Sort', 'Ya', '0/5', '90%'], ['Merge Sort', 'Ya', '0/5', '90%'], ['Quick Sort', 'Tidak', '0/5', '10%']];
const P = ({ ok, children }: { ok: boolean; children: string }) => <span className={'p ' + (ok ? 'ok' : 'no')}>{children}</span>;

mount(
  <AdminShell aktif="admin-pengguna">
    <small className="crumb">Pengguna / elbim</small>
    <h1>elbim</h1>
    <small style={{ color: 'var(--red)', fontSize: 12, marginTop: -14 }}>elbim@gmail.com</small>
    <div className="dua">
      <div className="card"><h3>Progres</h3><div className="num">100 <small>%</small></div></div>
      <div className="card"><h3>Skor Evaluasi</h3><div className="num">-</div></div>
    </div>
    <h2 style={{ fontSize: 28 }}>Rincian per materi</h2>
    <div className="card" style={{ padding: '10px 14px' }}>
      <table className="tbl">
        <thead><tr><th>Materi</th><th>Materi dibaca</th><th>Animasi</th><th>Skor Kuis</th><th>Ketepatan soal animasi</th></tr></thead>
        <tbody>{BARIS.map(([m, d, s, k]) => (
          <tr key={m}><td>{m}</td><td><P ok={d === 'Ya'}>{d}</P></td><td><P ok>Ya</P></td><td><P ok>{s}</P></td><td><P ok={k !== '10%'}>{k}</P></td></tr>
        ))}</tbody>
      </table>
    </div>
    <div className="aksi3"><button className="btn" style={{ boxShadow: 'none', border: 0 }}>Reset progres</button><button className="btn blokir">Blokir akun</button></div>
  </AdminShell>
);
