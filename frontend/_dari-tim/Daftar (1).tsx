import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import './Daftar.css';

function Daftar() {
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [sandi, setSandi] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!nama.trim() || !email.trim() || !sandi) {
      setError('Semua kolom wajib diisi.');
      return;
    }
    if (sandi.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      return;
    }

    setError('');
    // TODO: panggil API pendaftaran di sini
    console.log('Daftar:', { nama, email });
  };

  return (
    <div className="container">
      {/* ===== Panel Kiri ===== */}
      <div className="left-panel">
        <div className="left-content">
          <h1>Belajar sorting dengan website interaktif.</h1>
          <p>
            Empat algoritma, animasi langkah demi langkah, kuis kode C, dan soal deret lepas
          </p>
        </div>
        <div className="footer-left">Web Interaktif  2026   ©</div>
      </div>

      {/* ===== Panel Kanan ===== */}
      <div className="right-panel">
        <div className="right-content">
          <div className="card">
            <div className="toggle-buttons">
              <button
                type="button"
                className="toggle-btn"
                onClick={() => {
                  window.location.hash = '#masuk';
                }}
              >
                Masuk
              </button>
              <button type="button" className="toggle-btn active">
                Daftar
              </button>
            </div>

            <h2 className="card-title">Buat akun baru</h2>

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="nama">Nama</label>
                <input
                  id="nama"
                  type="text"
                  className="form-control"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  autoComplete="name"
                />
              </div>

              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  className="form-control"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>

              <div className="form-group">
                <label htmlFor="sandi">Kata Sandi (minimal 6 karakter)</label>
                <input
                  id="sandi"
                  type="password"
                  className="form-control"
                  value={sandi}
                  onChange={(e) => setSandi(e.target.value)}
                  autoComplete="new-password"
                />
              </div>

              {error && <p className="error-text">{error}</p>}

              <button type="submit" className="btn-submit">
                Daftar dan mulai belajar
              </button>
            </form>
          </div>
        </div>

        <div className="footer-right">Pemrograman Internet Pendidikan Ilmu Komputer</div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <Daftar />
  </React.StrictMode>
);
