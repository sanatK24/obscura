import { useRef } from 'react';
import gsap from 'gsap';
import { MATTER_COPY } from '../data/content';
import { useLayer } from '../hooks/useLayer';
import { seg } from '../animations/world';
import { fieldStats } from '../scenes/field/FieldRenderer';
import { smoothstep } from '../utils/math';
import { expose, shutter } from '../animations/typeMotion';
import ChapterMark from './ChapterMark';
import FieldNote from './FieldNote';

/**
 * 02 — MATTER
 *
 * The field typesets an eye. Its iris follows the lens; scrolling dilates the
 * pupil, contracts it, and finally closes the lids into a single line of
 * words — the string from which SOUND is plucked.
 */
export default function Matter() {
  const root = useRef<HTMLElement>(null);
  const pupil = useRef<HTMLSpanElement>(null);
  const words = useRef<HTMLSpanElement>(null);

  useLayer(
    root,
    'matter',
    () => {
      const p = seg('matter');
      return smoothstep(0.0, 0.06, p) * (1 - smoothstep(0.93, 1, p));
    },
    (tl, v) => {
      const q = gsap.utils.selector(root);
      expose(tl, q('.matter__title'), 0.14, v.reduced, 0.14);
      shutter(tl, q('.matter__title'), 0.78, v.reduced);
      expose(tl, q('.note'), 0.24, v.reduced, 0.1);
      shutter(tl, q('.note'), 0.76, v.reduced);
      tl.fromTo(q('.readout'), { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.12);
      tl.fromTo(
        q('.matter__closing'),
        { opacity: 0, letterSpacing: v.reduced ? '0.2em' : '0.6em' },
        { opacity: 1, letterSpacing: '0.2em', duration: 0.08 },
        0.84,
      );
    },
    () => {
      const mm = (fieldStats.pupil * 9.4).toFixed(1);
      if (pupil.current && pupil.current.textContent !== mm) pupil.current.textContent = mm;
      const w = fieldStats.eyeWords.toLocaleString('en-GB');
      if (words.current && words.current.textContent !== w) words.current.textContent = w;
    },
  );

  return (
    <section ref={root} id="chapter-matter" className="layer chapter matter" aria-labelledby="t-matter">
      <div className="frame">
        <ChapterMark id="t-matter" index="02" title="Matter">
          PUPIL Ø <span ref={pupil}>4.2</span> MM · <span ref={words}>0</span> WORDS
        </ChapterMark>
        <div className="frame__title">
          <p className="matter__title chapter__title serif">{MATTER_COPY.title}</p>
        </div>
        <FieldNote chapter="matter" />
      </div>
      <p className="matter__closing mono" aria-hidden="true">
        {MATTER_COPY.closing}
      </p>
    </section>
  );
}
