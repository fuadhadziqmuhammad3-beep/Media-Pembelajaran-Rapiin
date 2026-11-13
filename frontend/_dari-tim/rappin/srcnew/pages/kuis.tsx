import { mount } from '../shared/mount';
import { Lesson, SOAL } from '../shared/Layout';
import './kuis.css';

mount(
  <Lesson now="kuis" prev="#animasi" next="#kuis-selesai">
    {[1, 2].map(n => (
      <div key={n} className="card soal">
        <h2>Soal {n} dari 5</h2>
        <p>{SOAL}</p>
        <div className="dark" />
        <button className="btn red">Cek Jawaban</button>
      </div>
    ))}
  </Lesson>
);
