import { useRef } from 'react';
import gsap from 'gsap';
import { PRACTICE } from '../data/content';
import { useLayer } from '../hooks/useLayer';
import { seg } from '../animations/world';
import { smoothstep } from '../utils/math';
import { expose, shutter, typeIn } from '../animations/typeMotion';
import { travelTo } from '../animations/travel';
import ChapterMark from './ChapterMark';

/**
 * 05 — PRACTICE
 *
 * What the four phenomena were for. Three pages in one frame, turned by
 * scroll: why the studio builds instruments, the three ways it works, and how
 * a commission happens — ending on the numbers and the way in.
 */
const PAGES = [
  { in: 0.04, out: 0.31 },
  { in: 0.36, out: 0.63 },
  { in: 0.68, out: 0.97 },
];

export default function Practice() {
  const root = useRef<HTMLElement>(null);
  const page = useRef<HTMLSpanElement>(null);

  useLayer(
    root,
    'practice',
    () => {
      const p = seg('practice');
      return smoothstep(0.0, 0.04, p) * (1 - smoothstep(0.97, 1, p));
    },
    (tl, v) => {
      const q = gsap.utils.selector(root);
      const pages = q('.practice__page');
      pages.forEach((el, i) => {
        const { in: a, out: b } = PAGES[i];
        tl.set(el, { visibility: 'visible' }, a);
        expose(tl, el.querySelectorAll('.practice__title'), a, v.reduced, 0.08);
        typeIn(tl, el.querySelectorAll('.practice__body, .practice__way, .practice__step'), a + 0.04, v.reduced, 0.1);
        expose(tl, el.querySelectorAll('.practice__fact, .practice__cta'), a + 0.1, v.reduced, 0.08);
        shutter(tl, el, b, v.reduced, 0.03);
        tl.set(el, { visibility: 'hidden' }, b + 0.03);
      });
    },
    (p) => {
      const i = p < PAGES[1].in ? 1 : p < PAGES[2].in ? 2 : 3;
      const txt = `${i} / 3`;
      if (page.current && page.current.textContent !== txt) page.current.textContent = txt;
    },
  );

  return (
    <section ref={root} id="chapter-practice" className="layer chapter practice" aria-labelledby="t-practice">
      <div className="frame">
        <ChapterMark id="t-practice" index="05" title="Practice" label="PRACTICE">
          <span ref={page}>1 / 3</span>
        </ChapterMark>
        <div className="practice__pages">
          {/* 1 — why */}
          <div className="practice__page practice__page--why">
            <h3 className="practice__title chapter__title serif">{PRACTICE.why}</h3>
            <p className="practice__body practice__thesis serif">{PRACTICE.thesis}</p>
          </div>

          {/* 2 — three ways */}
          <div className="practice__page practice__page--ways">
            <h3 className="practice__title chapter__title serif">{PRACTICE.waysTitle}</h3>
            <ol className="practice__ways">
              {PRACTICE.ways.map((w) => (
                <li key={w.no} className="practice__way">
                  <span className="practice__no mono">{w.no}</span>
                  <span className="practice__name display">{w.name}</span>
                  <span className="practice__text mono">{w.text}</span>
                  <span className="practice__time mono">{w.time}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* 3 — how a commission happens */}
          <div className="practice__page practice__page--process">
            <h3 className="practice__title chapter__title serif">{PRACTICE.processTitle}</h3>
            <ol className="practice__steps">
              {PRACTICE.steps.map(([name, text], i) => (
                <li key={name} className="practice__step">
                  <span className="practice__no mono">0{i + 1}</span>
                  <span className="practice__name display">{name}</span>
                  <span className="practice__text mono">{text}</span>
                </li>
              ))}
            </ol>
            <div className="practice__foot">
              <dl className="practice__facts">
                {PRACTICE.facts.map(([n, l]) => (
                  <div key={l} className="practice__fact">
                    <dt className="display">{n}</dt>
                    <dd className="mono">{l}</dd>
                  </div>
                ))}
              </dl>
              <button
                className="practice__cta mono"
                data-cursor="interactive"
                onClick={() => travelTo('coda', 'OBSCURA', '∞', null, 0.6)}
              >
                <span>Commission an instrument</span>
                <span className="note__arrow" aria-hidden="true">—›</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
