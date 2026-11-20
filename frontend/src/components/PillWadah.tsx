import { useRef } from "react";
import type { ReactNode } from "react";
import { usePillAktif } from "./usePillAktif";

interface Props {
  as?: "nav" | "aside";
  className: string;
  kunci: string;          // biasanya pathname
  tunggu?: unknown[];     // data yang memengaruhi posisi (misalnya daftar materi)
  varian?: "rail";
  children: ReactNode;
}

const PillWadah = ({ as: Tag = "nav", className, kunci, tunggu = [], varian, children }: Props) => {
  const ref = useRef<HTMLElement>(null);
  const p = usePillAktif(ref, kunci, tunggu);
  return (
    <Tag ref={ref} className={className}>
      <span
        aria-hidden="true"
        className={`pill-aktif${varian ? ` ${varian}` : ""}`}
        style={{
          width: p.w,
          height: p.h,
          opacity: p.siap ? 1 : 0,
          transform: `translate3d(var(--pill-geser,0px),calc(${p.y}px + var(--pill-angkat,0px)),0) translateX(${p.x}px)`,
          transition: p.anim ? undefined : "none",
        }}
      />
      {children}
    </Tag>
  );
};

export default PillWadah;