import { useRef, useState } from 'react';
import gsap from 'gsap';
import { SOUND_COPY } from '../data/content';
import { useLayer } from '../hooks/useLayer';
import { useWorldEvent } from '../hooks/useTick';
import { seg, world } from '../animations/world';
import { drone } from '../utils/audio';
import { clamp, smoothstep } from '../utils/math';
import { expose, shutter, typeIn } from '../animations/typeMotion';
import ChapterMark from './ChapterMark';
import FieldNote from './FieldNote';

/**
 * 03 — SOUND
 *
 * The lines of words are strings. Their harmonics follow the visitor's drag;
 * their amplitude follows the drone when it is on, or a silent synthetic
 * signal when it is off. The chapter word S O U N D is a meter.
 */
export default function Sound() {
  const root = useRef<HTMLElement>(null);
  const hz = useRef<HTMLSpanElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(world.audio.on);
  useWorldEvent('audio', () => setOn(world.audio.on));
  const drag = useRef({ active: false, x: 0, start: 0 });

  useLayer(
    root,
    'sound',
    () => {
      const p = seg('sound');
      return smoothstep(-0.02, 0.05, p) * (1 - smoothstep(0.95, 1.0, p));
    },
    (tl, v) => {
      const q = gsap.utils.selector(root);
      expose(tl, q('.sound__title'), 0.06, v.reduced);
      typeIn(tl, q('.sound__listen'), 0.12, v.reduced, 0.06);
      expose(tl, q('.note'), 0.18, v.reduced, 0.1);
      shutter(tl, q('.sound__title, .note, .sound__listen'), 0.88, v.reduced);
    },
    () => {
      const f = (41.2 * Math.pow(2, world.audio.pitch * 2)).toFixed(2);
      if (hz.current && hz.current.textContent !== f) hz.current.textContent = f;
      // keep the slider honest for assistive technology
      const sl = surface.current;
      const now = String(Math.round(world.audio.pitch * 100));
      if (sl && sl.getAttribute('aria-valuenow') !== now) {
        sl.setAttribute('aria-valuenow', now);
        sl.setAttribute('aria-valuetext', `${f} hertz`);
      }
    },
  );

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    drag.current = { active: true, x: e.clientX, start: world.audio.pitch };
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current.active) return;
    world.audio.pitch = clamp(drag.current.start + (e.clientX - drag.current.x) / (world.vw * 0.8));
  };
  const onUp = () => (drag.current.active = false);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') world.audio.pitch = clamp(world.audio.pitch + 0.05);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') world.audio.pitch = clamp(world.audio.pitch - 0.05);
    else return;
    e.preventDefault();
  };

  return (
    <section ref={root} id="chapter-sound" className="layer chapter sound" aria-labelledby="t-sound">
      <div
        ref={surface}
        className="sound__surface"
        data-cursor="drag"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerLeave={onUp}
        role="slider"
        tabIndex={0}
        aria-label="Frequency of the strings"
        aria-valuemin={0}
        aria-valuemax={100}
        onKeyDown={onKey}
      />
      <div className="frame">
        <ChapterMark id="t-sound" index="03" title="Sound" label="SOUND">
          F₀ <span ref={hz}>41.20</span> HZ · {on ? 'LIVE SIGNAL' : 'SILENT SIGNAL'}
        </ChapterMark>
        <div className="frame__title">
          <p className="sound__title chapter__title serif">{SOUND_COPY.title}</p>
          <button
            className={`sound__listen display${on ? ' is-on' : ''}`}
            data-cursor="interactive"
            aria-pressed={on}
            onClick={() => drone.toggle()}
          >
            <span className="sound__listen-mark" aria-hidden="true">
              {on ? '◉' : '○'}
            </span>
            <span>{on ? SOUND_COPY.listening : SOUND_COPY.listen}</span>
          </button>
        </div>
        <div className="frame__stage" aria-hidden="true" />
        <FieldNote chapter="sound" />
      </div>
    </section>
  );
}
