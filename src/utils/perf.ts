import { emit, on, world } from '../animations/world';
import { onTick, PRIORITY } from '../animations/engine';

/**
 * Watches real frame times once the world is running. If the device cannot
 * hold ~40fps, the installation quietly lowers its density instead of
 * stuttering: fewer words, a lower pixel ratio, a thinner corridor.
 */
export function initPerfGuard() {
  let samples = 0;
  let total = 0;
  let slow = 0;
  let decided = world.env.quality === 'low';
  let armed = false;
  const offReady = on('ready', () => setTimeout(() => (armed = true), 1200));
  const off = onTick((dt) => {
    if (decided || !armed || document.hidden) return;
    samples++;
    total += dt;
    if (dt > 1 / 32) slow++;
    if (samples >= 150) {
      const avg = total / samples;
      if (avg > 1 / 42 || slow > samples * 0.35) {
        world.env.quality = 'low';
        world.dpr = Math.min(world.dpr, 1);
        emit('quality');
        emit('resize');
      }
      decided = true;
    }
  }, PRIORITY.input - 1);
  return () => {
    off();
    offReady();
  };
}
