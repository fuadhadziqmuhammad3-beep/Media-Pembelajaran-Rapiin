import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import AxolotlAnim from "./AxolotlAnim";
import "./KerangkaAuth.css";

interface Props {
  tab?: "masuk" | "daftar";
  kampus?: boolean;
  /** Kelas pembungkus khusus halaman, dipakai CSS halaman supaya tidak bentrok. */
  kelas?: string;
  children: ReactNode;
}

export default function KerangkaAuth({ tab, kampus, kelas = "", children }: Props) {
  return (
    <div className={`auth ${kelas}`}>
      <section className="kiri">
        <h2>Belajar sorting dengan website interaktif.</h2>
        <p>Empat algoritma, animasi langkah demi langkah, kuis kode C, dan soal deret lepas</p>
        <AxolotlAnim />
        <i>Web Interaktif&nbsp; 2026 &nbsp; ©</i>
      </section>
      <section className="kanan">
        <div className="kartu">
          {tab && (
            <div className={`tab ${tab}`}>
              <span className="tab-pill" aria-hidden="true" />
              <Link to="/masuk" className={tab === "masuk" ? "on" : ""}>Masuk</Link>
              <Link to="/daftar" className={tab === "daftar" ? "on" : ""}>Daftar</Link>
            </div>
          )}
          {children}
        </div>
        {kampus && <i className="kampus">Pemrograman Internet Pendidikan Ilmu Komputer</i>}
      </section>
    </div>
  );
}