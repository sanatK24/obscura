import { world, type ChapterId, type CursorKind, type ModeId } from './world';
import { onTick, PRIORITY } from './engine';
import { clamp, damp } from '../utils/math';

/**
 * THE OBSCURA LENS
 *
 * The visitor carries an optical instrument. Every typographic surface reads
 * the lens position and radius from here and decides what "being observed"
 * means for it: magnification in the field, illumination in the corridor,
 * an iris that follows it, resonance in sound, decompilation in code,
 * a parting veil over the plates.
 *
 * On touch screens the lens is held under the finger and, when released,
 * keeps scanning the world on its own so the concept never disappears.
 */

const CHAPTER_R: Record<ChapterId, number> = {
  intro: 1,
  light: 1.3,
  matter: 1.12,
  sound: 0.95,
  computation: 1.05,
  works: 1,
  practice: 1.05,
  coda: 1.15,
};

let keyboardUntil = 0;
let touchReleaseAt = -1e9;

export function lensBaseRadius() {
  const m = Math.min(world.vw, world.vh);
  return world.env.small ? clamp(world.vw * 0.27, 82, 130) : clamp(m * 0.16, 96, 176);
}

export function initLens() {
  const p = world.pointer;

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch' && !p.down) return;
    if (p.down) p.dragDX += e.clientX - p.x;
    p.x = e.clientX;
    p.y = e.clientY;
    p.active = true;
    p.lastMove = performance.now();
  };
  const onDown = (e: PointerEvent) => {
    p.down = true;
    p.dragDX = 0;
    p.x = e.clientX;
    p.y = e.clientY;
    p.active = true;
    p.lastMove = performance.now();
    if (e.pointerType !== 'touch') world.lens.pulse = 1;
  };
  const onUp = (e: PointerEvent) => {
    p.down = false;
    if (e.pointerType === 'touch') touchReleaseAt = performance.now();
  };
  const onLeave = () => {
    if (!world.env.touch) p.active = false;
  };
  const onOver = (e: PointerEvent) => {
    const el = (e.target as HTMLElement | null)?.closest?.('[data-cursor]') as HTMLElement | null;
    world.cursor = ((el?.dataset.cursor as CursorKind) || 'default');
  };
  const onFocus = (e: FocusEvent) => {
    const el = e.target as HTMLElement;
    if (!el || !el.matches?.(':focus-visible')) return;
    const r = el.getBoundingClientRect();
    p.x = r.left + r.width / 2;
    p.y = r.top + r.height / 2;
    keyboardUntil = performance.now() + 4000;
    p.active = true;
  };

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  window.addEventListener('pointercancel', onUp, { passive: true });
  document.addEventListener('pointerleave', onLeave);
  document.addEventListener('pointerover', onOver, { passive: true });
  document.addEventListener('focusin', onFocus);

  const off = onTick((dt, t) => {
    const L = world.lens;
    const now = performance.now();
    let tx = p.x;
    let ty = p.y;

    // autonomous scanning when nobody is holding the lens (touch, idle keyboard)
    const touchIdle = world.env.touch && !p.down && now - touchReleaseAt > 2600;
    const mouseAbsent = !world.env.touch && !p.active;
    if ((touchIdle || mouseAbsent) && now > keyboardUntil) {
      const s = t * (world.env.reduced ? 0.00009 : 0.00024);
      tx = world.vw * (0.5 + 0.3 * Math.sin(s * 1.3 + 0.4));
      ty = world.vh * (0.46 + 0.24 * Math.sin(s * 0.9 + 1.7));
    }

    const follow = world.env.touch ? (p.down ? 18 : 2.2) : p.active ? 14 : 2.2;
    L.x += (tx - L.x) * damp(follow, dt);
    L.y += (ty - L.y) * damp(follow, dt);

    // the lens breathes with scroll velocity: fast travel narrows it
    L.baseR = lensBaseRadius();
    const speed = Math.abs(world.scroll.vNorm);
    const modeBoost = 1 + world.modeW.light * 0.4 + world.modeW.matter * -0.12;
    const target =
      L.baseR * CHAPTER_R[world.chapter] * modeBoost * (1 - speed * 0.28) +
      L.expand * Math.hypot(world.vw, world.vh);
    L.r += (target - L.r) * damp(8, dt);
    L.pulse *= 1 - damp(5, dt);

    p.nx = (L.x / world.vw) * 2 - 1;
    p.ny = (L.y / world.vh) * 2 - 1;
  }, PRIORITY.input);

  return () => {
    off();
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    document.removeEventListener('pointerleave', onLeave);
    document.removeEventListener('pointerover', onOver);
    document.removeEventListener('focusin', onFocus);
  };
}

/** nav words reshape the environment; weights ease so modes cross-dissolve */
export function initModes() {
  const keys: ModeId[] = ['light', 'matter', 'sound', 'computation'];
  return onTick((dt) => {
    for (const k of keys) {
      const target = world.hoverMode === k ? 1 : 0;
      world.modeW[k] += (target - world.modeW[k]) * damp(target ? 3.2 : 2.2, dt);
    }
  }, PRIORITY.modes);
}
