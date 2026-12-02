import { useEffect, useRef } from "react";

// Every background pixel is this many CSS pixels wide
const CELL = 8;
// Very slow drift; a low frame rate also suits the pixel look and costs almost nothing
const FPS = 8;

// Light levels per glow, from darkest to brightest, all close to the canvas color so text on
// top stays readable. Mostly the warm brown of the stem, with a little pear green and peel
// cream; green is kept dimmest so the green buttons still stand out.
const HUES = {
  brown: ["#13110d", "#19150f", "#201a11", "#282014", "#302617"],
  green: ["#13110d", "#171810", "#1b2012", "#202815"],
  cream: ["#13110d", "#1a1812", "#211e16", "#29251b"],
};
type Hue = keyof typeof HUES;

// 4x4 ordered (Bayer) dither: in-between light levels become a fixed pattern of dots,
// the way old pixel art drew gradients with only a few colors
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

interface Glow {
  hue: Hue;
  // Path: center +- amplitude, as fractions of the screen; period in seconds
  x: number;
  y: number;
  ax: number;
  ay: number;
  period: number;
  phase: number;
  radius: number; // fraction of the screen's larger side
}

const GLOWS: Glow[] = [
  { hue: "brown", x: 0.25, y: 0.3, ax: 0.18, ay: 0.12, period: 220, phase: 0, radius: 0.36 },
  { hue: "brown", x: 0.75, y: 0.8, ax: 0.2, ay: 0.12, period: 260, phase: 3, radius: 0.34 },
  { hue: "green", x: 0.65, y: 0.25, ax: 0.2, ay: 0.12, period: 240, phase: 2, radius: 0.28 },
  { hue: "cream", x: 0.3, y: 0.9, ax: 0.18, ay: 0.08, period: 300, phase: 1, radius: 0.22 },
];

const toRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const HUE_RGB = Object.fromEntries(
  Object.entries(HUES).map(([hue, levels]) => [hue, levels.map(toRgb)]),
) as Record<Hue, number[][]>;
const HUE_NAMES = Object.keys(HUES) as Hue[];

// The app background: a few soft glows drifting over the dark canvas, drawn at a low
// resolution and scaled up without smoothing, so they move as chunky dithered pixels.
// The canvas is a few dozen pixels across, so redrawing it is cheap even on phones.
export default function PixelBackground() {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!box || !canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let image: ImageData;
    let width = 0;
    let height = 0;

    // Sized from the box, which is as tall as the screen with the browser's toolbars hidden
    // (100lvh), not from window.innerHeight. Phone browsers change innerHeight every time
    // their bottom bar slides in or out; following it made the background blink (a resized
    // canvas is blank until the next frame), jump (the glows sit at fractions of the
    // height) and come up short at the bottom while the bar was moving away.
    // A whole number of device pixels per cell keeps all cells the same size even at 125%
    // or 150% screen scaling. Returns whether anything changed.
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const cellDevice = Math.max(1, Math.round(CELL * dpr));
      const { width: boxWidth, height: boxHeight } = box.getBoundingClientRect();
      const nextWidth = Math.ceil((boxWidth * dpr) / cellDevice);
      const nextHeight = Math.ceil((boxHeight * dpr) / cellDevice);
      if (nextWidth === width && nextHeight === height) return false;
      width = nextWidth;
      height = nextHeight;
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = `${(width * cellDevice) / dpr}px`;
      canvas.style.height = `${(height * cellDevice) / dpr}px`;
      image = ctx.createImageData(width, height);
      return true;
    };

    const draw = (seconds: number) => {
      const size = Math.max(width, height);
      const glows = GLOWS.map((g) => {
        const t = (seconds / g.period) * Math.PI * 2 + g.phase;
        return {
          hue: g.hue,
          cx: (g.x + g.ax * Math.sin(t)) * width,
          cy: (g.y + g.ay * Math.sin(t * 0.7 + 1)) * height,
          r2: (g.radius * size) ** 2,
        };
      });

      const data = image.data;
      const light: Record<Hue, number> = { brown: 0, green: 0, cream: 0 };

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          light.brown = light.green = light.cream = 0;
          for (const g of glows) {
            const dx = x - g.cx;
            const dy = y - g.cy;
            light[g.hue] += Math.exp(-(dx * dx + dy * dy) / g.r2);
          }

          // Each pixel takes the color of the strongest glow over it
          let hue: Hue = "brown";
          for (const name of HUE_NAMES) if (light[name] > light[hue]) hue = name;

          const ramp = HUE_RGB[hue];
          const top = ramp.length - 1;
          const threshold = BAYER[(y & 3) * 4 + (x & 3)];
          const level = Math.min(top, Math.floor(Math.min(1, light[hue]) * top + threshold));
          const [r, gr, b] = ramp[level];

          const i = (y * width + x) * 4;
          data[i] = r;
          data[i + 1] = gr;
          data[i + 2] = b;
          data[i + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);
    };

    const start = performance.now();
    let frame = 0;
    let last = 0;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 1000 / FPS) return;
      last = now;
      draw((now - start) / 1000);
    };

    const restart = () => {
      cancelAnimationFrame(frame);
      // Draw right away: resizing a canvas clears it, and waiting for the next 8 fps
      // frame would show the bare page color in between
      draw(still.matches ? 0 : (performance.now() - start) / 1000);
      if (!still.matches) frame = requestAnimationFrame(tick);
    };

    resize();
    restart();
    // Only a real size change redraws: rotating the phone, resizing the desktop window
    const observer = new ResizeObserver(() => {
      if (resize()) restart();
    });
    observer.observe(box);
    still.addEventListener("change", restart);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      still.removeEventListener("change", restart);
    };
  }, []);

  return (
    <div
      ref={boxRef}
      className="fixed inset-x-0 top-0 h-lvh -z-10 overflow-hidden bg-canvas"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="pixelated block" />
    </div>
  );
}
