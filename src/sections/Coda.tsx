import { useRef, useState } from 'react';
import gsap from 'gsap';
import { CODA } from '../data/content';
import { useLayer } from '../hooks/useLayer';
import { seg, world } from '../animations/world';
import { travelTo } from '../animations/travel';
import { drone } from '../utils/audio';
import { smoothstep } from '../utils/math';
import ChapterMark from './ChapterMark';

/**
 * CODA — the field spells the studio's name. Entering OBSCURA opens the lens
 * until it is wider than the screen: the logotype is magnified into the
 * sentences it was made of, and the invitation to commission appears.
 */
export default function Coda() {
  const root = useRef<HTMLElement>(null);
  const [inside, setInside] = useState(false);

  useLayer(
    root,
    'coda',
    () => smoothstep(0.02, 0.2, seg('coda')),
    (tl, v) => {
      const q = gsap.utils.selector(root);
      tl.fromTo(q('.coda__enter'), { opacity: 0, y: v.reduced ? 0 : 20 }, { opacity: 1, y: 0, duration: 0.2, ease: 'expo.out' }, 0.3);
      tl.fromTo(q('.coda__foot'), { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.45);
    },
  );

  const toggle = () => {
    const next = !inside;
    setInside(next);
    world.entered = next;
    drone.blip(next ? 440 : 330);
    gsap.to(world.lens, {
      expand: next ? 1 : 0,
      duration: world.env.reduced ? 0.4 : 1.8,
      ease: next ? 'expo.inOut' : 'power3.inOut',
    });
    const q = gsap.utils.selector(root);
    gsap.to(q('.coda__inside > *'), {
      opacity: next ? 1 : 0,
      y: next ? 0 : 12,
      duration: 0.8,
      delay: next ? 0.9 : 0,
      stagger: 0.08,
    });
  };

  return (
    <section ref={root} id="chapter-coda" className={`layer chapter coda${inside ? ' is-inside' : ''}`} aria-labelledby="t-coda">
      <div className="frame frame--coda">
        <ChapterMark id="t-coda" index="∞" title="Commission an instrument" label="OBSCURA">
          COMMISSIONS OPEN · 2027
        </ChapterMark>
        <div id="coda-inside" className="coda__inside" aria-hidden={!inside}>
          <p className="coda__line serif">{CODA.inside}</p>
          <p className="coda__letter serif">
            {CODA.before}{' '}
            <a href={`mailto:${CODA.email}?subject=A%20phenomenon`} data-cursor="interactive" tabIndex={inside ? 0 : -1}>
              {CODA.email}
            </a>
            . {CODA.after}
          </p>
        </div>
        <button className="coda__enter" data-cursor="interactive" onClick={toggle} aria-expanded={inside} aria-controls="coda-inside">
          <span className="coda__enter-word display" aria-hidden="true">
            {(inside ? CODA.leave : CODA.enter).split('').map((c, i) => (
              <span key={i} style={{ ['--i' as string]: i }}>
                {c === ' ' ? ' ' : c}
              </span>
            ))}
          </span>
          <span className="coda__arrow mono" aria-hidden="true">
            {inside ? (
              <>
                <span className="coda__head">‹</span>
                <span className="coda__shaft">——————</span>
              </>
            ) : (
              <>
                <span className="coda__shaft">——————</span>
                <span className="coda__head">›</span>
              </>
            )}
          </span>
          <span className="sr-only">{inside ? 'Leave' : 'Enter OBSCURA and reveal how to commission an instrument'}</span>
        </button>
        <div className="coda__foot">
          <button className="coda__top mono" data-cursor="interactive" onClick={() => travelTo('aperture', 'OBSCURA', '00', null, 0)}>
            <span className="coda__up" aria-hidden="true">↑</span> {CODA.top}
          </button>
          <p className="coda__colophon mono">{CODA.colophon}</p>
        </div>
      </div>
    </section>
  );
}
