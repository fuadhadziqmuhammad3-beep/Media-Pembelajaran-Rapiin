import { useEffect, useState } from "react";
import type { StatusMaskot } from "./useMaskotKuis";
import "./MaskotKuis.css";
import benar1 from "../assets/maskot/maskot-benar-1.png";
import benar2 from "../assets/maskot/maskot-benar-2.png";
import maskotSalah from "../assets/maskot/maskot-salah.png";
import maskotGagal from "../assets/maskot/maskot-gagal.png";

const frameBenar = [benar1, benar2];

const TEKS = {
  benar: "Hebat, jawabanmu benar!",
  salah: "Ups, coba lagi ya!",
  gagal: "Kesempatan habis. Cek pembahasan ya!",
} as const;

interface Props {
  status: StatusMaskot;
  pemicu: number;
}

export default function MaskotKuis({ status, pemicu }: Props) {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (status !== "benar") return;
    const t = setInterval(() => setFrame((f) => (f + 1) % 2), 400);
    return () => clearInterval(t);
  }, [status, pemicu]);

  if (!status) return null;

  const gambar = status === "benar" ? frameBenar[frame] : status === "salah" ? maskotSalah : maskotGagal;

  return (
    <div className="maskot-kuis" aria-live="polite">
      <img key={pemicu} className={`maskot-kuis__img maskot-kuis__img--${status}`} src={gambar} alt={TEKS[status]} />
      <p className="maskot-kuis__teks">{TEKS[status]}</p>
    </div>
  );
}