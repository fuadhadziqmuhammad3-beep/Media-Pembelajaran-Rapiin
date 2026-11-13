import { FormEvent } from 'react';
import { mount } from '../shared/mount';
import { Auth } from '../shared/Auth';
import './Daftar.css';

const Daftar = () => {
  const kirim = (e: FormEvent) => { e.preventDefault(); /* TODO: sambungkan ke API register */ };
  return (
    <Auth tab="daftar" kampus>
      <form onSubmit={kirim}>
        <h3>Buat akun baru</h3>
        <label>Nama</label><input type="text" />
        <label>Email</label><input type="email" />
        <label>Kata Sandi (minimal 6 karakter)</label><input type="password" minLength={6} />
        <button className="utama">Daftar dan mulai belajar</button>
      </form>
    </Auth>
  );
};
mount(<Daftar />);
