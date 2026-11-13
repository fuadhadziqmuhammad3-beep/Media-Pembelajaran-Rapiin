import { mount } from '../shared/mount';
import { Lesson } from '../shared/Layout';
import './soal-spesial-merge.css';

mount(
  <Lesson now="soal-spesial" title="Merge Sort" prev="#soal-spesial" next="#pembahasan">
    <div className="card"><h2 style={{ fontSize: 24 }}>Petunjuk pengerjaan</h2><p>Jadii</p></div>
    <div className="card kodec isi-merge">
      <div className="panel">
        <input className="inp" defaultValue="5, 1, 3, 12, 10" />
        <div className="baris"><small>Bagian Kiri (L)</small><div className="tiles">{[5, 1].map(n => <b key={n}>{n}</b>)}</div></div>
        <div className="baris"><small>Bagian Kiri (L)</small><div className="tiles">{[3, 12, 10].map(n => <b key={n}>{n}</b>)}</div></div>
        <div className="baris"><small>Hasil gabungan</small><div className="slot">{[0, 1, 2, 3, 4].map(i => <i key={i} className={i === 0 ? 'isi' : ''} />)}</div></div>
        <div className="msg"><b>Salah woe!</b><span>Disini tuh harusnya gini gini gini</span></div>
        <button className="btn" style={{ fontSize: 9, alignSelf: 'flex-start' }}>Petunjuk (Penguurangan Poin)</button>
      </div>
      <div><h2>Kode C</h2><div className="dark kode" /></div>
    </div>
  </Lesson>
);
