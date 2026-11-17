import { useEffect, useState } from "react";
import "./AnimasiSortingMini.css";

interface Box {
  id: number;
  v: number;
}

// Bikin 5 kotak dengan angka acak antara 1-30, id tetap dari 0..4.
function kotakAcak(n = 5): Box[] {
  return Array.from({ length: n }, (_, id) => ({
    id,
    v: 1 + Math.floor(Math.random() * 30),
  }));
}

// Lebar satu kotak + jaraknya, dipakai untuk menghitung posisi geser.
const SLOT = 48;

export default function AnimasiSortingMini() {
  const [boxes, setBoxes] = useState<Box[]>(() => kotakAcak());

  useEffect(() => {
    // "i" ini menandai pasangan kotak yang sedang dibandingkan sekarang
    // (seperti variabel j di bubble sort). Disimpan di luar useState
    // supaya tidak memicu render ulang sendiri, cukup diubah pelan-pelan.
    let i = 0;

    const timer = setInterval(() => {
      setBoxes((prev) => {
        // Kalau sudah sampai ujung array, berarti satu putaran selesai:
        // acak ulang semua angka dan mulai dari awal lagi (animasi berulang terus).
        if (i >= prev.length - 1) {
          i = 0;
          return kotakAcak(prev.length);
        }
        const next = [...prev];
        // Kalau kotak kiri lebih besar dari kotak kanan, tukar posisinya
        // (ini intinya bubble sort: cuma menukar dua kotak yang bersebelahan).
        if (next[i].v > next[i + 1].v) {
          [next[i], next[i + 1]] = [next[i + 1], next[i]];
        }
        i++;
        return next;
      });
    }, 650); // ganti angka ini untuk mempercepat/memperlambat animasi

    return () => clearInterval(timer);
  }, []);

  return (
    <div
      className="mini-sort"
      style={{ width: boxes.length * SLOT }}
      aria-hidden="true" // dekoratif saja, tidak perlu dibacakan screen reader
    >
      {boxes.map((box, posisi) => (
        <span
          key={box.id} // key = id tetap, bukan posisi, supaya geserannya mulus
          className="mini-sort-box"
          style={{ transform: `translateX(${posisi * SLOT}px)` }}
        >
          {box.v}
        </span>
      ))}
    </div>
  );
}