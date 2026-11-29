import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { CHAPTERS, WORKS, WORKS_COPY } from '../data/content';
import { useLayer } from '../hooks/useLayer';
import { seg, world } from '../animations/world';
import { PlateRenderer } from '../scenes/plate/PlateRenderer';
import { useWorldEvent } from '../hooks/useTick';
import { clamp, smoothstep } from '../utils/math';
import { expose, shutter } from '../animations/typeMotion';
import ChapterMark from './ChapterMark';

/**
 * EVIDENCE — four instruments, one per phenomenon.
 *
 * The index of works is the only list on the site. Scrolling turns the
 * pages; pointing at a title chooses it. Each plate is veiled in its own
 * description and the lens parts the words. The caption says where the
 * instrument lives and for whom it was made.
 */
export default function Works() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const plate = useRef<PlateRenderer | null>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const pinned = useRef<number | null>(null);
  const rect = useRef<{ r: DOMRect | null; at: number }>({ r: null, at: 0 });

  useEffect(() => {
    const c = canvas.current!;
    try {
      plate.current = new PlateRenderer(c);
    } catch {
      return;
    }
    const size = () => {
      const r = c.getBoundingClientRect();
      rect.current.r = null;
      plate.current?.resize(r.width, r.height, Math.min(world.dpr, 2));
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(c);
    return () => {
      ro.disconnect();
      plate.current?.dispose();
      plate.current = null;
    };
  }, []);

  useWorldEvent('resize', () => {
    const r = canvas.current?.getBoundingClientRect();
    rect.current.r = null;
    if (r) plate.current?.resize(r.width, r.height, Math.min(world.dpr, 2));
  });

  const choose = (i: number) => {
    if (activeRef.current === i) return;
    activeRef.current = i;
    setActive(i);
    plate.current?.setWork(WORKS[i]);
  };

  useLayer(
    root,
    'works',
    () => {
      const p = seg('works');
      return smoothstep(0.0, 0.07, p) * (1 - smoothstep(0.9, 0.99, p));
    },
    (tl, v) => {
      const q = gsap.utils.selector(root);
      expose(tl, q('.works__title'), 0.05, v.reduced, 0.1);
      tl.fromTo(
        q('.works__item'),
        { opacity: 0, '--wd': 150 },
        { opacity: 1, '--wd': 100, duration: 0.1, stagger: 0.025, ease: 'expo.out' },
        0.06,
      );
      tl.fromTo(
        q('.works__plate-wrap'),
        { clipPath: 'inset(50% 0 50% 0)' },
        { clipPath: 'inset(0% 0 0% 0)', duration: 0.12, ease: 'power3.out' },
        0.08,
      );
      expose(tl, q('.works__caption'), 0.12, v.reduced, 0.08);
      tl.to(q('.works__plate-wrap'), { clipPath: 'inset(50% 0 50% 0)', duration: 0.08, ease: 'power3.in' }, 0.86);
      shutter(tl, q('.works__title, .works__item, .works__caption'), 0.86, v.reduced);
    },
    (p, dt, t) => {
      // the pages turn with the scroll unless the visitor has chosen one
      if (pinned.current === null) choose(Math.min(WORKS.length - 1, Math.floor(clamp((p - 0.1) / 0.72) * WORKS.length)));
      const c = canvas.current;
      if (!c || !plate.current) return;
      if (!rect.current.r || t - rect.current.at > 250) {
        rect.current.r = c.getBoundingClientRect();
        rect.current.at = t;
      }
      plate.current.render(dt, rect.current.r);
    },
  );

  const w = WORKS[active];
  const phen = CHAPTERS.find((c) => c.key === w.chapter)!;

  return (
    <section ref={root} id="chapter-works" className="layer chapter works" aria-labelledby="t-works">
      <div className="frame">
        <ChapterMark id="t-works-mark" index="∴" title="Evidence" label={WORKS_COPY.label.toUpperCase()}>
          {w.no} / {WORKS.length} · {phen.word}
        </ChapterMark>
        <div className="frame__title">
          <h2 id="t-works" className="works__title chapter__title serif">
            {WORKS_COPY.title}
          </h2>
        </div>
        <div className="works__body">
          <ol className="works__list" aria-label="Instruments">
            {WORKS.map((work, i) => (
              <li key={work.id}>
                <button
                  className={`works__item${i === active ? ' is-active' : ''}`}
                  data-cursor="interactive"
                  aria-pressed={i === active}
                  aria-describedby="works-caption"
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'mouse') return;
                    pinned.current = i;
                    choose(i);
                  }}
                  onPointerLeave={() => (pinned.current = null)}
                  onFocus={() => {
                    pinned.current = i;
                    choose(i);
                  }}
                  onBlur={() => (pinned.current = null)}
                  onClick={() => {
                    pinned.current = pinned.current === i && world.env.touch ? null : i;
                    choose(i);
                  }}
                >
                  <span className="works__no mono">{work.no}</span>
                  <span className="works__name display">{work.title}</span>
                  <span className="works__year mono">
                    {work.year} · {CHAPTERS.find((c) => c.key === work.chapter)!.word}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <figure className="works__plate">
            <div className="works__plate-wrap" data-cursor="space">
              <canvas ref={canvas} className="works__canvas" role="img" aria-label={`Plate: ${w.title}. ${w.medium}`} />
            </div>
            <figcaption id="works-caption" className="works__caption">
              <p className="serif works__medium">{w.medium}</p>
              <dl className="works__facts">
                <div>
                  <dt className="mono">Site</dt>
                  <dd className="mono">{w.site}</dd>
                </div>
                <div>
                  <dt className="mono">Form</dt>
                  <dd className="mono">{w.mode}</dd>
                </div>
                <div>
                  <dt className="mono">Made of</dt>
                  <dd className="mono">{w.note}</dd>
                </div>
              </dl>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
