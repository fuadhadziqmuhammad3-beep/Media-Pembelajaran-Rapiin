import { useState } from 'react';
import { Search } from 'lucide-react';
import { mount } from '../shared/mount';
import { StudentShell } from '../shared/Layout';
import './beranda.css';

const kunci = false; // true = tampilan abu-abu (belum ada progres)
const WARNA = [['p', 'p', 'p', 'r', 'm'], ['m', 'm', 'p', 'r', 'r'], ['m', 'p', 'r', 'r', 'm'], ['p', 'm', 'r', 'm', 'p']];

const Beranda = () => {
  const [f, setF] = useState('Semua');
  return (
    <StudentShell aktif="beranda" home kunci={kunci}>
      <h1>Selamat datang, (nama user)</h1>
      <p className="sub" style={{ marginTop: -14 }}>Mari mempelajari algoritma pengurutan data secara interaktif.</p>
      <div className="hero">
        <div className="card"><small className="sub">Progres Belajar</small><div className="besar">100%</div><span className="chip">16 dari 16 tahap selesai</span><a className="sub lihat" href="#pembahasan">Lihat pembahasan →</a></div>
        <div className="card anim-card">Animasi</div>
      </div>
      <h2 style={{ color: '#000' }}>Materi</h2>
      <div className="filter">
        {['Semua', 'Berjalan', 'Selesai'].map(n => <button key={n} className={f === n ? 'on' : ''} onClick={() => setF(n)}>{n}</button>)}
        <label className="cari"><Search size={14} /><input placeholder="Cari Algoritma" /></label>
      </div>
      <div className="grid2">
        {WARNA.map((w, i) => (
          <a key={i} href="#materi" className="card mat">
            <div className="sq">{w.map((c, j) => <i key={j} className={kunci ? '' : c} />)}</div>
            <h3>Bubble Sort</h3>
            <div className={'bar' + (kunci ? ' gelap' : '')}>{[0, 1, 2, 3].map(k => <s key={k} />)}</div>
            <small className="sub">4 dari 4 materi selesai</small>
          </a>
        ))}
      </div>
      <div className="card akhir"><div><h3>Evaluasi akhir</h3><small className="sub">Semua materi selesai. Saatnya menguji pemahamanmu.</small></div><button className={'btn' + (kunci ? ' abu' : ' pink')}>Mulai Evaluasi</button></div>
    </StudentShell>
  );
};
mount(<Beranda />);
