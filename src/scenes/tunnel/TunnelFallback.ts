import { world } from '../../animations/world';
import { buildAtlas, type Atlas } from '../../typography/atlas';
import { COLORS, FONTS } from '../../typography/tokens';
import { TUNNEL_WORDS } from '../../data/content';
import { clamp } from '../../utils/math';
import { layoutTunnel, TUNNEL_END_Z, TUNNEL_START, type TunnelWord } from './tunnelLayout';
import type { TunnelLike } from './TunnelScene';

/**
 * The corridor without WebGL: the same layout, projected by hand onto a 2D
 * canvas. Fewer words, no wall orientation, the same lens-as-light idea.
 */
export class TunnelFallback implements TunnelLike {
  private ctx: CanvasRenderingContext2D;
  private atlas: Atlas;
  private words: TunnelWord[];
  private W = 1;
  private H = 1;
  private dpr = 1;

  constructor(private canvas: HTMLCanvasElement, count: number) {
    this.ctx = canvas.getContext('2d')!;
    this.atlas = buildAtlas(
      TUNNEL_WORDS.map((t) => ({ text: t, color: COLORS.paper })),
      `700 64px ${FONTS.display}`,
      64,
      10,
    );
    this.words = layoutTunnel(count, this.atlas.entries, TUNNEL_WORDS).sort((a, b) => a.z - b.z);
  }

  resize(w: number, h: number, dpr: number) {
    this.W = w;
    this.H = h;
    this.dpr = Math.min(dpr, 1.5);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
  }

  render(progress: number, _dt: number, _t: number, opacity: number) {
    const { ctx, W, H } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (opacity < 0.01) return;
    const p = clamp(progress);
    const camZ = TUNNEL_START - 40 - p * (TUNNEL_START - 40 - (TUNNEL_END_Z + 170));
    const f = H / (2 * Math.tan((62 * Math.PI) / 360));
    const L = world.lens;
    const R2 = Math.pow(L.r * 1.4, 2);
    for (const w of this.words) {
      const dz = camZ - w.z;
      if (dz < 10 || dz > 2300) continue;
      const sx = W / 2 + (w.x * f) / dz;
      const sy = H / 2 + (w.y * f) / dz;
      const e = this.atlas.entries[w.word];
      const hPx = (w.h * f) / dz;
      if (hPx < 1.2) continue;
      const wPx = hPx * (e.w / e.h);
      const dx = sx - L.x, dy = sy - L.y;
      const beam = Math.exp(-(dx * dx + dy * dy) / R2);
      const fog = clamp((2300 - dz) / 1800) * clamp(dz / 70);
      const a = (0.08 + beam * 1.1) * fog * opacity;
      if (a < 0.01) continue;
      ctx.globalAlpha = Math.min(1, a);
      ctx.drawImage(this.atlas.canvas, e.x, e.y, e.w, e.h, sx - wPx / 2, sy - hPx / 2, wPx, hPx);
    }
    ctx.globalAlpha = 1;
  }

  dispose() {
    this.canvas.width = 1;
    this.canvas.height = 1;
  }
}
