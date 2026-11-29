import { useRef, useState } from 'react';
import { world } from '../animations/world';
import { drone } from '../utils/audio';
import { travelTo } from '../animations/travel';
import { useTick, useWorldEvent } from '../hooks/useTick';
import { PRIORITY } from '../animations/engine';

/**
 * The only persistent interface: the wordmark (which returns to the
 * aperture) and the sound control. Both are type, both answer in type.
 */
export default function TopBar() {
  const [on, setOn] = useState(false);
  const meter = useRef<HTMLSpanElement>(null);
  useWorldEvent('audio', () => setOn(world.audio.on));

  // the label of the sound control is itself a level meter
  useTick(() => {
    const m = meter.current;
    if (!m) return;
    const lvl = world.audio.on ? world.audio.level : 0;
    m.style.letterSpacing = `${(0.04 + lvl * 0.5).toFixed(3)}em`;
    m.style.fontStretch = `${Math.round(100 + lvl * 50)}%`;
  }, PRIORITY.overlay);

  return (
    <header className="topbar">
      <button
        className="wordmark display"
        data-cursor="interactive"
        onClick={() => travelTo('aperture', 'OBSCURA', '00', null, 0)}
        aria-label="OBSCURA — return to the beginning"
      >
        <span aria-hidden="true">OBSCURA</span>
      </button>
      <div className="topbar__right">
      <button
        className="topbar__commission mono"
        data-cursor="interactive"
        onClick={() => travelTo('practice', 'PRACTICE', '05', null, 0.7)}
      >
        <span>Commission</span>
        <span className="topbar__arrow" aria-hidden="true">—›</span>
      </button>
      <button
        className={`sound-toggle mono${on ? ' is-on' : ''}`}
        data-cursor="interactive"
        aria-pressed={on}
        aria-label={on ? 'Sound on. Press to mute.' : 'Sound off. Press to listen.'}
        onClick={() => drone.toggle()}
      >
        <span aria-hidden="true" className="sound-toggle__dot">{on ? '◉' : '○'}</span>
        <span ref={meter} aria-hidden="true">{on ? 'SOUND ON' : 'SOUND OFF'}</span>
      </button>
      </div>
    </header>
  );
}
