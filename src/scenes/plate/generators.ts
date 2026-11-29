import type { Work } from '../../data/content';
import { hash2, noise2 } from '../../utils/math';

/**
 * The four plates are not stock photographs: each is computed from the
 * physics its instrument studies, then printed like silver gelatin —
 * warm monochrome, grain, vignette.
 */
const cache = new Map<string, HTMLCanvasElement>();

export function plateImage(kind: Work['generator'], w = 420, h = 540): HTMLCanvasElement {
  const key = `${kind}:${w}x${h}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h;
      let b = 0;
      switch (kind) {
        case 'caustic': b = caustic(u, v); break;
        case 'chladni': b = chladni(u, v, x, y); break;
        case 'interference': b = interference(u, v); break;
        case 'sun': b = solargraph(u, v); break;
      }
      // print: vignette, grain, warm silver tone
      const vx = u - 0.5, vy = v - 0.5;
      b *= 1 - (vx * vx + vy * vy) * 1.5;
      b += (hash2(x * 1.7, y * 2.3) - 0.5) * 0.09;
      b = Math.max(0, Math.min(1, b));
      const t = Math.pow(b, 0.92);
      const i = (y * w + x) * 4;
      d[i] = 12 + t * 224;
      d[i + 1] = 11 + t * 214;
      d[i + 2] = 10 + t * 196;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  cache.set(key, c);
  return c;
}

/** HELIOGRAPH — afternoon light through a window, refracted by old glass */
function caustic(u: number, v: number) {
  let x = u * 5.5, y = v * 7;
  x += 0.55 * Math.sin(y * 1.3 + 0.4);
  y += 0.55 * Math.sin(x * 1.1 + 1.2);
  let c = 0;
  for (let k = 0; k < 4; k++) {
    const s = Math.sin(x * (1.2 + k * 0.37) + Math.sin(y * (0.9 + k * 0.29) + k) * 1.9 + k * 2.1);
    c += Math.pow(0.5 + 0.5 * s, 14);
  }
  // the window: a skewed bright parallelogram with soft edges
  const wx = u - 0.18 - v * 0.22, wy = v - 0.12;
  const win = smooth(0, 0.08, wx) * smooth(0.62, 0.52, wx) * smooth(0, 0.08, wy) * smooth(0.82, 0.7, wy);
  const mullion = 1 - 0.85 * Math.exp(-Math.pow((wx - 0.29) * 60, 2)) - 0.85 * Math.exp(-Math.pow((wy - 0.4) * 60, 2));
  return 0.06 + win * mullion * (0.28 + c * 0.75) + noise2(u * 3, v * 3) * 0.05;
}

/** LITHOPHONE — sand gathers on the nodal lines of a vibrating plate */
function chladni(u: number, v: number, x: number, y: number) {
  const n = 3, m = 7;
  const px = u * 2 - 1, py = (v * 2 - 1) * 1.15;
  const f = Math.cos(n * Math.PI * px) * Math.cos(m * Math.PI * py) - Math.cos(m * Math.PI * px) * Math.cos(n * Math.PI * py);
  const sand = Math.exp(-Math.abs(f) * 9) * (hash2(x, y) > 0.35 ? 1 : 0.25);
  const plate = 0.1 + 0.06 * noise2(u * 9, v * 9);
  const edge = Math.abs(px) > 0.92 || Math.abs(py) > 1.06 ? 0.02 : 1;
  return (plate + sand * 0.85) * edge;
}

/** TWO SLITS — fringes under a single-slit envelope */
function interference(u: number, v: number) {
  const x = (u - 0.5) * 2;
  const k = 26;
  const fringes = Math.pow(Math.cos(k * x), 2);
  const a = x * 6.5 + 1e-4;
  const env = Math.pow(Math.sin(a) / a, 2);
  const beam = Math.exp(-Math.pow((v - 0.5) * 2.6, 2));
  const bloom = Math.exp(-(x * x) * 3) * 0.12;
  return 0.04 + fringes * env * beam * 1.05 + bloom * beam;
}

/** SOLAR ARCHIVE — a solargraph: one arc per day, a year in one frame */
function solargraph(u: number, v: number) {
  let b = 0.05 + (1 - v) * 0.05;
  const x = u - 0.5;
  for (let dIdx = 0; dIdx < 46; dIdx++) {
    const season = Math.sin((dIdx / 46) * Math.PI);
    const y0 = 0.68 - season * 0.42;
    const arc = y0 + x * x * (1.25 - season * 0.5);
    const cloudy = hash2(dIdx, 3.1) < 0.28 ? 0.25 : 1;
    b += Math.exp(-Math.pow((v - arc) * 260, 2)) * 0.5 * cloudy;
  }
  // horizon
  if (v > 0.78) b = 0.03 + noise2(u * 40, v * 6) * 0.08 * (v - 0.78) * 6;
  return b;
}

function smooth(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
