import { FormEvent } from 'react';
import { mount } from '../shared/mount';
import { AdminShell } from '../shared/Layout';
import './admin-tambah-soal.css';

const Form = () => {
  const simpan = (e: FormEvent) => { e.preventDefault(); /* TODO: API simpan soal */ };
  return (
    <AdminShell aktif="admin-bank-soal">
      <h1 style={{ marginTop: 20 }}>Tambah Soal</h1>
      <p className="sub" style={{ marginTop: -14 }}>Kelola materi pembelajaran</p>
      <form className="form" onSubmit={simpan}>
        <label>Pertanyaan atau Perintah</label><textarea rows={4} />
        <small>Boleh memakai teks **tebal**</small>
        <label>Kode C dengan bagian kosong</label><textarea rows={6} />
        <div className="baris2"><small>Tulis @1@. @2@. dan seterusnya di tempat jawaban (maksimal 9, berurutan)</small><button type="button" className="btn">Sisipkan Isian Berikutnya</button></div>
        <small>Belum ada isian soal</small>
        <textarea rows={3} style={{ marginTop: 50 }} />
        <small>Ditampilkan ke siswa setelah menjawab.</small>
        <label style={{ marginTop: 30 }}>Pratinjau</label>
        <small>Pratinjau muncul setelah kamu mengisi soal.</small>
        <div className="aksi4"><button className="btn pink" style={{ boxShadow: 'none' }}>Simpan Soal</button><a className="btn" href="#admin-bank-soal" style={{ boxShadow: 'none' }}>Batal</a></div>
      </form>
    </AdminShell>
  );
};
mount(<Form />);
