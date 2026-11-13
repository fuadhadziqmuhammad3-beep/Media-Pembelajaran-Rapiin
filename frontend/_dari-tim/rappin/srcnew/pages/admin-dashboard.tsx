import { mount } from '../shared/mount';
import { AdminShell, ALGO } from '../shared/Layout';
import './admin-dashboard.css';

const STAT = [['Total siswa', '1', '', 'terdaftar'], ['Rata-rata progres', '100', '%', 'dari semua tahap'], ['Selesai semua materi', '1', '/1', 'siswa'], ['Rata-rata skor evaluasi', '-', '', '0 siswa mengerjakan']];
const BAR = ['Materi dibaca', 'Animasi dibuka', 'Kuis Selesai', 'Soal Animasi'];

mount(
  <AdminShell aktif="admin-dashboard">
    <h1>Dashboard Admin</h1>
    <p className="sub" style={{ marginTop: -14 }}>Pantau progres belajar siswa Rapiin</p>
    <div className="stat">{STAT.map(([l, n, s, p]) => (
      <div key={l} className="card"><b className="sub st">{l}</b><div className="num">{n}<small>{s}</small></div><span className="pill">{p}</span></div>
    ))}</div>
    <h2>Progres per materi</h2>
    <div className="grid2">{ALGO.map(([n]) => (
      <div key={n} className="card prog"><h3>{n}</h3>{BAR.map((b, i) => (
        <div key={b} className="brs"><small>{b}</small><i className={i === 3 ? 'mint' : ''} /><small>1/1</small></div>
      ))}</div>
    ))}</div>
    <h2 style={{ marginTop: 60, fontSize: 26 }}>Aktivitas Terbaru</h2>
    <div className="card">
      <table className="tbl"><thead><tr><th>Nama</th><th>Progres</th></tr></thead>
        <tbody><tr><td style={{ color: 'var(--red)' }}>elbim</td><td className="akt"><b>100%</b><i /></td></tr></tbody></table>
    </div>
  </AdminShell>
);
