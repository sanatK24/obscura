/**
 * Word atlas: every word is rasterised once into a shared sheet. The field,
 * the plates and the WebGL corridor then stamp thousands of words per frame
 * with a single drawImage / one instanced draw call, instead of thousands of
 * DOM nodes or fillText calls.
 */

export interface AtlasEntry {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Atlas {
  canvas: HTMLCanvasElement;
  entries: AtlasEntry[];
  width: number;
  height: number;
  lineHeight: number;
}

export interface AtlasItem {
  text: string;
  color: string;
}

export function buildAtlas(items: AtlasItem[], font: string, size: number, pad = 8, maxWidth = 2048): Atlas {
  const scratch = document.createElement('canvas').getContext('2d')!;
  scratch.font = font;
  const lineHeight = Math.ceil(size * 1.28);

  // pack in rows
  const entries: AtlasEntry[] = [];
  let x = 0;
  let y = 0;
  for (const it of items) {
    const w = Math.ceil(scratch.measureText(it.text).width) + pad * 2;
    if (x + w > maxWidth) {
      x = 0;
      y += lineHeight;
    }
    entries.push({ x, y, w, h: lineHeight });
    x += w;
  }
  const height = nextPow2(y + lineHeight);
  const canvas = document.createElement('canvas');
  canvas.width = maxWidth;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.font = font;
  ctx.textBaseline = 'middle';
  items.forEach((it, i) => {
    const e = entries[i];
    ctx.fillStyle = it.color;
    ctx.fillText(it.text, e.x + pad, e.y + lineHeight / 2 + size * 0.04);
  });
  return { canvas, entries, width: maxWidth, height, lineHeight };
}

function nextPow2(v: number) {
  let p = 1;
  while (p < v) p <<= 1;
  return p;
}
