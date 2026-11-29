/** The OBSCURA typographic system. Canvas and WebGL read the same tokens as CSS. */

export const COLORS = {
  ink: '#0b0b0a',
  paper: '#ece6db',
  grey: '#8f8a80',
  dim: '#4a4741',
  accent: '#ff5b2e',
};

export const FONTS = {
  display: '"Anybody", "Arial Narrow", "Helvetica Neue", Arial, sans-serif',
  serif: '"Instrument Serif", "Times New Roman", Georgia, serif',
  mono: '"JetBrains Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
};

/** wait for the webfonts the canvases need, but never longer than `timeout` */
export async function fontsReady(timeout = 2600): Promise<boolean> {
  if (!('fonts' in document)) return false;
  const loads = Promise.all([
    document.fonts.load(`700 44px ${FONTS.mono}`),
    document.fonts.load(`800 96px ${FONTS.display}`),
    document.fonts.load(`400 40px ${FONTS.serif}`),
  ])
    .then(() => true)
    .catch(() => false);
  const timer = new Promise<boolean>((r) => setTimeout(() => r(false), timeout));
  return Promise.race([loads, timer]);
}

let measureCtx: CanvasRenderingContext2D | null = null;

/** measure glyph advances without touching the DOM layout */
export function measureLetters(word: string, px: number, weight = 800) {
  if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
  const ctx = measureCtx!;
  ctx.font = `${weight} ${px}px ${FONTS.display}`;
  const widths: number[] = [];
  let total = 0;
  for (const ch of word) {
    const w = ch === ' ' ? px * 0.32 : ctx.measureText(ch).width;
    widths.push(w);
    total += w;
  }
  const centers: number[] = [];
  let acc = -total / 2;
  for (const w of widths) {
    centers.push(acc + w / 2);
    acc += w;
  }
  return { centers, widths, total };
}
