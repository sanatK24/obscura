import { useEffect, useRef } from 'react';
import { onTick, PRIORITY } from '../animations/engine';
import { on, seg, world } from '../animations/world';
import {
  blank, compress, decode, hold, matchLetters, spatial,
  type Letter, type Layout, type Pose, type StageCtx,
} from '../animations/choreography';
import { measureLetters } from './tokens';
import { clamp, smoothstep } from '../utils/math';
import { frameHeight, frameMetrics } from '../utils/frame';

/**
 * The chapter word. One set of letters carried through the whole journey:
 * the last letters of one phenomenon become the first letters of the next.
 */

type Script =
  | { kind: 'spatial' | 'compress' | 'decode'; from: string; to: string; p: number; o: number }
  | { kind: 'hold'; word: string; mode: 'matter' | 'sound' | 'computation'; p: number; o: number };

const SCRAMBLE = '01<>/{}#%&*+=ΔΣ∂λ';

function resolve(): Script | null {
  const sl = seg('light'), slm = seg('light-matter'), sm = seg('matter');
  const sms = seg('matter-sound'), ss = seg('sound'), ssc = seg('sound-computation');
  const sc = seg('computation'), sw = seg('works');
  if (slm >= 0 && slm < 1) return { kind: 'spatial', from: 'LIGHT', to: 'MATTER', p: slm, o: 1 };
  if (sl > 0.9 && slm < 0) return { kind: 'spatial', from: 'LIGHT', to: 'MATTER', p: 0, o: smoothstep(0.9, 0.97, sl) };
  if (sm >= 0 && sm < 1) {
    const dock = sm < 0.5 ? smoothstep(0.03, 0.16, sm) : 1 - smoothstep(0.84, 0.97, sm);
    return { kind: 'hold', word: 'MATTER', mode: 'matter', p: dock, o: 1 };
  }
  if (sms >= 0 && sms < 1) return { kind: 'compress', from: 'MATTER', to: 'SOUND', p: sms, o: 1 };
  if (ss >= 0 && ss < 1) return { kind: 'hold', word: 'SOUND', mode: 'sound', p: 0, o: 1 };
  if (ssc >= 0 && ssc < 1) return { kind: 'decode', from: 'SOUND', to: 'COMPUTATION', p: ssc, o: 1 };
  if (sc >= 0 && sc < 1) return { kind: 'hold', word: 'COMPUTATION', mode: 'computation', p: smoothstep(0.03, 0.18, sc), o: 1 };
  if (sw >= 0 && sw < 0.2) return { kind: 'hold', word: 'COMPUTATION', mode: 'computation', p: 1, o: 1 - smoothstep(0, 0.08, sw) };
  return null;
}

interface Built {
  key: string;
  letters: Letter[];
  spans: HTMLSpanElement[];
  ctx: StageCtx;
  last: { wd: number; wg: number; ch: string; tf: string; op: string }[];
}

export default function GlyphStage() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = ref.current!;
    let built: Built | null = null;
    const pose: Pose = blank();

    // SOUND is not docked: it lives in the frame's free image row, so it is
    // centred and sized on that row, never on the raw viewport
    let soundRow = { oy: 0, h: frameHeight() };
    const measureSoundRow = () => {
      const el = document.querySelector('#chapter-sound .frame__stage');
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.height > 0) soundRow = { oy: r.top + r.height / 2 - world.vh / 2, h: r.height };
    };
    const fitOf = (word: string) => {
      const m = measureLetters(word, 100);
      // SOUND is set with open tracking (x1.38) and swells with the signal
      const spread = word === 'SOUND' ? 1.55 : 1;
      const free = frameHeight();
      let px = Math.min(free * (world.env.small ? 0.26 : 0.36), (world.vw * (world.env.small ? 0.86 : 0.8) * 100) / (m.total * spread));
      if (word === 'SOUND') px = Math.min(px, soundRow.h * 0.56);
      return Math.max(px, 24);
    };
    const layoutFor = (word: string, S: number): Layout & { total: number } => {
      const m = measureLetters(word, 100);
      return { x: m.centers.map((c) => (c / 100) * S), s: fitOf(word) / S, total: (m.total / 100) * S };
    };

    const build = (from: string, to: string, key: string) => {
      stage.textContent = '';
      measureSoundRow();
      const S = Math.round(Math.max(fitOf(from), fitOf(to), 40));
      const la = layoutFor(from, S);
      const lb = layoutFor(to, S);
      const letters = from === to ? from.split('').map((c, i) => ({ char: c, a: i, b: i })) : matchLetters(from, to);
      const spans = letters.map((L) => {
        const s = document.createElement('span');
        s.className = 'glyph';
        s.textContent = L.char;
        s.style.fontSize = `${S}px`;
        stage.appendChild(s);
        return s;
      });
      // the docked label: tiny, in the reserved mark row, right after "02 —"
      const fm = frameMetrics();
      const dockPx = world.env.small ? 12 : world.vw >= 1800 ? 15 : 13;
      const ds = dockPx / S;
      const left = -world.vw / 2 + fm.dockX;
      const dock = { x: la.x.map((x) => left + la.total * ds * 0.5 + x * ds), y: -world.vh / 2 + fm.markY, s: ds };
      built = {
        key,
        letters,
        spans,
        last: letters.map(() => ({ wd: -1, wg: -1, ch: '', tf: '', op: '' })),
        ctx: {
          la, lb, nA: from.length, nB: to.length, S, vw: world.vw, vh: world.vh, t: 0,
          reduced: world.env.reduced, bands: world.audio.bands, level: 0, dock,
        },
      };
    };

    const offResize = on('resize', () => (built = null));

    const off = onTick((_dt, t) => {
      const sc = resolve();
      if (!sc) {
        if (stage.style.visibility !== 'hidden') stage.style.visibility = 'hidden';
        return;
      }
      const from = sc.kind === 'hold' ? sc.word : sc.from;
      const to = sc.kind === 'hold' ? sc.word : sc.to;
      const key = `${sc.kind}:${from}:${to}`;
      if (!built || built.key !== key) build(from, to, key);
      const b = built!;
      const so = (sc.o * world.intro).toFixed(3);
      if (stage.style.visibility !== 'visible') stage.style.visibility = 'visible';
      if (stage.style.opacity !== so) stage.style.opacity = so;
      // vertical home of the word: viewport centre, or the free row while SOUND speaks
      const so2 = soundRow.oy;
      const oy =
        sc.kind === 'hold' && sc.mode === 'sound' ? so2
          : sc.kind === 'compress' ? so2 * smoothstep(0.3, 0.6, sc.p)
            : sc.kind === 'decode' ? so2 * (1 - smoothstep(0.2, 0.7, sc.p))
              : 0;
      const tf0 = `translate3d(0,${oy.toFixed(1)}px,0)`;
      if (stage.style.transform !== tf0) stage.style.transform = tf0;
      const c = b.ctx;
      c.t = t;
      c.level = world.audio.level;
      c.reduced = world.env.reduced;
      const L = world.lens;
      const R = L.r * 1.7;
      const scrambleTick = Math.floor(t / 55);

      for (let i = 0; i < b.letters.length; i++) {
        const letter = b.letters[i];
        switch (sc.kind) {
          case 'spatial': spatial(letter, sc.p, c, pose); break;
          case 'compress': compress(letter, sc.p, c, pose); break;
          case 'decode': decode(letter, sc.p, c, pose); break;
          case 'hold': hold(letter, sc.p, c, pose, sc.mode); break;
        }
        const span = b.spans[i];
        // letters swell where the lens passes over them
        const sx = world.vw / 2 + pose.x, sy = world.vh / 2 + pose.y + oy;
        const d = Math.hypot(sx - L.x, sy - L.y);
        const f = clamp(1 - d / R) * (pose.s > 0.12 ? 1 : 0.2);
        const wd = Math.round(clamp(pose.wd + f * 46, 50, 150));
        const wg = Math.round(clamp(pose.wg + f * 160, 100, 900) / 10) * 10;
        const last = b.last[i];
        // only touch the style when the pose really changed: a still word costs nothing
        const tf =
          `translate3d(${pose.x.toFixed(1)}px,${pose.y.toFixed(1)}px,${pose.z.toFixed(1)}px) translate(-50%,-50%) ` +
          `rotateX(${pose.rx.toFixed(2)}deg) rotateY(${pose.ry.toFixed(2)}deg) rotateZ(${pose.rz.toFixed(2)}deg) ` +
          `scale(${pose.s.toFixed(4)},${(pose.s * pose.sy).toFixed(4)})`;
        if (tf !== last.tf) {
          span.style.transform = tf;
          last.tf = tf;
        }
        const op = pose.o.toFixed(3);
        if (op !== last.op) {
          span.style.opacity = op;
          last.op = op;
        }
        if (last.wd !== wd) {
          span.style.fontStretch = `${wd}%`;
          last.wd = wd;
        }
        if (last.wg !== wg) {
          span.style.fontWeight = String(wg);
          last.wg = wg;
        }
        const ch = pose.scr > 0.5 ? SCRAMBLE[(scrambleTick + i * 7) % SCRAMBLE.length] : letter.char;
        if (last.ch !== ch) {
          span.textContent = ch;
          last.ch = ch;
        }
      }
    }, PRIORITY.overlay);

    return () => {
      off();
      offResize();
      stage.textContent = '';
    };
  }, []);

  return <div ref={ref} className="glyph-stage" aria-hidden="true" />;
}
