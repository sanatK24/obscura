import gsap from 'gsap';
import { world } from './world';

/**
 * One loop to rule every animated surface. Everything that moves subscribes
 * here; nothing owns its own requestAnimationFrame.
 * Lower priority numbers run first (input → scroll → scenes → overlays).
 */
type Sub = { fn: (dt: number, t: number) => void; priority: number };

const subs: Sub[] = [];
let running = false;

// gsap reports time in seconds; the world speaks milliseconds
function loop(time: number, deltaTime: number) {
  const dt = Math.min(deltaTime / 1000, 1 / 20);
  const ms = time * 1000;
  world.time = ms;
  for (let i = 0; i < subs.length; i++) subs[i].fn(dt, ms);
}

export function onTick(fn: (dt: number, t: number) => void, priority = 0): () => void {
  const sub = { fn, priority };
  subs.push(sub);
  subs.sort((a, b) => a.priority - b.priority);
  return () => {
    const i = subs.indexOf(sub);
    if (i >= 0) subs.splice(i, 1);
  };
}

export function startEngine() {
  if (running) return;
  running = true;
  gsap.ticker.lagSmoothing(500, 33);
  gsap.ticker.add(loop);
}

export function stopEngine() {
  running = false;
  gsap.ticker.remove(loop);
}

export const PRIORITY = {
  input: -100,
  scroll: -90,
  modes: -80,
  scene: 0,
  overlay: 10,
  cursor: 20,
} as const;
