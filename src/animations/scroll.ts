import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SEGMENTS } from '../data/segments';
import { emit, world, type ChapterId } from './world';
import { onTick, PRIORITY } from './engine';
import { clamp, damp, smoothstep } from '../utils/math';

gsap.registerPlugin(ScrollTrigger);

/**
 * Scroll choreography backbone.
 *
 * The document is a tall, empty track. ScrollTrigger observes it and reports
 * position and velocity; the engine smooths that into one continuous "camera"
 * value from which every segment's progress is derived. Every layer reads the
 * same number, so DOM type, the 2D field and the WebGL corridor never drift
 * apart.
 */

const tops: number[] = [];
const spans: number[] = [];

export function layoutTrack(vh: number) {
  let acc = 0;
  SEGMENTS.forEach((s, i) => {
    tops[i] = acc * vh;
    const last = i === SEGMENTS.length - 1;
    spans[i] = Math.max(1, (last ? s.len - 1 : s.len) * vh);
    acc += s.len;
  });
  return acc * vh;
}

export function segmentTop(id: string) {
  const i = SEGMENTS.findIndex((s) => s.id === id);
  return i < 0 ? 0 : tops[i];
}

/** scroll position at which a segment reaches the given progress */
export function segmentScroll(id: string, p = 0) {
  const i = SEGMENTS.findIndex((s) => s.id === id);
  return i < 0 ? 0 : tops[i] + spans[i] * p;
}

export function initScroll(track: HTMLElement) {
  const st = ScrollTrigger.create({
    trigger: track,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      world.scroll.y = self.scroll();
      world.scroll.velocity = self.getVelocity();
    },
    onRefresh: (self) => {
      world.scroll.y = self.scroll();
      world.scroll.max = Math.max(1, ScrollTrigger.maxScroll(window));
    },
  });

  let lastChapter: ChapterId = world.chapter;

  const off = onTick((dt) => {
    const s = world.scroll;
    // inertia: the camera follows the scroll position like a heavy dolly
    const rate = world.env.reduced ? 16 : 7.5;
    s.sy += (s.y - s.sy) * damp(rate, dt);
    if (Math.abs(s.y - s.sy) < 0.05) s.sy = s.y;
    // velocity decays when the wheel stops (ScrollTrigger does not report zero)
    s.velocity *= 1 - damp(4, dt);
    const target = clamp(s.velocity / 4000, -1, 1);
    s.vNorm += (target - s.vNorm) * damp(6, dt);

    const y = s.sy;
    let active = 0;
    for (let i = 0; i < SEGMENTS.length; i++) {
      world.seg[SEGMENTS[i].id] = (y - tops[i]) / spans[i];
      if (y >= tops[i]) active = i;
    }

    const cur = SEGMENTS[active];
    const next = SEGMENTS[active + 1];
    const p = clamp(world.seg[cur.id]);
    world.segId = cur.id;
    const f = world.field;
    f.a = cur.formation;
    f.b = next ? next.formation : cur.formation;
    f.w = next && cur.blendAt < 1 ? smoothstep(cur.blendAt, 1, p) : 0;
    const alphaW = next ? smoothstep(Math.min(cur.blendAt, 0.8), 1, p) : 0;
    f.alpha = cur.fieldAlpha + ((next?.fieldAlpha ?? cur.fieldAlpha) - cur.fieldAlpha) * alphaW;

    // chapter flips halfway through a transition segment
    let chapter = cur.chapter;
    if (cur.id.includes('-') && p > 0.5 && next) chapter = next.chapter;
    if (chapter !== lastChapter) {
      lastChapter = chapter;
      world.chapter = chapter;
      emit('chapter');
    }
  }, PRIORITY.scroll);

  return () => {
    off();
    st.kill();
  };
}

/** jump the camera without flying through every chapter in between */
export function teleport(y: number) {
  window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
  world.scroll.y = y;
  world.scroll.sy = y;
  world.scroll.velocity = 0;
  ScrollTrigger.update();
}
