import { FormEvent, useState } from 'react';
import { mount } from '../shared/mount';
import { Auth } from '../shared/Auth';
import './sign-in.css';

const Masuk = () => {
  const [salah, setSalah] = useState(false);
  const kirim = (e: FormEvent) => {
    e.preventDefault();
    // TODO: sambungkan ke API login; jika berhasil -> location.hash = '#beranda'
    setSalah(true);
  };
  return (
    <Auth tab="masuk">
      <form onSubmit={kirim}>
        <h3>Masuk ke Akunmu</h3>
        <small>Progres belajarmu tersimpan di akun ini</small>
        <label>Email</label><input type="email" />
        <label>Kata Sandi</label><input type="password" className={salah ? 'salah' : ''} />
        {salah && <p className="err">Sandi salah, coba lagi atau reset sandi.</p>}
        <button className="utama">Masuk</button>
        <a className="tautan" href="#lupa-sandi">Lupa kata sandi?</a>
      </form>
    </Auth>
  );
};
mount(<Masuk />);
