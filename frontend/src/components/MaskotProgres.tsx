import p1 from "../assets/maskot/progres-1.png";
import p2 from "../assets/maskot/progres-2.png";
import p3 from "../assets/maskot/progres-3.png";
import p4 from "../assets/maskot/progres-4.png";
import p5 from "../assets/maskot/progres-5.png";
import p6 from "../assets/maskot/progres-6.png";

const DAFTAR = [p1, p2, p3, p4, p5, p6];

/** 0-19 -> 0, 20-39 -> 1, 40-59 -> 2, 60-79 -> 3, 80-99 -> 4, 100 -> 5 */
export function indeksMaskot(persen: number): number {
  const p = Math.max(0, Math.min(100, Math.round(persen)));
  return p >= 100 ? 5 : Math.min(4, Math.floor(p / 20));
}

export default function MaskotProgres({ persen, ukuran = 120 }: { persen: number; ukuran?: number }) {
  return (
    <img
      className="maskot-progres"
      src={DAFTAR[indeksMaskot(persen)]}
      width={ukuran}
      alt={`Maskot progres belajar ${Math.round(persen)} persen`}
    />
  );
}