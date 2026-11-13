import { mount } from '../shared/mount';
import { StudentShell, Anim } from '../shared/Layout';
import './pembahasan.css';

const TAB = ['Bubble Sort', 'Selection Sort', 'Merge Sort', 'Quick Sort', 'Evaluasi Akhir'];
const HASIL: [number, 'Salah' | 'Benar'][] = [[1, 'Salah'], [3, 'Benar'], [4, 'Benar'], [5, 'Benar']];

mount(
  <StudentShell aktif="pembahasan">
    <small className="crumb">Beranda / Bubble Sort</small>
    <h1>Pembahasan</h1>
    <div className="tabs">{TAB.map(t => <button key={t} className="btn">{t}</button>)}</div>
    <h2 style={{ fontSize: 22 }}>Kuis Bubble Sort</h2>
    {HASIL.map(([n, h]) => (
      <div key={n} className="card soal-bahas">
        <div><span className="no">Soal {n}</span> <span className={'status ' + h}>{h}</span></div>
        <p>Lengkapi batas pengulangan terluar. Untuk n elemen, berapa pass maksimum yang dibutuhkan?</p>
        <div className="dark" />
        <div className="bahas">Setiap pass menempatkan satu elemen terbesar di posisi akhirnya. Setelah n − 1 pass, satu elemen yang tersisa otomatis sudah berada di tempatnya.</div>
      </div>
    ))}
    <h2 style={{ fontSize: 22 }}>Soal Animasi</h2>
    <div className="card kodec">
      <Anim />
      <div className="card kode-prog">Kode<br />Program</div>
    </div>
    <div className="foot"><a className="btn ghost" href="#soal-spesial">Kembali</a><a className="btn pink" href="#beranda">Lanjut</a></div>
  </StudentShell>
);
