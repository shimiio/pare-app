import { useEffect, useRef } from "react";

// Every background pixel is this many CSS pixels wide
const CELL = 8;
// Slow drift; a low frame rate also suits the pixel look and costs almost nothing
const FPS = 10;

// Light levels per glow, from darkest to brightest, all close to the canvas color so text on
// top stays readable. Green comes from the pear, cream from the peel.
const GREEN = ["#13110d", "#181a10", "#1d2513", "#243017", "#2d3d1a"];
const CREAM = ["#13110d", "#1b1912", "#232016", "#2c281c", "#363022"];

// 4x4 ordered (Bayer) dither: in-between light levels become a fixed pattern of dots,
// the way old pixel art drew gradients with only a few colors
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

interface Glow {
  hue: "green" | "cream";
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
  { hue: "green", x: 0.25, y: 0.3, ax: 0.18, ay: 0.12, period: 90, phase: 0, radius: 0.33 },
  { hue: "green", x: 0.7, y: 0.85, ax: 0.22, ay: 0.1, period: 120, phase: 2, radius: 0.3 },
  { hue: "cream", x: 0.8, y: 0.35, ax: 0.12, ay: 0.2, period: 105, phase: 4, radius: 0.26 },
  { hue: "cream", x: 0.35, y: 0.95, ax: 0.2, ay: 0.08, period: 140, phase: 1, radius: 0.2 },
];

const toRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const GREEN_RGB = GREEN.map(toRgb);
const CREAM_RGB = CREAM.map(toRgb);

// The app background: a few soft glows drifting over the dark canvas, drawn at a low
// resolution and scaled up without smoothing, so they move as chunky dithered pixels.
// The canvas is a few dozen pixels across, so redrawing it is cheap even on phones.
export default function PixelBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let image: ImageData;
    let width = 0;
    let height = 0;

    // A whole number of device pixels per cell, so all cells are the same size even at
    // 125% or 150% screen scaling
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const cellDevice = Math.max(1, Math.round(CELL * dpr));
      width = Math.ceil((window.innerWidth * dpr) / cellDevice);
      height = Math.ceil((window.innerHeight * dpr) / cellDevice);
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = `${(width * cellDevice) / dpr}px`;
      canvas.style.height = `${(height * cellDevice) / dpr}px`;
      image = ctx.createImageData(width, height);
    };

    const draw = (seconds: number) => {
      const size = Math.max(width, height);
      const glows = GLOWS.map((g) => {
        const t = (seconds / g.period) * Math.PI * 2 + g.phase;
        return {
          green: g.hue === "green",
          cx: (g.x + g.ax * Math.sin(t)) * width,
          cy: (g.y + g.ay * Math.sin(t * 0.7 + 1)) * height,
          r2: (g.radius * size) ** 2,
        };
      });

      const data = image.data;
      const levels = GREEN.length - 1;

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          let green = 0;
          let cream = 0;
          for (const g of glows) {
            const dx = x - g.cx;
            const dy = y - g.cy;
            const light = Math.exp(-(dx * dx + dy * dy) / g.r2);
            if (g.green) green += light;
            else cream += light;
          }

          const threshold = BAYER[(y & 3) * 4 + (x & 3)];
          const useGreen = green >= cream;
          const light = Math.min(1, useGreen ? green : cream) * levels;
          const level = Math.min(levels, Math.floor(light + threshold));
          const [r, gr, b] = (useGreen ? GREEN_RGB : CREAM_RGB)[level];

          const i = (y * width + x) * 4;
          data[i] = r;
          data[i + 1] = gr;
          data[i + 2] = b;
          data[i + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);
    };

    resize();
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
      resize();
      if (still.matches) draw(0);
      else frame = requestAnimationFrame(tick);
    };

    restart();
    window.addEventListener("resize", restart);
    still.addEventListener("change", restart);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", restart);
      still.removeEventListener("change", restart);
    };
  }, []);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-canvas" aria-hidden="true">
      <canvas ref={canvasRef} className="pixelated block" />
    </div>
  );
}
