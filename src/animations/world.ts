/**
 * The shared, mutable state of the installation.
 *
 * Everything that changes every frame lives here instead of in React state,
 * so pointer movement and scrolling never trigger React renders. React only
 * renders the structure once; the engine ticker animates it.
 */

export type ChapterId = 'intro' | 'light' | 'matter' | 'sound' | 'computation' | 'works' | 'practice' | 'coda';
export type ModeId = 'light' | 'matter' | 'sound' | 'computation';
export type CursorKind = 'default' | 'text' | 'interactive' | 'space' | 'drag';
export type Formation = 'drift' | 'eye' | 'wave' | 'grid' | 'logo';
export type Quality = 'high' | 'low';

type Listener = () => void;

const w0 = typeof window !== 'undefined' ? window.innerWidth : 1280;
const h0 = typeof window !== 'undefined' ? window.innerHeight : 800;

export const world = {
  ready: false,
  /** 0 → 1 after the loader hands over */
  intro: 0,
  vw: w0,
  vh: h0,
  dpr: 1,
  time: 0,
  pointer: { x: w0 / 2, y: h0 / 2, nx: 0, ny: 0, active: false, down: false, lastMove: 0, dragDX: 0 },
  lens: { x: w0 / 2, y: h0 / 2, r: 120, baseR: 120, expand: 0, pulse: 0 },
  scroll: { y: 0, sy: 0, velocity: 0, vNorm: 0, max: 1 },
  chapter: 'intro' as ChapterId,
  chapterLetter: 'O',
  cursor: 'default' as CursorKind,
  hoverMode: null as ModeId | null,
  modeW: { light: 0, matter: 0, sound: 0, computation: 0 } as Record<ModeId, number>,
  audio: { on: false, level: 0, bands: new Float32Array(8), pitch: 0.42 },
  env: { reduced: false, touch: false, webgl: true, quality: 'high' as Quality, small: false },
  /** smoothed progress (0..1) per segment id */
  seg: {} as Record<string, number>,
  /** id of the segment under the viewport */
  segId: 'aperture',
  /** field formation blend: a → b by w */
  field: { a: 'drift' as Formation, b: 'drift' as Formation, w: 0, alpha: 1 },
  /** set while a spatial navigation transition is running */
  travelling: false,
  entered: false,
};

const listeners = new Map<string, Set<Listener>>();

export function on(evt: string, fn: Listener): () => void {
  let set = listeners.get(evt);
  if (!set) listeners.set(evt, (set = new Set()));
  set.add(fn);
  return () => set!.delete(fn);
}

export function emit(evt: string): void {
  listeners.get(evt)?.forEach((fn) => fn());
}

export function seg(id: string): number {
  return world.seg[id] ?? 0;
}

/** true while the segment is the current one or its neighbours are crossfading in */
export function segActive(id: string, pre = 0, post = 0): boolean {
  const p = world.seg[id] ?? 0;
  return p > -pre && p < 1 + post;
}
