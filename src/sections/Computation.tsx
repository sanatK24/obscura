import { useRef } from 'react';
import gsap from 'gsap';
import { COMPUTATION_COPY } from '../data/content';
import { useLayer } from '../hooks/useLayer';
import { seg } from '../animations/world';
import { fieldStats } from '../scenes/field/FieldRenderer';
import { smoothstep } from '../utils/math';
import { expose, shutter } from '../animations/typeMotion';
import ChapterMark from './ChapterMark';
import FieldNote from './FieldNote';

/**
 * 04 — COMPUTATION
 *
 * Every word becomes its own code and the field runs rule 110, seeded with
 * the bits of O-B-S-C-U-R-A. The lens writes into the newest generation and
 * decompiles: inside it, code returns to language.
 */
export default function Computation() {
  const root = useRef<HTMLElement>(null);
  const gen = useRef<HTMLSpanElement>(null);

  useLayer(
    root,
    'computation',
    () => {
      const p = seg('computation');
      return smoothstep(0.0, 0.05, p) * (1 - smoothstep(0.94, 1.0, p));
    },
    (tl, v) => {
      const q = gsap.utils.selector(root);
      const steps = v.reduced ? 1 : 9;
      // copy is typed in discrete steps, like a terminal, not faded
      q('.computation__title').forEach((el, i) => {
        tl.fromTo(
          el,
          { clipPath: 'inset(0 100% 0 0)' },
          { clipPath: 'inset(0 0% 0 0)', duration: 0.12, ease: `steps(${steps})` },
          0.1 + i * 0.1,
        );
      });
      expose(tl, q('.note'), 0.3, v.reduced, 0.1);
      shutter(tl, q('.computation__title, .note'), 0.88, v.reduced);
    },
    () => {
      const g = String(fieldStats.generation).padStart(6, '0');
      if (gen.current && gen.current.textContent !== g) gen.current.textContent = g;
    },
  );

  return (
    <section ref={root} id="chapter-computation" className="layer chapter computation" aria-labelledby="t-computation">
      <div className="frame">
        <ChapterMark id="t-computation" index="04" title="Computation">
          RULE 110 · GENERATION <span ref={gen}>000000</span>
        </ChapterMark>
        <div className="frame__title">
          <p className="computation__title chapter__title serif">{COMPUTATION_COPY.title}</p>
          <p className="computation__title computation__title--2 chapter__title serif">{COMPUTATION_COPY.title2}</p>
        </div>
        <FieldNote chapter="computation" />
      </div>
    </section>
  );
}
