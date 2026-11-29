import { clamp, easeInOutCubic, easeInCubic, easeOutCubic, lerp } from '../utils/math';

/**
 * TYPOGRAPHIC SCROLL ENGINE
 *
 * A chapter word never cuts to the next one. Letters are matched between the
 * two words; shared letters physically travel to their new place, the rest
 * leave into depth and new ones arrive from it. Each transition has its own
 * choreography, chosen to mean something:
 *
 *  spatial  LIGHT → MATTER        light scatters into a structure, then condenses
 *  compress MATTER → SOUND        matter is crushed into a single vibrating line
 *  decode   SOUND → COMPUTATION   shared letters stay, the rest are computed in
 */

export interface Pose {
  x: number; y: number; z: number;
  rx: number; ry: number; rz: number;
  s: number; sy: number; o: number;
  wd: number; wg: number;
  /** glyph scramble 0..1 (decode) */
  scr: number;
}

export interface Letter {
  char: string;
  a: number; // index in source word, -1 if only in target
  b: number; // index in target word, -1 if only in source
}

export interface Layout {
  x: number[];
  /** scale of the word relative to the span font size */
  s: number;
}

export interface StageCtx {
  la: Layout;
  lb: Layout;
  nA: number;
  nB: number;
  S: number; // span font size in px
  vw: number;
  vh: number;
  t: number;
  reduced: boolean;
  bands: Float32Array;
  level: number;
  dock: { x: number[]; y: number; s: number };
}

export const blank = (): Pose => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, sy: 1, o: 1, wd: 100, wg: 800, scr: 0 });

export function copyPose(o: Pose, p: Pose) {
  o.x = p.x; o.y = p.y; o.z = p.z; o.rx = p.rx; o.ry = p.ry; o.rz = p.rz;
  o.s = p.s; o.sy = p.sy; o.o = p.o; o.wd = p.wd; o.wg = p.wg; o.scr = p.scr;
}

export function mixPose(o: Pose, a: Pose, b: Pose, t: number) {
  o.x = lerp(a.x, b.x, t); o.y = lerp(a.y, b.y, t); o.z = lerp(a.z, b.z, t);
  o.rx = lerp(a.rx, b.rx, t); o.ry = lerp(a.ry, b.ry, t); o.rz = lerp(a.rz, b.rz, t);
  o.s = lerp(a.s, b.s, t); o.sy = lerp(a.sy, b.sy, t); o.o = lerp(a.o, b.o, t);
  o.wd = lerp(a.wd, b.wd, t); o.wg = lerp(a.wg, b.wg, t); o.scr = lerp(a.scr, b.scr, t);
}

/** match letters of two words, preferring partners at similar relative positions */
export function matchLetters(from: string, to: string): Letter[] {
  const used = new Array(from.length).fill(false);
  const out: Letter[] = [];
  const mapB: number[] = [];
  for (let k = 0; k < to.length; k++) {
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < from.length; i++) {
      if (used[i] || from[i] !== to[k]) continue;
      const d = Math.abs(i / Math.max(1, from.length - 1) - k / Math.max(1, to.length - 1));
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    if (best >= 0) used[best] = true;
    mapB[k] = best;
  }
  for (let i = 0; i < from.length; i++) {
    const k = mapB.indexOf(i);
    out.push({ char: from[i], a: i, b: k });
  }
  for (let k = 0; k < to.length; k++) if (mapB[k] < 0) out.push({ char: to[k], a: -1, b: k });
  return out;
}

const P1 = blank(), P2 = blank(), P3 = blank(), P4 = blank(), PX = blank();

function seg(p: number, a: number, b: number) {
  return clamp((p - a) / (b - a));
}

function wordPose(o: Pose, L: Layout, i: number, scale = 1) {
  Object.assign(o, blank());
  o.x = (L.x[i] ?? 0) * L.s * scale;
  o.s = L.s * scale;
}

function hashf(n: number) {
  const s = Math.sin(n * 91.7) * 4375.5;
  return s - Math.floor(s);
}

/** LIGHT → MATTER */
export function spatial(L: Letter, p: number, c: StageCtx, out: Pose) {
  const { la, lb, S } = c;
  if (c.reduced) return crossfade(L, p, c, out);
  const n = c.nA;
  const i = L.a;
  const mid = (n - 1) / 2;

  if (i >= 0) {
    const k = (i - mid) / Math.max(1, mid); // -1..1
    // P0 → P1: the tiny word grows
    wordPose(P1, la, i, 0.22);
    wordPose(P2, la, i);
    // staircase: letters separate vertically
    Object.assign(P3, P2);
    P3.x = la.x[i] * la.s * 0.42 - (i - mid) * S * la.s * 0.2;
    P3.y = (i - mid) * S * la.s * 0.64;
    P3.rz = (i - mid) * -5;
    P3.wd = 70;
    // spatial structure: a V suspended in depth
    Object.assign(P4, P2);
    P4.x = k * c.vw * (c.vw < 720 ? 0.36 : 0.34);
    P4.y = (1 - Math.abs(k)) * S * la.s * 1.05 - S * la.s * 0.5;
    P4.z = -Math.abs(k) * 260 + 120;
    P4.ry = k * -38;
    P4.rx = 12;
    P4.wd = 56;
    P4.wg = 300;
    P4.s = la.s * 0.9;

    const st = hashf(i + 1) * 0.04;
    if (p < 0.14) mixPose(out, P1, P2, easeInOutCubic(seg(p, 0.0, 0.14)));
    else if (p < 0.32) mixPose(out, P2, P3, easeInOutCubic(seg(p, 0.14 + st, 0.32)));
    else if (p < 0.5) mixPose(out, P3, P4, easeInOutCubic(seg(p, 0.32 + st, 0.5)));
    else if (L.b >= 0) {
      // shared letters glide into their new word
      wordPose(PX, lb, L.b);
      PX.wd = 100;
      mixPose(out, P4, PX, easeInOutCubic(seg(p, 0.52 + st, 0.84)));
    } else {
      // the rest of LIGHT recedes into the dark
      Object.assign(PX, P4);
      PX.z = -1400;
      PX.y = P4.y - S * 0.4;
      PX.rz = (hashf(i * 3) - 0.5) * 90;
      PX.o = 0;
      mixPose(out, P4, PX, easeInCubic(seg(p, 0.5 + st, 0.74)));
    }
  } else {
    // new letters of MATTER arrive from in front of the viewer
    const k = L.b;
    wordPose(PX, lb, k);
    Object.assign(P1, PX);
    P1.z = 900;
    P1.y = (hashf(k + 7) - 0.5) * S * 1.6;
    P1.x = PX.x * 1.8;
    P1.ry = (hashf(k) - 0.5) * 60;
    P1.o = 0;
    P1.wd = 150;
    const st = (k / Math.max(1, c.nB - 1)) * 0.06;
    mixPose(out, P1, PX, easeOutCubic(seg(p, 0.58 + st, 0.86 + st * 0.5)));
  }

  // MATTER settles and densifies
  if (p > 0.86 && L.b >= 0) {
    const d = easeInOutCubic(seg(p, 0.86, 1));
    out.wd = lerp(out.wd, 72, d);
    out.wg = lerp(out.wg, 900, d);
    out.x *= lerp(1, 0.84, d);
  }
}

/** MATTER → SOUND */
export function compress(L: Letter, p: number, c: StageCtx, out: Pose) {
  const { la, lb } = c;
  if (c.reduced) return crossfade(L, p, c, out);
  if (L.a >= 0) {
    wordPose(P1, la, L.a);
    P1.x *= 0.84;
    P1.wd = 72;
    P1.wg = 900;
    // crushed: dense, overlapping
    Object.assign(P2, P1);
    P2.x = P1.x * 0.3;
    P2.wd = 50;
    P2.sy = 1.3;
    // flattened into a line
    Object.assign(P3, P2);
    P3.x = P1.x * 1.9;
    P3.sy = 0.035;
    P3.s = P1.s * 1.25;
    P3.o = 0.9;
    if (p < 0.28) mixPose(out, P1, P2, easeInOutCubic(seg(p, 0, 0.28)));
    else if (p < 0.48) mixPose(out, P2, P3, easeInOutCubic(seg(p, 0.28, 0.48)));
    else {
      copyPose(out, P3);
      out.o = lerp(0.9, 0, seg(p, 0.48, 0.6));
    }
  } else {
    const k = L.b;
    wordPose(PX, lb, k);
    PX.x *= 1.38;
    PX.wd = 100;
    PX.wg = 700;
    Object.assign(P1, PX);
    P1.sy = 0.035;
    P1.o = 0;
    Object.assign(P2, P1);
    P2.o = 1;
    if (p < 0.5) mixPose(out, P1, P2, seg(p, 0.44, 0.5));
    else {
      const r = easeOutCubic(seg(p, 0.5 + k * 0.035, 0.86 + k * 0.02));
      mixPose(out, P2, PX, r);
      // each letter is plucked: a decaying vibration as it rises out of the line
      const vib = Math.sin(c.t * 0.03 + k * 1.7) * (1 - r) * r * c.S * 0.3;
      out.y += vib;
    }
  }
}

/** SOUND → COMPUTATION */
export function decode(L: Letter, p: number, c: StageCtx, out: Pose) {
  const { la, lb, S } = c;
  if (c.reduced) return crossfade(L, p, c, out);
  const q = (v: number, step: number) => Math.round(v / step) * step;
  if (L.a >= 0) {
    wordPose(P1, la, L.a);
    P1.x *= 1.38;
    P1.wg = 700;
    if (L.b >= 0) {
      wordPose(PX, lb, L.b);
      PX.wg = 500;
      PX.wd = 82;
      // shared letters move in quantised steps, like a cursor through memory
      const r = seg(p, 0.25, 0.78);
      const stepped = Math.floor(r * 7) / 7;
      mixPose(out, P1, PX, easeInOutCubic(stepped));
      out.y = q(out.y, S * 0.05);
    } else {
      copyPose(out, P1);
      const r = seg(p, 0.12, 0.42);
      out.scr = r > 0 && r < 1 ? 1 : 0;
      out.o = r >= 1 ? 0 : 1;
      out.y = -Math.floor(r * 5) * S * 0.08;
    }
  } else {
    const k = L.b;
    wordPose(PX, lb, k);
    PX.wg = 500;
    PX.wd = 82;
    const appear = 0.4 + (hashf(k + 11) * 0.3);
    const r = seg(p, appear, appear + 0.18);
    copyPose(out, PX);
    out.o = r > 0 ? 1 : 0;
    out.scr = r > 0 && r < 1 ? 1 : 0;
  }
}

/** a word sitting still, optionally docked as a chapter label */
export function hold(L: Letter, p: number, c: StageCtx, out: Pose, mode: 'matter' | 'sound' | 'computation') {
  const i = L.a;
  const l = c.la;
  wordPose(out, l, i);
  if (mode === 'matter') {
    out.x *= 0.84;
    out.wd = 72;
    out.wg = 900;
  } else if (mode === 'sound') {
    out.x *= 1.38;
    out.wg = 700;
    const band = c.bands[i % 8];
    const lvl = c.level;
    out.y = -band * c.S * l.s * 0.32;
    out.sy = 1 + band * 0.4;
    out.wd = 100 + band * 50;
    out.x *= 1 + lvl * 0.12;
  } else {
    out.wg = 500;
    out.wd = 82;
  }
  // docking: the word shrinks into the corner and becomes the chapter label
  if (c.dock.x.length && p !== 0) {
    Object.assign(PX, blank());
    PX.x = c.dock.x[i];
    PX.y = c.dock.y;
    PX.s = c.dock.s;
    PX.wg = 500;
    PX.wd = 100;
    PX.o = 0.95;
    mixPose(out, out, PX, easeInOutCubic(clamp(p)));
  }
}

function crossfade(L: Letter, p: number, c: StageCtx, out: Pose) {
  if (L.a >= 0) {
    wordPose(out, c.la, L.a);
    out.o = 1 - clamp((p - 0.35) / 0.15);
  } else {
    wordPose(out, c.lb, L.b);
    out.o = clamp((p - 0.5) / 0.15);
  }
  if (L.a >= 0 && L.b >= 0 && p > 0.5) {
    wordPose(out, c.lb, L.b);
    out.o = 1;
  }
}
