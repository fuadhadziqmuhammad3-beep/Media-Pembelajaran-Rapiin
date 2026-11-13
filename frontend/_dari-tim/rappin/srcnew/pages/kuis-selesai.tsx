import { mount } from '../shared/mount';
import { Lesson } from '../shared/Layout';
import './kuis-selesai.css';

mount(
  <Lesson now="kuis" prev="#kuis" next="#soal-spesial">
    <div className="card selesai">
      <h2>Kuis Selesai</h2>
      <div className="skor"><b>0</b><span>/ 5</span></div>
      <p>Bodo banget si, anak tk aja bisa, belajar lagi sana</p>
      <div className="bar">{[0, 1, 2, 3, 4].map(k => <s key={k} />)}</div>
      <div className="aksi">
        <a className="btn red" href="#soal-spesial">Lanjut soal Animasi</a>
        <a className="btn" href="#pembahasan">Lihat pembahasan</a>
        <a className="btn ghost" href="#kuis" style={{ border: '1px solid var(--pink)' }}>Ulangi kuis</a>
      </div>
    </div>
  </Lesson>
);
