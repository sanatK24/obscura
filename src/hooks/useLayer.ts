import { useEffect, useRef, type RefObject } from 'react';
import gsap from 'gsap';
import { onTick, PRIORITY } from '../animations/engine';
import { on, world } from '../animations/world';
import { clamp } from '../utils/math';

export interface LayerVariant {
  small: boolean;
  reduced: boolean;
}

/**
 * Binds a fixed DOM layer to a stretch of the scroll track.
 *
 * `build` describes a paused GSAP timeline of duration 1 that is scrubbed by
 * the segment's smoothed progress — DOM typography therefore moves on exactly
 * the same clock as the canvases. Timelines are rebuilt per layout variant
 * (narrow / wide / reduced motion) via gsap.matchMedia and fully reverted on
 * unmount.
 */
export function useLayer(
  scope: RefObject<HTMLElement>,
  segment: string,
  opacity: () => number,
  build?: (tl: gsap.core.Timeline, v: LayerVariant) => void,
  each?: (p: number, dt: number, t: number) => void,
) {
  const buildRef = useRef(build);
  const eachRef = useRef(each);
  const opRef = useRef(opacity);
  buildRef.current = build;
  eachRef.current = each;
  opRef.current = opacity;

  useEffect(() => {
    const el = scope.current!;
    let tl: gsap.core.Timeline | null = null;
    const mm = gsap.matchMedia(el);
    const make = () => {
      mm.revert();
      mm.add(
        { all: '(min-width: 0px)', small: '(max-width: 719px)', reduced: '(prefers-reduced-motion: reduce)' },
        (ctx) => {
          const c = ctx.conditions as { small: boolean; reduced: boolean };
          tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
          buildRef.current?.(tl, { small: c.small, reduced: c.reduced });
          // make sure the timeline spans exactly 0..1
          if (tl.duration() < 1) tl.to({}, { duration: 1 - tl.duration() });
          return () => {
            tl?.kill();
            tl = null;
          };
        },
      );
    };
    make();
    const offResize = on('resize', make);
    let lastVis = '';
    const off = onTick((dt, t) => {
      const o = clamp(opRef.current()) * world.intro;
      const vis = o > 0.001 ? 'visible' : 'hidden';
      if (vis !== lastVis) {
        el.style.visibility = vis;
        lastVis = vis;
      }
      if (vis === 'hidden') return;
      el.style.opacity = o.toFixed(3);
      const p = clamp(world.seg[segment] ?? 0);
      if (tl) tl.progress(p);
      eachRef.current?.(p, dt, t);
    }, PRIORITY.overlay);
    return () => {
      off();
      offResize();
      mm.revert();
    };
  }, [scope, segment]);
}
