import { useEffect, useState } from "react";

const TOTAL_FRAME = 7;
const frames = Array.from(
  { length: TOTAL_FRAME },
  (_, i) => `/axolotl/axolotl-${i + 1}.png`
);

const FRAME_DURATION_MS = 120;

interface AxolotlAnimProps {
  size?: number;
}

export default function AxolotlAnim({ size }: AxolotlAnimProps) {
  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % TOTAL_FRAME);
    }, FRAME_DURATION_MS);

    return () => clearInterval(timer);
  }, []);

  return (
    <img
      src={frames[frameIndex]}
      alt="Maskot axolotl sedang membaca buku"
      className="axolotl-anim"
      style={size ? { width: size, height: size } : undefined}
    />
  );
}