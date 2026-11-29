import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { LOADER_LINES } from '../data/content';
import { world } from '../animations/world';

interface Props {
  ready: Promise<unknown>;
  onDone: () => void;
}

/**
 * Initialisation. Four measurements are taken, then the lines collapse into a
 * single filament of light which becomes the horizon the first word rises from.
 */
export default function Loader({ ready, onDone }: Props) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const lines = Array.from(el.querySelectorAll<HTMLElement>('.loader__line'));
    const values = Array.from(el.querySelectorAll<HTMLElement>('.loader__value'));
    const filament = el.querySelector<HTMLElement>('.loader__filament')!;
    const reduced = world.env.reduced;
    const step = reduced ? 0.18 : 0.42;
    let cancelled = false;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true });
      lines.forEach((line, i) => {
        const v = values[i];
        const final = v.dataset.final ?? '';
        tl.fromTo(
          line,
          { opacity: 0, letterSpacing: reduced ? '0.08em' : '0.6em' },
          { opacity: 1, letterSpacing: '0.08em', duration: step * 1.4, ease: 'expo.out' },
          i * step,
        );
        // the instrument settles on its reading
        const counter = { k: 0 };
        tl.to(
          counter,
          {
            k: 1,
            duration: step * 1.2,
            ease: 'none',
            onUpdate: () => {
              v.textContent =
                counter.k >= 1 ? final : final.replace(/[0-9]/g, () => String(Math.floor(Math.random() * 10)));
            },
          },
          i * step + 0.05,
        );
      });
      tl.add('collapse', lines.length * step + 0.25);
      tl.to(lines, { scaleY: 0.04, opacity: 0.9, duration: 0.35, ease: 'power3.in', stagger: 0.03 }, 'collapse');
      tl.to(lines, { y: (i) => (1.5 - i) * 26, duration: 0.35, ease: 'power3.in' }, 'collapse');
      tl.set(lines, { opacity: 0 }, 'collapse+=0.36');
      tl.fromTo(filament, { scaleX: 0.08, opacity: 1 }, { scaleX: 1, duration: 0.5, ease: 'expo.out' }, 'collapse+=0.34');
      tl.add(() => {
        if (!cancelled) onDone();
      }, 'collapse+=0.55');
      tl.to(filament, { scaleY: 0, opacity: 0, duration: 0.5, ease: 'power2.in' }, 'collapse+=0.7');
      tl.to(el, { autoAlpha: 0, duration: 0.4 }, 'collapse+=0.9');

      // the sequence plays up to the collapse, then waits for fonts (never long)
      tl.tweenTo(lines.length * step + 0.2).then(() =>
        ready.then(() => {
          if (!cancelled) tl.play();
        }),
      );
    }, el);

    return () => {
      cancelled = true;
      ctx.revert();
    };
  }, [ready, onDone]);

  return (
    <div ref={root} className="loader" role="status" aria-live="polite" aria-label="Entering OBSCURA">
      <div className="loader__lines">
        {LOADER_LINES.map(([label, value]) => (
          <p key={label} className="loader__line mono">
            <span>{label}</span>
            <span className="loader__dots" aria-hidden="true" />
            <span className="loader__value" data-final={value}>
              {value.replace(/[0-9]/g, '0')}
            </span>
          </p>
        ))}
      </div>
      <span className="loader__filament" aria-hidden="true" />
    </div>
  );
}
