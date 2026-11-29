import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { HERO } from '../data/content';
import { useLayer } from '../hooks/useLayer';
import { useWorldEvent } from '../hooks/useTick';
import { seg, world } from '../animations/world';
import { measureLetters } from '../typography/tokens';
import { clamp } from '../utils/math';

/**
 * 00 — THE APERTURE
 *
 * The name is the door. Scrolling pries OBS from CURA; the gap between the
 * letters is the first window into the corridor of LIGHT, and the manifesto
 * is written inside the gap. The letters compress into pillars and pass the
 * camera as it enters.
 */
const LEFT = 'OBS'.split('');
const RIGHT = 'CURA'.split('');

export default function Aperture() {
  const root = useRef<HTMLElement>(null);
  const letters = useRef<HTMLSpanElement[]>([]);
  const rects = useRef<DOMRect[]>([]);
  const geo = useRef({ sy: -1, frame: 0 });
  const lastLw = useRef<string[]>([]);

  const size = () => {
    const el = root.current;
    if (!el) return;
    const small = world.vw < 720;
    const m = measureLetters(small ? 'CURA' : 'OBSCURA', 100);
    const px = Math.min((world.vw * (small ? 0.88 : 0.95) * 100) / m.total, world.vh * (small ? 0.3 : 0.62));
    el.style.setProperty('--hero-size', `${px.toFixed(1)}px`);
  };
  useEffect(size, []);
  useWorldEvent('resize', size);

  // entrance: the letters rise out of the loader's filament
  useWorldEvent('ready', () => {
    const rise = root.current?.querySelectorAll('.aperture__rise');
    if (!rise) return;
    gsap.fromTo(
      rise,
      { scaleY: 0.02, opacity: 0.4 },
      {
        scaleY: 1,
        opacity: 1,
        duration: world.env.reduced ? 0.5 : 1.25,
        ease: 'expo.out',
        stagger: { each: 0.05, from: 'center' },
      },
    );
    gsap.fromTo(
      root.current!.querySelectorAll('.aperture__meta'),
      { opacity: 0 },
      { opacity: 1, duration: 1, delay: 0.6, stagger: 0.1 },
    );
  });

  useLayer(
    root,
    'aperture',
    () => (seg('aperture') < 0.995 ? 1 : 0),
    (tl, v) => {
      const q = gsap.utils.selector(root);
      const [l, r] = [q('.aperture__half--l'), q('.aperture__half--r')];
      // each half is anchored to the centre line by its inner edge, so the
      // aperture always opens around the middle whatever the letter widths
      const px = parseFloat(root.current!.style.getPropertyValue('--hero-size')) || 120;
      const mO = measureLetters('OBS', px), mAll = measureLetters('OBSCURA', px);
      const split = v.small ? 0 : -mAll.total / 2 + mO.total;
      const axis = v.small ? 'y' : 'x';
      const manW = v.small ? 0 : Math.min(world.vw * 0.34, 440);
      const gap = v.small ? world.vh * 0.17 : Math.max(world.vw * 0.17, manW / 2 + 36);
      if (v.small) {
        gsap.set(l, { xPercent: -50, y: 0 });
        gsap.set(r, { xPercent: -50, y: 0 });
      } else {
        gsap.set(l, { yPercent: -50, x: split });
        gsap.set(r, { yPercent: -50, x: split });
      }
      // the cue does what it says: its letters open apart as the aperture does
      tl.to(q('.aperture__cue'), { letterSpacing: v.small ? '0.32em' : '1.4em', opacity: 0, duration: 0.1, ease: 'power2.in' }, 0);
      tl.to(q('.aperture__phen'), { opacity: 0, y: -10, duration: 0.08 }, 0.14);
      tl.to(l, { [axis]: -gap, duration: 0.42, ease: 'power2.inOut' }, 0.04);
      tl.to(r, { [axis]: gap, duration: 0.42, ease: 'power2.inOut' }, 0.04);
      tl.to([l, r], { '--wd': 54, duration: 0.5, ease: 'power1.inOut' }, 0.22);
      if (!v.reduced) {
        const far = v.small ? world.vh * 0.7 : world.vw * 0.72;
        tl.to(l, { [axis]: -far, scale: 1.9, duration: 0.5, ease: 'power3.in' }, 0.5);
        tl.to(r, { [axis]: far, scale: 1.9, duration: 0.5, ease: 'power3.in' }, 0.5);
      } else {
        tl.to([l, r], { opacity: 0, duration: 0.3 }, 0.62);
      }
      const man = q('.aperture__manifesto');
      tl.fromTo(
        man,
        { clipPath: v.small ? 'inset(50% 0% 50% 0%)' : 'inset(0% 50% 0% 50%)', opacity: 0.2 },
        { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, duration: 0.3, ease: 'power2.out' },
        0.12,
      );
      tl.to(man, { letterSpacing: '0.32em', opacity: 0, filter: 'blur(0px)', duration: 0.2, ease: 'power2.in' }, 0.56);
      tl.fromTo(q('.aperture__kicker'), { opacity: 0 }, { opacity: 1, duration: 0.15 }, 0.2);
      tl.to(q('.aperture__kicker'), { opacity: 0, duration: 0.1 }, 0.52);
    },
    () => {
      // letters swell under the lens and shove their neighbours: they have mass
      const els = letters.current;
      const L = world.lens;
      const R = L.r * 1.9;
      // geometry is re-measured only when the scroll moved the letters (or
      // every few frames while they settle), never as a per-frame forced layout
      const sy = world.scroll.sy;
      geo.current.frame++;
      if (Math.abs(sy - geo.current.sy) > 0.5 || geo.current.frame % 8 === 0 || rects.current.length !== els.length) {
        geo.current.sy = sy;
        for (let i = 0; i < els.length; i++) rects.current[i] = els[i].getBoundingClientRect();
      }
      for (let i = 0; i < els.length; i++) {
        const b = rects.current[i];
        const d = Math.hypot(b.left + b.width / 2 - L.x, b.top + b.height / 2 - L.y);
        const f = clamp(1 - d / R);
        const lw = (f * f * 40).toFixed(1);
        if (lw === lastLw.current[i]) continue;
        lastLw.current[i] = lw;
        els[i].style.setProperty('--lw', lw);
        els[i].style.setProperty('--lg', (f * 120).toFixed(0));
      }
    },
  );

  const letter = (ch: string, i: number) => (
    <span key={i} className="aperture__letter" ref={(el) => el && (letters.current[i] = el)}>
      <span className="aperture__rise">{ch}</span>
    </span>
  );

  return (
    <section ref={root} className="layer chapter aperture" aria-labelledby="t-aperture">
      <h1 id="t-aperture" className="sr-only">
        OBSCURA — {HERO.kicker.replace('N° 000 — ', '')}. {HERO.purpose} {HERO.manifesto}
      </h1>
      <div className="aperture__word display" aria-hidden="true">
        <span className="aperture__half aperture__half--l">{LEFT.map((c, i) => letter(c, i))}</span>
        <span className="aperture__half aperture__half--r">{RIGHT.map((c, i) => letter(c, i + LEFT.length))}</span>
      </div>
      <p className="aperture__kicker mono" aria-hidden="true">{HERO.kicker}</p>
      <p className="aperture__meta aperture__phen serif" aria-hidden="true">{HERO.purpose}</p>
      <p className="aperture__manifesto serif" aria-hidden="true">{HERO.manifesto}</p>
      <p className="aperture__meta aperture__cue-wrap mono" aria-hidden="true">
        <span className="aperture__cue">{HERO.cue}</span>
      </p>
    </section>
  );
}
