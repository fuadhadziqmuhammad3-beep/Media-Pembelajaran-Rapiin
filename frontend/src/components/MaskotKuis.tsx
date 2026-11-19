import { useEffect, useState } from "react";
import type { StatusMaskot } from "./useMaskotKuis";
import "./MaskotKuis.css";
import benar1 from "../assets/maskot/maskot-benar-1.png";
import benar2 from "../assets/maskot/maskot-benar-2.png";
import maskotSalah from "../assets/maskot/maskot-salah.png";

const frameBenar = [benar1, benar2];

interface Props {
  status: StatusMaskot;
  pemicu: number;
}

export default function MaskotKuis({ status, pemicu }: Props) {
  const [frame, setFrame] = useState(0);

  // gantian dua pose saat jawaban benar
  useEffect(() => {
    if (status !== "benar") return;
    const t = setInterval(() => setFrame((f) => (f + 1) % 2), 400);
    return () => clearInterval(t);
  }, [status, pemicu]);

  if (!status) return null;
  const benar = status === "benar";

  return (
    <div className="maskot-kuis" aria-live="polite">
      <img
        key={pemicu}
        className={`maskot-kuis__img ${benar ? "maskot-kuis__img--benar" : "maskot-kuis__img--salah"}`}
        src={benar ? frameBenar[frame] : maskotSalah}
        alt={benar ? "Maskot senang karena jawabanmu benar" : "Maskot sedih karena jawabanmu salah"}
      />
      <p className="maskot-kuis__teks">{benar ? "Hebat, jawabanmu benar!" : "Ups, coba lagi ya!"}</p>
    </div>
  );
}