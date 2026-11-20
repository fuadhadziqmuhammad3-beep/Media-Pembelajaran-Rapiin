import { useLayoutEffect, useState } from "react";
import type { RefObject } from "react";

export interface PosisiPill { x: number; y: number; w: number; h: number; siap: boolean; anim: boolean }

/** Mengukur link aktif (a.on) di dalam wadah, supaya pill bisa dipindah ke sana. */
export function usePillAktif(ref: RefObject<HTMLElement | null>, kunci: string, tunggu: unknown[] = []) {
  const [pos, setPos] = useState<PosisiPill>({ x: 0, y: 0, w: 0, h: 0, siap: false, anim: false });

  useLayoutEffect(() => {
    const ukur = () => {
      const el = ref.current?.querySelector<HTMLElement>("a.on");
      if (!el) return setPos((p) => ({ ...p, siap: false }));
      // anim baru aktif setelah pengukuran pertama, supaya pill tidak meluncur dari pojok kiri atas
      setPos((p) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight, siap: true, anim: p.siap }));
    };
    ukur();
    window.addEventListener("resize", ukur);
    return () => window.removeEventListener("resize", ukur);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, kunci, ...tunggu]);

  return pos;
}