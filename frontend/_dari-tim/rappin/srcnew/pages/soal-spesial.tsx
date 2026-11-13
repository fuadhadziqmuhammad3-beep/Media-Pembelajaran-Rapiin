import { mount } from '../shared/mount';
import { Lesson } from '../shared/Layout';
import './soal-spesial.css';

mount(
  <Lesson now="soal-spesial" prev="#kuis-selesai" next="#pembahasan">
    <div className="card"><h2 style={{ fontSize: 24 }}>Petunjuk pengerjaan</h2><p>Jadii</p></div>
    <div className="card kodec isi-spesial">
      <div className="panel">
        <div className="tiles">{[0, 1, 2, 3, 4].map(i => <b key={i}>50</b>)}</div>
        <div className="msg"><b>Salah woe!</b><span>Disini tuh harusnya gini gini gini</span></div>
        <div className="aksi2"><button className="btn">Tidak Perlu Ditukar</button><button className="btn" style={{ fontSize: 9 }}>Petunjuk (Penguurangan Poin)</button></div>
      </div>
      <div><h2>Kode C</h2><div className="dark kode" /></div>
    </div>
  </Lesson>
);
