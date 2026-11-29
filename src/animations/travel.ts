import gsap from 'gsap';
import { world, type ModeId } from './world';
import { segmentScroll, teleport } from './scroll';
import { drone } from '../utils/audio';

/**
 * Spatial navigation. Choosing a chapter does not jump the page: the lens
 * dilates until it swallows the screen, the camera is moved while the
 * aperture is closed, and the lens contracts again on the new chapter.
 */
interface VeilEls {
  root: HTMLElement;
  word: HTMLElement;
  index: HTMLElement;
}

let els: VeilEls | null = null;
let tl: gsap.core.Timeline | null = null;

export function registerVeil(v: VeilEls | null) {
  els = v;
}

export function travelTo(segment: string, word: string, index: string, mode: ModeId | null, p = 0.02) {
  const target = segmentScroll(segment, p);
  if (!els) {
    teleport(target);
    return;
  }
  const { root, word: wordEl, index: indexEl } = els;
  tl?.kill();
  world.travelling = true;
  wordEl.textContent = word;
  indexEl.textContent = index;
  drone.blip(660);
  const L = world.lens;
  const diag = Math.hypot(world.vw, world.vh);
  const at = () => `${L.x.toFixed(0)}px ${L.y.toFixed(0)}px`;

  if (world.env.reduced) {
    tl = gsap
      .timeline({ onComplete: () => finish(root) })
      .set(root, { visibility: 'visible', clipPath: 'none', opacity: 0 })
      .set(wordEl, { scale: 1, opacity: 1, fontStretch: '100%' })
      .to(root, { opacity: 1, duration: 0.25, ease: 'power1.out' })
      .add(() => arrive(target, mode))
      .to(root, { opacity: 0, duration: 0.4, ease: 'power1.in', delay: 0.15 });
    return;
  }

  const r0 = Math.max(8, L.r);
  tl = gsap
    .timeline({ onComplete: () => finish(root) })
    .set(root, { visibility: 'visible', opacity: 1, clipPath: `circle(${r0}px at ${at()})` })
    .set(wordEl, { scale: 0.25, opacity: 0, fontStretch: '150%', letterSpacing: '0.4em' })
    .to(root, { clipPath: `circle(${diag}px at ${at()})`, duration: 0.7, ease: 'power3.in' }, 0)
    .to(wordEl, { scale: 1, opacity: 1, fontStretch: '62%', letterSpacing: '-0.02em', duration: 0.75, ease: 'power3.out' }, 0.1)
    .add(() => arrive(target, mode), 0.78)
    .to(wordEl, { scale: 2.6, opacity: 0, fontStretch: '50%', duration: 0.9, ease: 'power3.in' }, 0.95)
    .to(root, {
      clipPath: () => `circle(0px at ${world.vw / 2}px ${world.vh / 2}px)`,
      duration: 0.9,
      ease: 'power3.inOut',
    }, 0.95);
}

function arrive(target: number, mode: ModeId | null) {
  teleport(target);
  // the destination phenomenon is felt on arrival, briefly
  world.hoverMode = mode;
  setTimeout(() => {
    if (world.hoverMode === mode) world.hoverMode = null;
  }, 900);
}

function finish(root: HTMLElement) {
  gsap.set(root, { visibility: 'hidden' });
  world.travelling = false;
}
