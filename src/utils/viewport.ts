import { emit, world } from '../animations/world';

/**
 * Single resize authority. Mobile address bars change innerHeight while
 * scrolling; ignoring those small height-only changes keeps the world from
 * re-typesetting itself mid-gesture.
 */
export function initViewport() {
  const apply = () => {
    world.vw = window.innerWidth;
    world.vh = window.innerHeight;
    world.env.small = world.vw < 720;
    const cap = world.env.quality === 'low' ? 1 : world.env.small ? 1.75 : 2;
    world.dpr = Math.min(window.devicePixelRatio || 1, cap);
    document.documentElement.style.setProperty('--vh', `${world.vh * 0.01}px`);
    emit('resize');
  };
  apply();
  let raf = 0;
  const onResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (world.env.touch && w === world.vw && Math.abs(h - world.vh) < 140) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(apply);
  };
  window.addEventListener('resize', onResize);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', onResize);
  };
}
