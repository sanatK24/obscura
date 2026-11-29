import { useRef, useState } from 'react';
import { CHAPTERS, type Chapter } from '../data/content';
import { world } from '../animations/world';
import { travelTo } from '../animations/travel';
import { useTick, useWorldEvent } from '../hooks/useTick';
import { PRIORITY } from '../animations/engine';
import { drone } from '../utils/audio';
import { clamp } from '../utils/math';

/**
 * The typographic index. Four words that are also four switches: hovering a
 * phenomenon makes the whole world briefly obey it; choosing one travels
 * there through the aperture. Each word carries its own progress, written
 * in characters.
 */
const SEGS: Record<string, string[]> = {
  light: ['light', 'light-matter'],
  matter: ['matter', 'matter-sound'],
  sound: ['sound', 'sound-computation'],
  computation: ['computation', 'works'],
  practice: ['practice', 'coda'],
};
const BAR = 10;

export default function ChapterIndex() {
  const [active, setActive] = useState<string>('intro');
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  useWorldEvent('chapter', () => setActive(world.chapter));

  useTick(() => {
    [...CHAPTERS.map((c) => c.key as string), 'practice'].forEach((key, i) => {
      const el = bars.current[i];
      if (!el) return;
      const [a, b] = SEGS[key];
      const p = clamp(((world.seg[a] ?? 0) + clamp(world.seg[b] ?? 0)) / 2);
      const n = Math.round(p * BAR);
      const txt = '—'.repeat(n) + '·'.repeat(BAR - n);
      if (el.textContent !== txt) el.textContent = txt;
    });
  }, PRIORITY.overlay);

  const enter = (c: Chapter) => {
    world.hoverMode = c.key;
    drone.blip(520 + CHAPTERS.indexOf(c) * 140);
  };
  const leave = () => {
    if (!world.travelling) world.hoverMode = null;
  };

  return (
    <nav className="index" aria-label="Chapters">
      <ol>
        {CHAPTERS.map((c, i) => (
          <li key={c.key}>
            <a
              href={`#${c.target}`}
              className={`index__item${active === c.key ? ' is-active' : ''}`}
              data-cursor="interactive"
              aria-current={active === c.key ? 'step' : undefined}
              onPointerEnter={(e) => e.pointerType === 'mouse' && enter(c)}
              onPointerLeave={leave}
              onFocus={() => enter(c)}
              onBlur={leave}
              onClick={(e) => {
                e.preventDefault();
                travelTo(c.target, c.word, c.index, c.key);
              }}
            >
              <span className="index__no mono">{c.index}</span>
              <span className="index__word display">{c.word}</span>
              <span className="index__bar mono" aria-hidden="true" ref={(el) => (bars.current[i] = el)} />
            </a>
          </li>
        ))}
        <li>
          <a
            href="#practice"
            className={`index__item index__item--practice${active === 'practice' || active === 'coda' ? ' is-active' : ''}`}
            data-cursor="interactive"
            aria-current={active === 'practice' ? 'step' : undefined}
            onClick={(e) => {
              e.preventDefault();
              travelTo('practice', 'PRACTICE', '05', null, 0.02);
            }}
          >
            <span className="index__no mono">05</span>
            <span className="index__word display">PRACTICE</span>
            <span className="index__bar mono" aria-hidden="true" ref={(el) => (bars.current[4] = el)} />
          </a>
        </li>
      </ol>
    </nav>
  );
}
