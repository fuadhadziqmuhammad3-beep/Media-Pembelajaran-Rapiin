import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import "./KonfirmasiKeluar.css";

/** Jendela peringatan sebelum keluar: memberi tahu bahwa pengguna akan dibawa ke halaman masuk. */
export default function KonfirmasiKeluar({ onYa, onBatal }: { onYa: () => void; onBatal: () => void }) {
  // Esc = batal, supaya mudah ditutup dari keyboard.
  useEffect(() => {
    const tekan = (e: KeyboardEvent) => { if (e.key === "Escape") onBatal(); };
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, [onBatal]);

  return (
    <div className="kk-latar" onClick={onBatal}>
      <div className="kk-kotak" role="alertdialog" aria-modal="true" aria-labelledby="kk-judul" onClick={(e) => e.stopPropagation()}>
        <h2 id="kk-judul"><TriangleAlert size={22} />Keluar dari akun?</h2>
        <p>Kamu akan keluar dan dibawa kembali ke halaman masuk. Untuk melanjutkan belajar, kamu perlu masuk lagi.</p>
        <div className="kk-aksi">
          <button type="button" className="btn red" onClick={onYa} autoFocus>Ya, keluar</button>
          <button type="button" className="btn" onClick={onBatal}>Batal</button>
        </div>
      </div>
    </div>
  );
}
