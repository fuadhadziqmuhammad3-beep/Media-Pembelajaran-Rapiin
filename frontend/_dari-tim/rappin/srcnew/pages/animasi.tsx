import { mount } from '../shared/mount';
import { Lesson, Pemantik, Anim } from '../shared/Layout';
import './animasi.css';

mount(
  <Lesson now="animasi" prev="#materi" next="#kuis">
    <Pemantik />
    <div className="card isi-anim kodec">
      <Anim />
      <div><h2>Kode C</h2><div className="grey kode" /></div>
    </div>
  </Lesson>
);
