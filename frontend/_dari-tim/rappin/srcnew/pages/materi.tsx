import { mount } from '../shared/mount';
import { Lesson, Pemantik } from '../shared/Layout';
import './materi.css';

mount(<Lesson now="materi" prev="#beranda" next="#animasi"><Pemantik /><div className="card isi-materi" /></Lesson>);
