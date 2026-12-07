import { cn } from "#lib/utils";

// The pear losing its peel: a strip of seven 24x24 frames played by CSS (.pear-* in index.css).
// Like Logo, it is only shown at whole multiples of the sprite size.
const FRAME_SIZE = 24;

interface PearAnimationProps {
  // loop: peels and unpeels without a break, for loading
  // calm: the same with long rests, to sit next to text
  // once: peels and stays peeled
  play: "loop" | "calm" | "once";
  scale?: 1 | 2 | 3 | 4;
  className?: string;
}

export default function PearAnimation({ play, scale = 2, className }: PearAnimationProps) {
  const size = FRAME_SIZE * scale;

  return (
    <div
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={cn("pear-strip pixelated shrink-0", `pear-${play}`, className)}
    />
  );
}
