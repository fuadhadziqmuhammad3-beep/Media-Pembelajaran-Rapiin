import { mount } from '../shared/mount';
import { AdminShell, ALGO } from '../shared/Layout';
import './admin-materi.css';

mount(
  <AdminShell aktif="admin-materi">
    <h1>Materi</h1>
    <p className="sub" style={{ marginTop: -14 }}>Kelola materi pembelajaran</p>
    <div className="judul"><h2>Materi tambahan</h2><button className="btn red">+ Tambah Materi</button></div>
    <div className="card kosong"><p style={{ fontSize: 12 }}>Belum ada materi tambahan. Klik “Tambah materi” untuk membuat yang pertama.</p></div>
    <h2>Materi bawaan</h2>
    {['Bubble Sort', 'Selection Sort', 'Quick Sort', 'Merge Sort'].map(n => (
      <div key={n} className="card bawaan">
        <div><b>{n}</b><p style={{ fontSize: 12 }}>Tukar pasangan bersebelahan sampai semuanya urut · 5 soal kuis</p></div>
        <a className="btn lihat" href={'#admin-bank-soal/' + (ALGO.find(a => a[0] === n)?.[2] ?? 'bubble')}>Lihat soal</a>
      </div>
    ))}
  </AdminShell>
);
