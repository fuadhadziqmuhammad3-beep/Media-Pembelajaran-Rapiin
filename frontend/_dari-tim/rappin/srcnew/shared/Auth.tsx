import { ReactNode } from 'react';
import './auth.css';

export const Auth = ({ tab, kampus, children }: { tab?: 'masuk' | 'daftar'; kampus?: boolean; children: ReactNode }) => (
  <div className="auth">
    <section className="kiri">
      <h2>Belajar sorting dengan website interaktif.</h2>
      <p>Empat algoritma, animasi langkah demi langkah, kuis kode C, dan soal deret lepas</p>
      <i>Web Interaktif&nbsp; 2026 &nbsp; ©</i>
    </section>
    <section className="kanan">
      <div className="kartu">
        {tab && (
          <div className="tab">
            <a href="#" className={tab === 'masuk' ? 'on' : ''}>Masuk</a>
            <a href="#daftar" className={tab === 'daftar' ? 'on' : ''}>Daftar</a>
          </div>
        )}
        {children}
      </div>
      {kampus && <i className="kampus">Pemrograman Internet Pendidikan Ilmu Komputer</i>}
    </section>
  </div>
);
