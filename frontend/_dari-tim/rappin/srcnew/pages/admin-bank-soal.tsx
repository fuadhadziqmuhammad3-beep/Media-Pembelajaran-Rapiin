import { mount } from '../shared/mount';
import { AdminShell, SOAL } from '../shared/Layout';
import './admin-bank-soal.css';

const TAB: [string, string][] = [['bubble', 'Bubble Sort'], ['selection', 'Selection Sort'], ['merge', 'Merge Sort'], ['quick', 'Quick Sort'], ['evaluasi', 'Evaluasi Akhir']];
const aktif = location.hash.split('/')[1] ?? 'bubble';
const judul = (TAB.find(t => t[0] === aktif) ?? TAB[0])[1];

mount(
  <AdminShell aktif="admin-bank-soal">
    <small className="crumb">Bank Soal / Bubble Sort</small>
    <div className="atas"><h1>{judul}</h1><a className="btn red kecil" href="#admin-tambah-soal">+ Tambah Soal</a></div>
    <div className="tabs2">{TAB.map(([k, n]) => <a key={k} href={'#admin-bank-soal/' + k} className={'btn' + (k === aktif ? ' red' : '')}>{n}</a>)}</div>
    {[1, 2].map(n => (
      <div key={n} className="card soal">
        <h2>Soal {n} dari 5</h2><p>{SOAL}</p><div className="dark" />
      </div>
    ))}
    <div className="foot"><a className="btn ghost" href="#admin-materi">Kembali</a><a className="btn pink" href="#admin-tambah-soal">Lanjut</a></div>
  </AdminShell>
);
