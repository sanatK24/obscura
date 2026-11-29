import { world, seg, type Formation } from '../../animations/world';
import { buildAtlas, type Atlas } from '../../typography/atlas';
import { COLORS, FONTS } from '../../typography/tokens';
import { CORPUS_WORDS, SECRETS } from '../../data/content';
import { clamp, damp, mulberry32, smoothstep, toHex3 } from '../../utils/math';
import { automatonStep, eyeBrightness, seedFromWord } from './formations';
import { frameMetrics } from '../../utils/frame';

/**
 * THE FIELD
 *
 * One canvas, ~1,900 words. The same words are reorganised, never replaced:
 * they drift as dust, typeset an eye, become vibrating strings, compute a
 * cellular automaton and finally spell the studio's name. The lens is applied
 * at draw time as a true magnifier (positions and scale expand together), so
 * texture becomes language wherever the visitor looks.
 */

const FORM_IDS: Formation[] = ['drift', 'eye', 'wave', 'grid', 'logo'];
const ATLAS_PX = 44;
const GAP = 3;

export const fieldStats = { drawn: 0, generation: 0, eyeWords: 0, pupil: 0 };

export class FieldRenderer {
  private ctx: CanvasRenderingContext2D;
  private atlas!: Atlas;
  private n = 0;
  private nActive = 0;
  private W = 1;
  private H = 1;
  private dpr = 1;

  // particle data
  private plainE!: Int16Array;
  private codeE!: Int16Array;
  private secret!: Uint8Array;
  private seed!: Float32Array;
  private bx!: Float32Array;
  private by!: Float32Array;
  private bz!: Float32Array;
  private giant!: Float32Array;
  private px!: Float32Array;
  private py!: Float32Array;
  private pa!: Float32Array;
  private ps!: Float32Array;

  // formation slots: x, y, scale (scale 0 means hidden in this formation)
  private slots: Record<Formation, { x: Float32Array; y: Float32Array; s: Float32Array; k: Int32Array }> =
    {} as never;

  // eye geometry
  private eye = { cx: 0, cy: 0, w: 1, h: 1, lookX: 0, lookY: 0, blink: 1, nextBlink: 4000 };
  // wave
  private waveY0!: Float32Array;
  private waveLines = 1;
  // automaton
  private caCols = 1;
  private caRows = 1;
  private ca!: Uint8Array;
  private caHead = 0;
  private caTimer = 0;
  private caTmp!: Uint8Array;
  private caNext!: Uint8Array;

  private avgW = 200;
  private codeW = 160;

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) throw new Error('2D canvas unavailable');
    this.ctx = ctx;
    this.buildAtlas();
  }

  private buildAtlas() {
    const unique = Array.from(new Set(CORPUS_WORDS));
    const codes = Array.from(new Set(unique.map(toHex3)));
    const items = [
      ...unique.map((t) => ({ text: t, color: COLORS.paper })),
      ...codes.map((t) => ({ text: t, color: COLORS.paper })),
      ...SECRETS.map((t) => ({ text: t, color: COLORS.accent })),
    ];
    this.atlas = buildAtlas(items, `700 ${ATLAS_PX}px ${FONTS.mono}`, ATLAS_PX, 8);
    this.wordIndex = new Map(unique.map((w, i) => [w, i]));
    this.codeIndex = new Map(codes.map((c, i) => [c, unique.length + i]));
    this.secretBase = unique.length + codes.length;
    const es = this.atlas.entries;
    this.avgW = unique.reduce((a, _w, i) => a + es[i].w, 0) / unique.length;
    this.codeW = es[unique.length].w;
  }
  private wordIndex = new Map<string, number>();
  private codeIndex = new Map<string, number>();
  private secretBase = 0;

  private allocate(n: number) {
    this.n = n;
    const rnd = mulberry32(1987);
    this.plainE = new Int16Array(n);
    this.codeE = new Int16Array(n);
    this.secret = new Uint8Array(n);
    this.seed = new Float32Array(n);
    this.bx = new Float32Array(n);
    this.by = new Float32Array(n);
    this.bz = new Float32Array(n);
    this.giant = new Float32Array(n);
    this.px = new Float32Array(n);
    this.py = new Float32Array(n);
    this.pa = new Float32Array(n);
    this.ps = new Float32Array(n);
    let si = 0;
    for (let i = 0; i < n; i++) {
      const word = CORPUS_WORDS[i % CORPUS_WORDS.length];
      const isSecret = i % 71 === 37;
      this.secret[i] = isSecret ? 1 : 0;
      this.plainE[i] = isSecret ? this.secretBase + (si++ % SECRETS.length) : this.wordIndex.get(word)!;
      this.codeE[i] = this.codeIndex.get(toHex3(word))!;
      this.seed[i] = rnd();
      this.bx[i] = rnd() * 2 - 1;
      this.by[i] = rnd() * 2 - 1;
      this.bz[i] = Math.pow(rnd(), 0.8);
      this.giant[i] = rnd() < 0.012 ? 1.1 + rnd() * 1.6 : 0;
      this.px[i] = this.W / 2 + (rnd() - 0.5) * this.W;
      this.py[i] = this.H / 2 + (rnd() - 0.5) * this.H;
    }
    for (const f of FORM_IDS) {
      this.slots[f] = { x: new Float32Array(n), y: new Float32Array(n), s: new Float32Array(n), k: new Int32Array(n) };
    }
  }

  resize(W: number, H: number, dpr: number) {
    this.W = W;
    this.H = H;
    this.dpr = dpr;
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    // density follows screen area so every viewport reads as the same texture
    const n = Math.round(Math.min(3000, Math.max(world.env.small ? 1000 : 1400, (W * H) / 300)));
    if (n !== this.n) this.allocate(n);
    this.applyQuality();
    this.layoutEye();
    this.layoutWave();
    this.layoutGrid();
    this.layoutLogo();
  }

  applyQuality() {
    this.nActive = world.env.quality === 'low' ? Math.floor(this.n * 0.6) : this.n;
  }

  private wordW(i: number) {
    return this.atlas.entries[this.plainE[i]].w;
  }

  /** typeset particles in reading order inside a mask, returns how many fit */
  private typeset(
    f: Formation,
    s: number,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    inside: (x: number, y: number) => boolean,
    commit: boolean,
    loose = false,
  ) {
    const slot = this.slots[f];
    const lh = this.atlas.lineHeight * s * 0.92;
    let i = 0;
    let row = 0;
    for (let y = y0 + lh / 2; y < y1 && i < this.nActive; y += lh, row++) {
      let x = x0 + ((row * 37) % 23);
      while (x < x1 && i < this.nActive) {
        const w = this.wordW(i) * s;
        const cx = x + w / 2;
        // loose masks (thin letter strokes) only need the word's centre and one end inside
        const ok = loose
          ? inside(cx, y) && (inside(x + 2, y) || inside(x + w - 2, y))
          : inside(cx, y) && inside(x + 2, y) && inside(x + w - 2, y);
        if (ok) {
          if (commit) {
            slot.x[i] = cx;
            slot.y[i] = y;
            slot.s[i] = s;
          }
          i++;
          x += w + GAP;
        } else {
          x += 5;
        }
      }
    }
    if (commit) for (let j = i; j < this.n; j++) slot.s[j] = 0;
    return i;
  }

  /** choose a scale so the text exactly fills a region */
  private fit(
    f: Formation, area: number, x0: number, y0: number, x1: number, y1: number,
    inside: (x: number, y: number) => boolean, loose = false,
  ) {
    const minS = world.env.small ? 0.07 : 0.12;
    let s = Math.sqrt(area / (this.nActive * (this.avgW + GAP * 2) * this.atlas.lineHeight * 0.92));
    s = clamp(s, minS, 0.42);
    for (let k = 0; k < 4; k++) {
      const fitted = this.typeset(f, s, x0, y0, x1, y1, inside, false, loose);
      if (fitted >= this.nActive) s *= 1.06;
      else s *= Math.sqrt(fitted / this.nActive) * 0.995;
      s = clamp(s, minS, 0.46);
    }
    // final pass at a scale that is guaranteed to fit everything or fill everything
    this.typeset(f, s, x0, y0, x1, y1, inside, true, loose);
    return s;
  }

  private layoutEye() {
    const { W, H } = this;
    const small = world.env.small;
    const w = small ? W * 1.04 : Math.min(W * 0.94, H * 1.8);
    const h = w * (small ? 0.62 : 0.5);
    this.eye.cx = W / 2;
    this.eye.cy = H * (small ? 0.47 : 0.5);
    this.eye.w = w;
    this.eye.h = h;
    // every word is spent on the eye itself: density is resolution
    const x0 = this.eye.cx - w * 0.5, x1 = this.eye.cx + w * 0.5;
    const y0 = this.eye.cy - h * 0.62, y1 = this.eye.cy + h * 0.62;
    const ex = this.eye;
    const inEye = (x: number, y: number) => {
      const u = (x - ex.cx) / (ex.w / 2);
      const v = (y - ex.cy) / (ex.h / 2);
      const shape = 1 - u * u;
      return shape > 0 && v > -shape * 1.25 - 0.08 && v < shape * 1.05 + 0.08;
    };
    this.fit('eye', w * h * 0.82, x0, y0, x1, y1, inEye);
  }

  private layoutWave() {
    const { W, H } = this;
    // a dozen strings, each a continuous line of words; spare words rest in the dark
    const s = world.env.small ? 0.17 : 0.185;
    const K = world.env.small ? 7 : 9;
    this.waveLines = K;
    this.waveY0 = new Float32Array(K);
    const top = H * (world.env.small ? 0.24 : 0.2), bottom = H * (world.env.small ? 0.72 : 0.8);
    for (let k = 0; k < K; k++) this.waveY0[k] = top + ((bottom - top) * k) / (K - 1);
    const lineX = new Float32Array(K);
    for (let k = 0; k < K; k++) lineX[k] = -W * 0.02 - ((k * 37) % 29);
    const slot = this.slots.wave;
    for (let i = 0; i < this.n; i++) {
      const line = i % K;
      const w = this.wordW(i) * s;
      const x = lineX[line];
      lineX[line] += w + 1;
      slot.x[i] = x + w / 2;
      slot.y[i] = this.waveY0[line];
      slot.k[i] = line;
      slot.s[i] = i < this.nActive && x < W * 1.02 ? s : 0;
    }
  }

  private layoutGrid() {
    const { W, H } = this;
    const lh = this.atlas.lineHeight;
    let s = Math.sqrt((W * H) / (this.nActive * (this.codeW + GAP * 3) * lh * 1.02));
    s = clamp(s, 0.15, 0.44);
    const cw = this.codeW * s + GAP * 2;
    const ch = lh * s * 1.02;
    const cols = Math.max(1, Math.floor(W / cw));
    const rows = Math.max(1, Math.floor(H / ch));
    const ox = (W - cols * cw) / 2 + cw / 2;
    const oy = (H - rows * ch) / 2 + ch / 2;
    this.caCols = cols;
    this.caRows = rows;
    this.ca = new Uint8Array(cols * rows);
    this.caTmp = new Uint8Array(cols);
    this.caNext = new Uint8Array(cols);
    seedFromWord(this.caTmp, 'OBSCURA');
    // pre-roll the automaton so the screen is already full of history
    for (let r = rows - 1; r >= 0; r--) {
      automatonStep(this.caTmp, this.caNext);
      this.caTmp.set(this.caNext);
      this.ca.set(this.caTmp, r * cols);
    }
    this.caHead = 0;
    const slot = this.slots.grid;
    for (let i = 0; i < this.n; i++) {
      const c = i % cols;
      const r = Math.floor(i / cols);
      slot.x[i] = ox + c * cw;
      slot.y[i] = oy + r * ch;
      slot.k[i] = r * cols + c;
      slot.s[i] = i < this.nActive && r < rows ? s : 0;
    }
  }

  private layoutLogo() {
    const { W, H } = this;
    const small = world.env.small;
    const mw = Math.max(1, Math.round(W / 3));
    const mh = Math.max(1, Math.round(H / 3));
    const m = document.createElement('canvas');
    m.width = mw;
    m.height = mh;
    const c = m.getContext('2d', { willReadFrequently: true })!;
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    // the aperture closes: the name returns in the same split it opened with
    const lines = ['OBS', 'CURA'];
    // portrait screens have height to spare: condense the letters (Anybody's
    // width axis) so the name can stand twice as tall and stay legible
    const stretch = small ? 'condensed ' : '';
    c.font = `900 ${stretch}100px ${FONTS.display}`;
    const widest = Math.max(...lines.map((l) => c.measureText(l).width));
    let px = (mw * (small ? 0.92 : 0.86) * 100) / widest;
    px = Math.min(px, (mh * (small ? 0.6 : 0.58)) / (2 * 0.84));
    c.font = `900 ${stretch}${px}px ${FONTS.display}`;
    const lineH = px * 0.84;
    const cy = mh * 0.43;
    lines.forEach((l, i) => c.fillText(l, mw / 2, cy + (i - (lines.length - 1) / 2) * lineH));
    const data = c.getImageData(0, 0, mw, mh).data;
    let count = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 128) count++;
    const inside = (x: number, y: number) => {
      const ix = Math.floor(x / 3), iy = Math.floor(y / 3);
      if (ix < 0 || iy < 0 || ix >= mw || iy >= mh) return false;
      return data[(iy * mw + ix) * 4 + 3] > 128;
    };
    this.fit('logo', count * 9 * 0.92, 0, 0, W, H, inside);
  }

  private stepAutomaton(dt: number) {
    this.caTimer += dt;
    const interval = world.env.reduced ? 0.45 : 0.11;
    if (this.caTimer < interval) return;
    this.caTimer = 0;
    const cols = this.caCols;
    // the lens writes into the newest generation: the visitor perturbs the computation
    const L = world.lens;
    if (world.chapter === 'computation' && world.pointer.active) {
      const c0 = Math.floor(((L.x - L.r * 0.5) / this.W) * cols);
      const c1 = Math.floor(((L.x + L.r * 0.5) / this.W) * cols);
      for (let c = Math.max(0, c0); c <= Math.min(cols - 1, c1); c++) {
        if (Math.random() < 0.35) this.caTmp[c] ^= 1;
      }
    }
    automatonStep(this.caTmp, this.caNext);
    this.caTmp.set(this.caNext);
    this.caHead = (this.caHead + this.caRows - 1) % this.caRows;
    this.ca.set(this.caTmp, this.caHead * cols);
    fieldStats.generation++;
  }

  private caAt(cell: number) {
    const cols = this.caCols;
    const r = Math.floor(cell / cols);
    const c = cell % cols;
    const row = (this.caHead + r) % this.caRows;
    return { on: this.ca[row * cols + c], fresh: r === 0 };
  }

  /** compute where particle i wants to be in formation f, written into tmp */
  private tmp = { x: 0, y: 0, a: 0, s: 0, code: 0 };
  private heroCalm = 1;
  private snap = true;
  private cleared = false;
  private target(f: Formation, i: number, t: number, p: EyeParams, waveE: number) {
    const o = this.tmp;
    o.code = 0;
    const { W, H } = this;
    const slot = this.slots[f];
    if (f !== 'drift' && slot.s[i] === 0) {
      this.target('drift', i, t, p, waveE);
      o.a = 0;
      return;
    }
    switch (f) {
      case 'drift': {
        const near = 1 - this.bz[i];
        const g = this.giant[i];
        const sy = world.scroll.sy;
        const span = H * 1.3;
        let yy = this.by[i] * span * 0.5 - sy * (0.05 + near * 0.16) - t * 0.006 * (0.3 + near);
        yy = ((((yy + span / 2) % span) + span) % span) - span / 2;
        o.x = W / 2 + this.bx[i] * W * (0.58 + near * 0.12) - world.pointer.nx * 26 * near;
        o.y = H / 2 + yy - world.pointer.ny * 16 * near;
        // outside the lens the field is dust: tiny, compressed, abstract
        o.s = g ? g : 0.085 + near * near * near * 0.2;
        o.a = g ? 0.035 : 0.035 + near * near * 0.3;
        // before the aperture opens the dust withdraws from behind the name,
        // so OBSCURA reads as an object hanging in space, not text on noise
        if (this.heroCalm > 0) {
          const band = 1 - smoothstep(H * 0.08, H * 0.34, Math.abs(o.y - H / 2));
          o.a *= 1 - this.heroCalm * 0.75 * band;
        }
        break;
      }
      case 'eye': {
        const e = this.eye;
        o.x = slot.x[i];
        o.y = slot.y[i];
        const u = (o.x - e.cx) / (e.w / 2);
        const v = (o.y - e.cy) / (e.h / 2);
        const b = eyeBrightness(u, v, e.w / e.h, p.open * e.blink, p.pupil, e.lookX, e.lookY);
        // a steep tone curve: darks recede to almost nothing, lights carry the image
        o.a = 0.025 + Math.pow(b, 1.35) * 0.975;
        o.s = slot.s[i] * (0.72 + b * 0.42);
        break;
      }
      case 'wave': {
        const k = slot.k[i];
        o.x = slot.x[i];
        const xn = clamp(o.x / W);
        const env = Math.pow(Math.sin(Math.PI * xn), 1.4);
        const bands = world.audio.bands;
        const band = bands[k % 8];
        const n = 1.5 + world.audio.pitch * 7 + (k % 3) * 0.5;
        const spacing = (H * 0.6) / this.waveLines;
        const amp = spacing * (0.28 + band * 1.05) * waveE;
        const disp =
          amp * env * (Math.sin(n * Math.PI * xn + k * 0.5) * Math.cos(t * 0.0021 * (1 + (k % 4) * 0.25) + k * 0.7) +
            0.35 * Math.sin(xn * 23 - t * 0.003 + k));
        o.y = slot.y[i] + disp;
        o.s = slot.s[i];
        o.a = 0.2 + Math.min(0.65, (Math.abs(disp) / spacing) * 0.7) + band * 0.15;
        break;
      }
      case 'grid': {
        o.x = slot.x[i];
        o.y = slot.y[i];
        o.s = slot.s[i];
        const st = this.caAt(slot.k[i]);
        o.a = st.fresh ? 0.85 : st.on ? 0.4 : 0.045;
        o.code = 1;
        break;
      }
      case 'logo': {
        o.x = slot.x[i];
        o.y = slot.y[i];
        o.s = slot.s[i];
        o.a = 0.9;
        break;
      }
    }
  }

  update(dt: number, t: number) {
    const ctx = this.ctx;
    const { W, H } = this;
    const f = world.field;
    const L = world.lens;
    const reduced = world.env.reduced;

    // ----- eye parameters, driven by MATTER progress and the lens -----
    const pm = seg('matter');
    const e = this.eye;
    const eyeP: EyeParams = {
      open: 1 - smoothstep(0.8, 0.97, pm),
      pupil: 0.2 + 0.2 * smoothstep(0.05, 0.5, pm) - 0.24 * smoothstep(0.55, 0.72, pm),
    };
    eyeP.pupil = Math.max(0.08, eyeP.pupil);
    fieldStats.pupil = eyeP.pupil;
    const lx = clamp((L.x - e.cx) / (e.w / 2), -1, 1) * 0.22;
    const ly = clamp((L.y - e.cy) / (e.h / 2), -1, 1) * 0.12;
    e.lookX += (lx - e.lookX) * damp(world.env.touch ? 2 : 3.5, dt);
    e.lookY += (ly - e.lookY) * damp(3, dt);
    if (!reduced) {
      e.nextBlink -= dt * 1000;
      if (e.nextBlink < 0) {
        e.nextBlink = 4200 + Math.random() * 5200;
      }
      const bt = e.nextBlink;
      e.blink = bt < 180 ? Math.abs(bt - 90) / 90 : 1;
    }

    // wave energy rises as matter closes and falls as sound becomes code
    const waveE =
      world.segId === 'matter-sound'
        ? smoothstep(0.05, 0.85, seg('matter-sound'))
        : world.segId === 'sound-computation'
          ? 1 - smoothstep(0.2, 0.95, seg('sound-computation'))
          : 1;

    if (f.a === 'grid' || f.b === 'grid') this.stepAutomaton(dt);

    const A = f.a, B = f.b, w = f.w;
    const transitioning = A !== B && w > 0.001 && w < 0.999;
    const mw = world.modeW;
    const anyMode = mw.light + mw.matter + mw.sound + mw.computation > 0.003;
    const globalA = clamp(f.alpha * world.intro * (1 - L.expand * 0.8));
    const level = world.audio.level;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const draw = globalA > 0.004;
    this.heroCalm = clamp(1 - seg('aperture') * 2.2);
    // nothing to see: do no work, and arrive in place (not flying) when visible again
    if (!draw) {
      if (!this.cleared) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.cleared = true;
      }
      this.snap = true;
      return;
    }
    this.cleared = false;
    const snap = this.snap;
    this.snap = false;
    const atlas = this.atlas.canvas;
    const entries = this.atlas.entries;
    const R = Math.max(1, L.r);
    const R2 = R * R;
    const mag = 2.6 + L.pulse * 0.6;
    const lensMode = world.chapter;
    const vStretch = reduced ? 1 : 1 + Math.min(Math.abs(world.scroll.vNorm) * 2.6, 1.8);
    const vShift = reduced ? 0 : world.scroll.vNorm * -46;
    const lampR2 = Math.pow(R * 2.4, 2) * 2;
    let drawn = 0;
    const fm = frameMetrics();
    const quietTop = fm.top - 8;
    const quietIdxX = world.env.small ? W : Math.min(W, 640);
    const quietIdxY = H - fm.bottom + 8;
    // the field note column (bottom-right; full width on phones) gets a quieter field
    const noteZone = world.chapter !== 'intro' && world.chapter !== 'coda' && world.chapter !== 'works';
    const sideW = world.env.small ? W : world.vw >= 1800 ? 420 : world.vw < 1024 ? 290 : 340;
    const quietNoteX = W - fm.gutter - sideW - 24;
    const quietNoteY = H - fm.bottom - (world.env.small ? 230 : 290);

    for (let i = 0; i < this.nActive; i++) {
      // target in formation A
      this.target(A, i, t, eyeP, waveE);
      let tx = this.tmp.x, ty = this.tmp.y, ta = this.tmp.a, ts = this.tmp.s, code = this.tmp.code;
      if (A !== B && w > 0.001) {
        // staggered sweep: the reorganisation travels across the screen
        const st = clamp(this.px[i] / W) * 0.6 + this.seed[i] * 0.4;
        const wi = smoothstep(0, 1, clamp((w - st * 0.45) / 0.55));
        if (wi > 0) {
          this.target(B, i, t, eyeP, waveE);
          const o = this.tmp;
          tx += (o.x - tx) * wi;
          ty += (o.y - ty) * wi;
          ta += (o.a - ta) * wi;
          ts += (o.s - ts) * wi;
          if (wi > 0.5) code = o.code;
        }
      }

      if (anyMode) {
        if (mw.matter > 0.001) {
          const k = mw.matter * 0.42;
          tx += (W / 2 - tx) * k;
          ty += (H / 2 - ty) * k;
          ts *= 1 + mw.matter * 0.35;
          ta = Math.min(1, ta * (1 + mw.matter * 0.6));
        }
        if (mw.sound > 0.001) {
          ty += Math.sin(tx * 0.017 + t * 0.006 + this.seed[i] * 2) * 30 * mw.sound * (0.5 + level);
        }
        if (mw.computation > 0.001) {
          const q = mw.computation;
          tx += (Math.round(tx / 30) * 30 - tx) * q;
          ty += (Math.round(ty / 16) * 16 - ty) * q;
          if (q > 0.5) code = 1;
        }
      }

      // spring toward target. Drift wraps vertically: never animate across the screen
      const rate = transitioning ? 2.6 + this.seed[i] * 3.2 : reduced ? 20 : 11;
      const k = snap ? 1 : damp(rate, dt);
      const dyT = ty - this.py[i];
      if (A === 'drift' && B === 'drift' && Math.abs(dyT) > H * 0.5) {
        this.px[i] = tx;
        this.py[i] = ty;
      } else {
        this.px[i] += (tx - this.px[i]) * k;
        this.py[i] += dyT * k;
      }
      this.pa[i] += (ta - this.pa[i]) * (snap ? 1 : damp(transitioning ? 4 : 9, dt));
      this.ps[i] += (ts - this.ps[i]) * k;

      if (!draw) continue;
      let a = this.pa[i] * globalA;
      let s = this.ps[i];
      if (s <= 0.01) continue;
      let x = this.px[i];
      let y = this.py[i] + vShift * (1 - this.bz[i]) * (A === 'drift' ? 1 : 0.25);
      const isSecret = this.secret[i] === 1;
      if (isSecret) a *= 0.09;

      // ----- the lens -----
      const dx = x - L.x, dy = y - L.y;
      const d2 = dx * dx + dy * dy;
      let showCode = code === 1;
      // the lens reveals what is there; it never resurrects words that are absent
      const present = Math.min(1, this.pa[i] * 25);
      if (d2 < R2 && present > 0.02 && this.giant[i] === 0) {
        const d = Math.sqrt(d2);
        const fr = 1 - d / R;
        const fs = fr * fr * (3 - 2 * fr);
        const m = 1 + (mag - 1) * fs;
        x = L.x + dx * (1 + (m - 1) * 0.72);
        y = L.y + dy * (1 + (m - 1) * 0.72);
        s *= m;
        const readable = lensMode === 'matter' ? 0.62 + this.pa[i] * 0.38 : 0.85;
        a = a + (Math.max(readable * globalA, isSecret ? globalA : 0) - a) * fs * present;
        if (showCode && fr > 0.18) showCode = false; // decompile: code returns to language
        if (lensMode === 'sound') y += Math.sin(t * 0.05 + i) * (2 + level * 10) * fs;
      }
      if (mw.light > 0.001) {
        const lamp = 0.3 + 1.9 * Math.exp(-d2 / lampR2);
        a *= 1 + (lamp - 1) * mw.light;
      }
      // quiet zones: the chrome (top bar, chapter index) must stay legible
      if (y < quietTop) a *= 0.22;
      else if (x < quietIdxX && y > quietIdxY) a *= 0.18;
      else if (noteZone && x > quietNoteX && y > quietNoteY) a *= 0.3;
      if (a < 0.012) continue;
      if (a > 1) a = 1;

      const ent = entries[showCode && !isSecret ? this.codeE[i] : this.plainE[i]];
      const dw = ent.w * s;
      const dh = ent.h * s * (A === 'drift' || A === 'wave' ? vStretch : 1);
      if (x + dw / 2 < 0 || x - dw / 2 > W || y + dh / 2 < 0 || y - dh / 2 > H) continue;
      ctx.globalAlpha = a;
      ctx.drawImage(atlas, ent.x, ent.y, ent.w, ent.h, x - dw / 2, y - dh / 2, dw, dh);
      drawn++;
    }
    ctx.globalAlpha = 1;
    fieldStats.drawn = drawn;
    fieldStats.eyeWords = this.nActive;
  }

  dispose() {
    this.canvas.width = 1;
    this.canvas.height = 1;
  }
}

interface EyeParams {
  open: number;
  pupil: number;
}
