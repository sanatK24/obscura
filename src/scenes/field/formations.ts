import { clamp, smoothstep } from '../../utils/math';

/**
 * Brightness of the typographic eye at a point.
 * u: -1..1 across the eye, v: -1..1 across its height (lid to lid at full open)
 * A: aspect ratio of the eye rectangle. All returned values are 0..1.
 */
export function eyeBrightness(
  u: number,
  v: number,
  A: number,
  open: number,
  pupil: number,
  lookX: number,
  lookY: number,
): number {
  const shape = Math.max(0, 1 - u * u);
  const upper = -shape * 0.94 * open;
  const lower = shape * 0.8 * open;

  if (v < upper || v > lower) {
    // skin: a faint field with the lid crease and the bright rim of the lids
    const crease = Math.abs(v - (-shape * 1.32 * Math.max(open, 0.25) - 0.06));
    let b = 0.035 + Math.max(0, 0.1 - crease * 0.5);
    const edge = Math.min(Math.abs(v - upper), Math.abs(v - lower));
    b += Math.max(0, 1 - edge * (open < 0.3 ? 9 : 14)) * (0.45 + (1 - open) * 0.5) * shape;
    return clamp(b);
  }

  // sclera, darker toward the corners and in the shadow of the upper lid
  const lidShadow = smoothstep(0, 0.42, v - upper);
  let b = (0.62 + 0.38 * Math.pow(shape, 0.4)) * (0.25 + 0.75 * lidShadow);

  const du = (u - lookX) * A;
  const dv = v - lookY;
  const r = Math.sqrt(du * du + dv * dv);
  const IR = 0.66;
  if (r < IR) {
    const ang = Math.atan2(dv, du);
    const fibres = 0.5 + 0.5 * Math.sin(ang * 34 + Math.sin(ang * 7 + r * 6) * 2.2 + r * 11);
    const rn = r / IR;
    // graphic, not photographic: at this resolution contrast is what reads
    b = 0.1 + 0.32 * fibres * rn;
    b *= 1 - smoothstep(0.84, 0.97, rn); // limbal ring: a black outline
    b *= 0.5 + 0.5 * lidShadow;
    if (r < pupil) b = 0;
    else b += 0.75 * Math.exp(-Math.pow((r - pupil) * 11, 2)); // collarette: a bright ring
  }

  // specular highlight (the window of the room, reflected)
  const hx = du + 0.24, hy = dv + 0.26;
  if (hx * hx + hy * hy < 0.011) b = 1;
  return clamp(b);
}

/** Elementary cellular automaton step (rule 110) with periodic edges. */
export function automatonStep(prev: Uint8Array, next: Uint8Array, rule = 110) {
  const n = prev.length;
  for (let i = 0; i < n; i++) {
    const l = prev[(i - 1 + n) % n];
    const c = prev[i];
    const r = prev[(i + 1) % n];
    next[i] = (rule >> ((l << 2) | (c << 1) | r)) & 1;
  }
}

/** seed a generation with the bits of a word, tiled across the row */
export function seedFromWord(row: Uint8Array, word: string) {
  const bits: number[] = [];
  for (const ch of word) {
    const c = ch.charCodeAt(0);
    for (let b = 7; b >= 0; b--) bits.push((c >> b) & 1);
  }
  for (let i = 0; i < row.length; i++) row[i] = bits[i % bits.length];
}
