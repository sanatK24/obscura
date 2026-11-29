import { world } from '../../animations/world';
import { buildAtlas, type Atlas } from '../../typography/atlas';
import { COLORS, FONTS } from '../../typography/tokens';
import { WORKS, type Work } from '../../data/content';
import { damp } from '../../utils/math';
import { plateImage } from './generators';

/**
 * A plate veiled by its own description.
 *
 * The image is only visible through the letterforms of the words lying on
 * it. Where the lens passes, the words physically part — pushed out of its
 * radius — and the plate is seen whole, as through a loupe.
 */
export class PlateRenderer {
  private ctx: CanvasRenderingContext2D;
  private mask: HTMLCanvasElement;
  private mctx: CanvasRenderingContext2D;
  private atlas: Atlas;
  private index = new Map<string, number>();
  private W = 1;
  private H = 1;
  private dpr = 1;
  private work: Work = WORKS[0];
  private image: HTMLCanvasElement;
  private prevImage: HTMLCanvasElement | null = null;
  private fade = 1;
  private words: { e: number; hx: number; hy: number; x: number; y: number }[] = [];
  private scale = 0.3;
  /** true once the veil has settled and nothing is looking at it */
  private idle = false;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.mask = document.createElement('canvas');
    this.mctx = this.mask.getContext('2d')!;
    const vocab = new Set<string>();
    WORKS.forEach((w) => this.text(w).forEach((t) => vocab.add(t)));
    const list = Array.from(vocab);
    this.atlas = buildAtlas(list.map((t) => ({ text: t, color: '#fff' })), `500 40px ${FONTS.mono}`, 40, 6);
    list.forEach((t, i) => this.index.set(t, i));
    this.image = plateImage(this.work.generator);
  }

  private text(w: Work) {
    return `${w.no} ${w.title} ${w.year} ${w.medium} ${w.note}`
      .toUpperCase()
      .replace(/[.,]/g, '')
      .split(/\s+/)
      .filter(Boolean);
  }

  setWork(w: Work) {
    if (w.id === this.work.id) return;
    this.work = w;
    this.prevImage = this.image;
    this.image = this.make(w);
    this.fade = 0;
    this.idle = false;
    this.typeset(false);
  }

  /** plates are computed at the aspect ratio they are shown at: never stretched */
  private make(w: Work) {
    const pw = 420;
    const ph = Math.round(Math.min(900, Math.max(240, (pw * this.H) / this.W)) / 20) * 20;
    return plateImage(w.generator, pw, ph);
  }

  resize(w: number, h: number, dpr: number) {
    this.W = Math.max(1, w);
    this.H = Math.max(1, h);
    this.dpr = dpr;
    this.canvas.width = Math.round(this.W * dpr);
    this.canvas.height = Math.round(this.H * dpr);
    this.mask.width = this.canvas.width;
    this.mask.height = this.canvas.height;
    this.image = this.make(this.work);
    this.prevImage = null;
    this.idle = false;
    this.typeset(true);
  }

  /** fill the plate with the description, repeated, in reading order */
  private typeset(snap: boolean) {
    const words = this.text(this.work);
    const lh = this.atlas.lineHeight;
    // dense enough to read as a surface, large enough to stay letters
    this.scale = Math.max(0.24, Math.min(0.42, this.W / 1200));
    const s = this.scale;
    const out: typeof this.words = [];
    let i = 0;
    for (let y = (lh * s) / 2; y < this.H + lh * s; y += lh * s * 0.86) {
      let x = -((i * 13) % 40);
      while (x < this.W) {
        const e = this.index.get(words[i % words.length])!;
        const ent = this.atlas.entries[e];
        const w = ent.w * s;
        const prev = this.words[out.length];
        out.push({ e, hx: x + w / 2, hy: y, x: snap || !prev ? x + w / 2 : prev.x, y: snap || !prev ? y : prev.y });
        x += w;
        i++;
      }
    }
    this.words = out;
  }

  render(dt: number, rect: DOMRect) {
    const { ctx, mctx, W, H } = this;
    const dpr = this.dpr;
    const L = world.lens;
    const lx = L.x - rect.left, ly = L.y - rect.top;
    const R = L.r * 1.05;
    const inside = lx > -R && lx < W + R && ly > -R && ly < H + R;
    // a still plate with no lens over it is not redrawn at all
    if (this.idle && !inside) return;
    let moved = 0;

    // words part around the lens, then drift home
    const k = damp(world.env.reduced ? 14 : 7, dt);
    const s = this.scale;
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mctx.globalCompositeOperation = 'source-over';
    mctx.clearRect(0, 0, W, H);
    const ents = this.atlas.entries;
    for (const w of this.words) {
      let tx = w.hx, ty = w.hy;
      if (inside) {
        const dx = w.hx - lx, dy = w.hy - ly;
        const d = Math.hypot(dx, dy) || 1;
        if (d < R * 1.15) {
          const push = (R * 1.15 - d) * 1.05;
          tx += (dx / d) * push;
          ty += (dy / d) * push;
        }
      }
      const dx = (tx - w.x) * k, dy = (ty - w.y) * k;
      w.x += dx;
      w.y += dy;
      moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
      const e = ents[w.e];
      mctx.drawImage(this.atlas.canvas, e.x, e.y, e.w, e.h, w.x - (e.w * s) / 2, w.y - (e.h * s) / 2, e.w * s, e.h * s);
    }
    // the image exists only inside the letters
    mctx.globalCompositeOperation = 'source-in';
    this.fade = Math.min(1, this.fade + dt * 1.6);
    if (this.prevImage && this.fade < 1) {
      mctx.globalAlpha = 1;
      mctx.drawImage(this.prevImage, 0, 0, W, H);
      mctx.globalAlpha = this.fade;
    }
    mctx.drawImage(this.image, 0, 0, W, H);
    mctx.globalAlpha = 1;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = COLORS.ink;
    ctx.fillRect(0, 0, W, H);
    // a ghost of the plate, so the veil has something to veil
    ctx.globalAlpha = 0.07;
    ctx.drawImage(this.image, 0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.mask, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.idle = !inside && moved < 0.02 && this.fade >= 1;

    // the loupe: inside the lens the plate is seen whole
    if (inside) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, ly, R * 0.82, 0, Math.PI * 2);
      ctx.clip();
      ctx.globalAlpha = this.fade;
      // slight magnification, as through glass
      const m = 1.12;
      ctx.drawImage(this.image, lx - lx * m, ly - ly * m, W * m, H * m);
      ctx.restore();
    }
  }

  dispose() {
    this.canvas.width = 1;
    this.mask.width = 1;
  }
}
