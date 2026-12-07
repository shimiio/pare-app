// The pear sprite is 24x24 pixels; it is only ever shown at a whole multiple of that size, so
// every sprite pixel covers the same number of screen pixels and the edges stay sharp.
const SPRITE_SIZE = 24;

interface LogoProps {
  scale?: 1 | 2 | 3 | 4;
  className?: string;
}

export default function Logo({ scale = 1, className = "" }: LogoProps) {
  const size = SPRITE_SIZE * scale;

  return (
    <img
      src="/sprites/peeled-24px.png"
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`pixelated shrink-0 select-none ${className}`}
    />
  );
}
