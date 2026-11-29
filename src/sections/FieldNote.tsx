import { CHAPTERS, WORKS, type ChapterKey } from '../data/content';
import { travelTo } from '../animations/travel';

/** works segment progress at which a given instrument is the active plate */
export const workProgress = (i: number) => 0.1 + ((i + 0.5) / WORKS.length) * 0.72;

/**
 * The field note: what each chapter is actually about. A belief, the
 * question it led to, and the instrument that answers it — with a way to go
 * and see that instrument. This is the studio's purpose, chapter by chapter.
 */
export default function FieldNote({ chapter }: { chapter: ChapterKey }) {
  const c = CHAPTERS.find((x) => x.key === chapter)!;
  const w = WORKS[c.note.work];
  return (
    <aside className="note frame__note" aria-label={`Field note: ${c.word.toLowerCase()}`}>
      <p className="note__thesis serif">{c.note.thesis}</p>
      <dl className="note__rows">
        <div>
          <dt className="mono">Question</dt>
          <dd className="serif">{c.note.question}</dd>
        </div>
        <div>
          <dt className="mono">Instrument</dt>
          <dd className="mono">
            {w.title} · {w.year}
          </dd>
        </div>
        <div>
          <dt className="mono">Site</dt>
          <dd className="mono">
            {w.site} · {w.mode}
          </dd>
        </div>
      </dl>
      <button
        className="note__link mono"
        data-cursor="interactive"
        onClick={() => travelTo('works', w.title, w.no, null, workProgress(c.note.work))}
      >
        <span>See the instrument</span>
        <span className="note__arrow" aria-hidden="true">—›</span>
      </button>
    </aside>
  );
}
