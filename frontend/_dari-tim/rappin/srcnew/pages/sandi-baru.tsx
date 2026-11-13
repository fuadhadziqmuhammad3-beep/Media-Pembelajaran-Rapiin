import { FormEvent, useState } from 'react';
import { AlertCircle, Eye } from 'lucide-react';
import { mount } from '../shared/mount';
import { Auth } from '../shared/Auth';
import './sandi-baru.css';

const Baru = () => {
  const [baru, setBaru] = useState('');
  const [konfirmasi, setKonfirmasi] = useState('');
  const [lihat, setLihat] = useState([false, false]);
  const toggle = (i: number) => setLihat(lihat.map((v, j) => (j === i ? !v : v)));
  const kirim = (e: FormEvent) => { e.preventDefault(); /* TODO: API simpan kata sandi baru */ };
  return (
    <Auth>
      <form onSubmit={kirim}>
        <h3>Kata Sandi Baru</h3>
        <small>Silahkan buat kata sandi baru untuk akunmu.</small>
        <label>Kata Sandi Baru</label>
        <div className="isi"><input type={lihat[0] ? 'text' : 'password'} value={baru} onChange={e => setBaru(e.target.value)} /><Eye className="mata" onClick={() => toggle(0)} /></div>
        {baru.length > 0 && baru.length < 6 && <div className="info"><AlertCircle size={18} />Panjang kata sandi minimal 6 karakter</div>}
        <label>Konfirmasi Kata Sandi</label>
        <div className="isi"><input type={lihat[1] ? 'text' : 'password'} value={konfirmasi} onChange={e => setKonfirmasi(e.target.value)} /><Eye className="mata" onClick={() => toggle(1)} /></div>
        <button className="utama">Simpan Kata Sandi Baru</button>
      </form>
    </Auth>
  );
};
mount(<Baru />);
