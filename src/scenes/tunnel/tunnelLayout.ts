import { mulberry32 } from '../../utils/math';
import type { AtlasEntry } from '../../typography/atlas';

/**
 * Positions for the corridor of LIGHT. Shared by the WebGL scene and the
 * 2D fallback so both tell the same story.
 */
export interface TunnelWord {
  x: number;
  y: number;
  z: number;
  /** rotation around the corridor axis; NaN means "faces the camera" */
  angle: number;
  h: number;
  word: number;
  accent: number;
  seed: number;
}

export const TUNNEL_LENGTH = 3000;
/** how many words were actually built into the corridor (for honest readouts) */
export const tunnelStats = { words: 0 };
export const TUNNEL_START = 320;
/** the final word, waiting at the end of the corridor */
export const TUNNEL_END_Z = -TUNNEL_LENGTH - 40;

export function layoutTunnel(count: number, entries: AtlasEntry[], words: string[]): TunnelWord[] {
  const rnd = mulberry32(550);
  const out: TunnelWord[] = [];
  const lightIdx = words.indexOf('LIGHT');
  for (let i = 0; i < count; i++) {
    const wall = rnd() < 0.7;
    const word = Math.floor(rnd() * words.length);
    const z = TUNNEL_START - rnd() * (TUNNEL_LENGTH + 200);
    const big = rnd() < 0.018;
    let h = 5 + Math.pow(rnd(), 3) * 46;
    if (big) h = 140 + rnd() * 160;
    if (wall) {
      const angle = rnd() * Math.PI * 2;
      const r = big ? 900 + rnd() * 500 : 170 + Math.pow(rnd(), 0.7) * 520;
      out.push({ x: Math.cos(angle) * r, y: Math.sin(angle) * r, z, angle, h, word, accent: rnd() < 0.03 ? 1 : 0, seed: rnd() });
    } else {
      // floaters: microscopic words close to the axis, the dust in the beam
      const a = rnd() * Math.PI * 2;
      const r = 30 + rnd() * 260;
      out.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z, angle: NaN, h: 1.5 + rnd() * 7, word, accent: 0, seed: rnd() });
    }
  }
  void entries;
  // the destination: one small word, centred, at the end of the corridor
  out.push({ x: 0, y: 0, z: TUNNEL_END_Z, angle: NaN, h: 16, word: lightIdx, accent: 0, seed: 1 });
  tunnelStats.words = out.length;
  return out;
}
