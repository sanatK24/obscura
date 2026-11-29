import { useEffect, useRef } from 'react';
import { SEGMENTS } from '../data/segments';
import { initScroll, layoutTrack } from '../animations/scroll';
import { on, world } from '../animations/world';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * The scroll track: an empty column whose only job is to be long. Each
 * segment marker is an anchor, so #light, #matter … still work as URLs
 * and the browser keeps native scrolling, keyboard paging and scrollbars.
 */
export default function Track() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const apply = () => {
      const total = layoutTrack(world.vh);
      el.style.height = `${total}px`;
      let acc = 0;
      Array.from(el.children).forEach((c, i) => {
        const h = SEGMENTS[i].len * world.vh;
        (c as HTMLElement).style.top = `${acc}px`;
        (c as HTMLElement).style.height = `${h}px`;
        acc += h;
      });
      ScrollTrigger.refresh();
    };
    apply();
    const kill = initScroll(el);
    const off = on('resize', apply);
    // honour deep links such as /#sound
    const hash = location.hash.slice(1);
    if (hash) {
      const i = SEGMENTS.findIndex((s) => s.id === hash);
      if (i >= 0) requestAnimationFrame(() => window.scrollTo(0, (el.children[i] as HTMLElement).offsetTop));
    }
    return () => {
      off();
      kill();
    };
  }, []);

  return (
    <div ref={ref} className="track" aria-hidden="true">
      {SEGMENTS.map((s) => (
        <div key={s.id} id={s.id} className="track__seg" />
      ))}
    </div>
  );
}
