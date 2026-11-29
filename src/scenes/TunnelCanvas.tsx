import { useEffect, useRef } from 'react';
import { onTick, PRIORITY } from '../animations/engine';
import { on, seg, world } from '../animations/world';
import { clamp, smoothstep } from '../utils/math';
import type { TunnelLike } from './tunnel/TunnelScene';

/**
 * Hosts the corridor of LIGHT. Three.js is loaded lazily and only when WebGL
 * exists; otherwise a hand-projected 2D corridor takes its place.
 * The corridor is first seen through the gap between OBS and CURA.
 */
export default function TunnelCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let scene: TunnelLike | null = null;
    let disposed = false;
    let el: HTMLCanvasElement | null = null;
    const offs: (() => void)[] = [];

    const count = () => (world.env.small ? 1300 : world.env.quality === 'low' ? 1400 : 2800);

    const mountFallback = async () => {
      const { TunnelFallback } = await import('./tunnel/TunnelFallback');
      if (disposed) return;
      if (ref.current) ref.current.style.display = 'none';
      el = fallbackRef.current!;
      el.style.display = 'block';
      scene?.dispose();
      scene = new TunnelFallback(el, Math.min(700, count()));
      scene.resize(world.vw, world.vh, world.dpr);
    };

    const mount = async () => {
      if (!world.env.webgl) return mountFallback();
      try {
        const { TunnelScene } = await import('./tunnel/TunnelScene');
        if (disposed) return;
        el = ref.current!;
        const s = new TunnelScene(el, count());
        s.onLost = () => {
          world.env.webgl = false;
          mountFallback();
        };
        scene = s;
        scene.resize(world.vw, world.vh, Math.min(world.dpr, world.env.small ? 1.5 : 1.75));
        offs.push(on('quality', () => (s as unknown as { setDensity(f: number): void }).setDensity(0.5)));
      } catch {
        world.env.webgl = false;
        mountFallback();
      }
    };
    mount();

    offs.push(
      on('resize', () => scene?.resize(world.vw, world.vh, Math.min(world.dpr, world.env.small ? 1.5 : 1.75))),
      onTick((dt, t) => {
        if (!scene || !el) return;
        const pa = seg('aperture');
        const plm = seg('light-matter');
        const opacity = smoothstep(0.32, 0.72, pa) * (1 - smoothstep(0.04, 0.2, plm)) * world.intro;
        const visible = opacity > 0.002;
        el.style.visibility = visible ? 'visible' : 'hidden';
        if (!visible) return;
        // the aperture: the corridor is revealed through the gap between the letters
        const open = smoothstep(0.24, 0.86, pa);
        const inset = (1 - open) * 50;
        const insetY = (1 - open) * (world.env.small ? 38 : 22);
        el.style.clipPath = open >= 0.999 ? 'none' : world.env.small
          ? `inset(${inset}% 0 ${inset}% 0)`
          : `inset(${insetY}% ${inset}% ${insetY}% ${inset}%)`;
        scene.render(clamp(seg('light') + plm * 0.04), dt, t, opacity);
      }, PRIORITY.scene + 1),
    );

    return () => {
      disposed = true;
      offs.forEach((o) => o());
      scene?.dispose();
    };
  }, []);

  return (
    <>
      <canvas ref={ref} className="layer layer--tunnel" aria-hidden="true" />
      <canvas ref={fallbackRef} className="layer layer--tunnel" aria-hidden="true" style={{ display: 'none' }} />
    </>
  );
}
