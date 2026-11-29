import { useEffect, useRef } from 'react';
import { onTick, PRIORITY } from '../animations/engine';
import { world, type ChapterId, type CursorKind } from '../animations/world';

/**
 * The visible half of the lens.
 *
 * The rim of the optic is not a drawn circle: it is a line of type set on a
 * circular path, and it says what the lens does in this chapter. It turns
 * with the scroll and tightens or loosens its tracking as the lens breathes.
 * A precise core glyph follows the pointer and names what is under it.
 */
const GLYPH: Record<CursorKind, string> = {
  default: '•',
  text: '○',
  interactive: '◉',
  space: '+',
  drag: '↔',
};

const RIM: Record<ChapterId, string> = {
  intro: 'OBSCURA · AN INSTRUMENT FOR LOOKING CLOSER · ',
  light: 'LIGHT · THE ONLY LIGHT IN THIS CORRIDOR · ',
  matter: 'MATTER · THE EYE FOLLOWS THE LENS · ',
  sound: 'SOUND · DRAG ACROSS THE STRINGS · ',
  computation: 'COMPUTATION · CODE RETURNS TO LANGUAGE · ',
  works: 'EVIDENCE · THE WORDS PART FOR THE LENS · ',
  practice: 'PRACTICE · FOR MUSEUMS, ARCHITECTURE AND SCIENCE · ',
  coda: 'OBSCURA · COMMISSIONS OPEN FOR 2027 · ',
};

const RIM_TOUCH: Partial<Record<ChapterId, string>> = {
  light: 'LIGHT · TOUCH TO HOLD THE LIGHT · ',
  matter: 'MATTER · TOUCH AND THE EYE FOLLOWS · ',
  works: 'EVIDENCE · DRAG TO PART THE WORDS · ',
};

const WORD: Record<ChapterId, string> = {
  intro: 'OBSCURA',
  light: 'LIGHT',
  matter: 'MATTER',
  sound: 'SOUND',
  computation: 'COMPUTATION',
  works: 'EVIDENCE',
  practice: 'PRACTICE',
  coda: 'OBSCURA',
};

const CHAR_W = 8.4; // px of path per rim character at 9px mono

export default function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const text = useRef<SVGTextPathElement>(null);
  const group = useRef<SVGGElement>(null);
  const core = useRef<HTMLDivElement>(null);
  const letter = useRef<HTMLSpanElement>(null);
  const meta = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let lastGlyph = '';
    let lastLetter = '';
    let lastKind: CursorKind | '' = '';
    let lastR = -1;
    let lastPhrase = '';
    let lastChapter: ChapterId | '' = '';
    let spin = 0;
    return onTick((dt, t) => {
      const r = ring.current, c = core.current;
      if (!r || !c || !path.current || !text.current || !group.current) return;
      const L = world.lens;
      const hide = world.travelling || L.expand > 0.04;
      const op = hide ? 0 : Math.min(1, world.intro * 1.5);
      r.style.transform = `translate3d(${L.x.toFixed(1)}px, ${L.y.toFixed(1)}px, 0)`;
      r.style.opacity = op.toFixed(3);

      // rim geometry follows the radius; rebuilt only when it really changes
      const rad = Math.max(30, Math.min(290, L.r + 10));
      if (Math.abs(rad - lastR) > 0.6 || world.chapter !== lastChapter) {
        lastR = rad;
        lastChapter = world.chapter;
        path.current.setAttribute('d', `M 0,${-rad} a ${rad},${rad} 0 1,1 0,${2 * rad} a ${rad},${rad} 0 1,1 0,${-2 * rad}`);
        const circ = 2 * Math.PI * rad;
        const base = (world.env.touch && RIM_TOUCH[world.chapter]) || RIM[world.chapter];
        const reps = Math.max(1, Math.floor(circ / CHAR_W / base.length));
        const phrase = base.repeat(reps);
        if (phrase !== lastPhrase) {
          text.current.textContent = phrase;
          lastPhrase = phrase;
        }
        text.current.setAttribute('textLength', (circ * 0.995).toFixed(1));
      }
      // the rim turns with travel: scrolling literally winds the lens
      spin += (world.env.reduced ? 0 : 6 + world.scroll.vNorm * 140) * dt;
      group.current.setAttribute('transform', `rotate(${spin.toFixed(2)})`);

      if (meta.current) {
        const k = rad * 0.7071;
        meta.current.style.transform = `translate3d(${(L.x + k).toFixed(1)}px, ${(L.y - k).toFixed(1)}px, 0)`;
        meta.current.style.opacity = op.toFixed(3);
      }
      const word = WORD[world.chapter];
      const ch = word[Math.floor(t / 650) % word.length];
      if (ch !== lastLetter && letter.current) {
        letter.current.textContent = ch;
        lastLetter = ch;
      }
      if (world.env.touch) return;
      c.style.transform = `translate3d(${world.pointer.x.toFixed(1)}px, ${world.pointer.y.toFixed(1)}px, 0)`;
      c.style.opacity = world.pointer.active && !world.travelling ? '1' : '0';
      const kind = world.cursor;
      const glyph = GLYPH[kind];
      if (glyph !== lastGlyph) {
        c.firstElementChild!.textContent = glyph;
        lastGlyph = glyph;
      }
      if (kind !== lastKind) {
        c.dataset.kind = kind;
        r.dataset.kind = kind;
        lastKind = kind;
      }
    }, PRIORITY.cursor);
  }, []);

  return (
    <div className="lens" aria-hidden="true">
      <div ref={ring} className="lens__ring">
        <svg viewBox="-300 -300 600 600" className="lens__svg">
          <defs>
            <path ref={path} id="lens-rim" d="M 0,-100 a 100,100 0 1,1 0,200 a 100,100 0 1,1 0,-200" />
          </defs>
          <g ref={group}>
            <text className="lens__rim">
              <textPath ref={text} href="#lens-rim" lengthAdjust="spacing" />
            </text>
          </g>
        </svg>
      </div>
      <div ref={meta} className="lens__meta">
        <span ref={letter} className="lens__letter mono" />
      </div>
      <div ref={core} className="lens__core">
        <span>•</span>
      </div>
    </div>
  );
}
