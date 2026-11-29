import { world } from '../animations/world';

export function detectWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return false;
    const ok = typeof gl.getParameter === 'function';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return ok;
  } catch {
    return false;
  }
}

export function detectEnvironment() {
  const mm = (q: string) => (typeof matchMedia === 'function' ? matchMedia(q).matches : false);
  world.env.reduced = mm('(prefers-reduced-motion: reduce)');
  world.env.touch = mm('(hover: none), (pointer: coarse)');
  world.env.webgl = detectWebGL();
  world.env.small = window.innerWidth < 720;

  const nav = navigator as Navigator & { deviceMemory?: number };
  const lowCores = (navigator.hardwareConcurrency || 8) <= 4;
  const lowMem = (nav.deviceMemory ?? 8) <= 4;
  if (lowCores && lowMem) world.env.quality = 'low';

  const html = document.documentElement;
  html.classList.toggle('is-touch', world.env.touch);
  html.classList.toggle('is-reduced', world.env.reduced);
  html.classList.toggle('lens-cursor', !world.env.touch);
  html.classList.toggle('no-webgl', !world.env.webgl);
}

/** listen to OS-level changes in motion preference while the page is open */
export function watchReducedMotion(cb: (reduced: boolean) => void) {
  if (typeof matchMedia !== 'function') return () => {};
  const m = matchMedia('(prefers-reduced-motion: reduce)');
  const fn = () => cb(m.matches);
  m.addEventListener('change', fn);
  return () => m.removeEventListener('change', fn);
}
