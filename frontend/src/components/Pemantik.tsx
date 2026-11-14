import { useState } from "react";
import "./Pemantik.css";

interface Props {
  pertanyaan: string | null;
  petunjuk: string | null;
}

/** Kartu "Pertanyaan pemantik" dengan petunjuk yang bisa dibuka. */
export default function Pemantik({ pertanyaan, petunjuk }: Props) {
  const [lihat, setLihat] = useState(false);
  if (!pertanyaan) return null;
  return (
    <div className="card pemantik">
      <h2>Pertanyaan pemantik</h2>
      <p>{pertanyaan}</p>
      {petunjuk && (
        <>
          <button type="button" className="btn" onClick={() => setLihat((v) => !v)}>
            {lihat ? "Sembunyikan Petunjuk" : "Lihat Petunjuk"}
          </button>
          {lihat && <p className="petunjuk">{petunjuk}</p>}
        </>
      )}
    </div>
  );
}
