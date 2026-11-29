import { useRef } from 'react';
import gsap from 'gsap';
import { LIGHT_LINES } from '../data/content';
import { useLayer } from '../hooks/useLayer';
import { seg, world } from '../animations/world';
import { clamp, smoothstep } from '../utils/math';
import { tunnelStats } from '../scenes/tunnel/tunnelLayout';
import { expose, shutter } from '../animations/typeMotion';
import ChapterMark from './ChapterMark';
import FieldNote from './FieldNote';

/**
 * 01 — LIGHT
 *
 * The camera travels the corridor. Statements arrive as scattered light and
 * focus into sentences; they are lit only where the lens shines on them. The
 * field note says what this chapter is for: rooms that develop light.
 */
export default function Light() {
  const root = useRef<HTMLElement>(null);
  const depth = useRef<HTMLSpanElement>(null);

  useLayer(
    root,
    'light',
    () => {
      const p = seg('light');
      return smoothstep(-0.04, 0.02, p) * (1 - smoothstep(0.96, 1.0, p));
    },
    (tl, v) => {
      const q = gsap.utils.selector(root);
      q('.light__line').forEach((el, i) => {
        const at = LIGHT_LINES[i].at;
        if (v.reduced) {
          tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.05 }, at);
          tl.to(el, { opacity: 0, duration: 0.05 }, at + 0.22);
          return;
        }
        tl.fromTo(
          el,
          { opacity: 0, letterSpacing: '0.9em', scaleX: 1.15, filter: 'blur(6px)' },
          { opacity: 1, letterSpacing: '-0.01em', scaleX: 1, filter: 'blur(0px)', duration: 0.09, ease: 'expo.out' },
          at,
        );
        shutter(tl, el, at + 0.22, false, 0.05);
      });
      expose(tl, q('.note'), 0.2, v.reduced, 0.1);
      shutter(tl, q('.note'), 0.9, v.reduced);
    },
    (p) => {
      // statements are lit by the lens like everything else in the corridor
      const L = world.lens;
      root.current?.querySelectorAll<HTMLElement>('.light__line').forEach((el) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--lx', `${(L.x - r.left).toFixed(0)}px`);
        el.style.setProperty('--ly', `${(L.y - r.top).toFixed(0)}px`);
        el.style.setProperty('--lr', `${(L.r * 1.5).toFixed(0)}px`);
      });
      const d = depth.current;
      if (!d) return;
      const ahead = Math.round((tunnelStats.words || 0) * clamp(1 - p));
      const txt = ahead > 1 ? `${ahead.toLocaleString('en-GB')} WORDS AHEAD` : 'ONE WORD LEFT';
      if (d.textContent !== txt) d.textContent = txt;
    },
  );

  return (
    <section ref={root} id="chapter-light" className="layer chapter light" aria-labelledby="t-light">
      <div className="frame frame--light">
        <ChapterMark id="t-light" index="01" title="Light" label="LIGHT">
          <span ref={depth} />
        </ChapterMark>
        {LIGHT_LINES.map((l, i) => (
          <p key={i} className={`light__line light__line--${i} serif`}>
            {l.text}
          </p>
        ))}
        <FieldNote chapter="light" />
      </div>
    </section>
  );
}
