import { FormEvent, useState } from 'react';
import { AlertCircle, Send } from 'lucide-react';
import { mount } from '../shared/mount';
import { Auth } from '../shared/Auth';
import './lupa-sandi.css';

const Lupa = () => {
  const [terkirim, setTerkirim] = useState(false);
  const kirim = (e: FormEvent) => { e.preventDefault(); /* TODO: API kirim tautan reset */ setTerkirim(true); };
  return (
    <Auth>
      <form onSubmit={kirim}>
        <h3>Lupa Kata Sandi?</h3>
        <small>Masukkan email terdaftar milikmu. Kami mengirim tautan khusus untuk mengatur ulang kata sandi</small>
        <label>Email Akun</label><input type="email" />
        {terkirim && <div className="info"><AlertCircle size={18} /><span>Kami mengirim tautan ke emailmu. Klik tautan itu untuk membuat kata sandi baru. Tautan berlaku 30 menit dan hanya bisa dipakai sekali.</span></div>}
        <button className="utama">Kirim Tautan <Send size={22} /></button>
        <a className="tautan" href="#">Kembali ke Halaman Masuk</a>
      </form>
    </Auth>
  );
};
mount(<Lupa />);
