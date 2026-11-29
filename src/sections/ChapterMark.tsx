import type { ReactNode } from 'react';

/**
 * Row 1 of every frame: the chapter index on the left (the travelling chapter
 * word docks right after it), an honest readout on the right. Screen readers
 * get the real heading.
 */
export default function ChapterMark({
  index,
  title,
  id,
  label,
  children,
}: {
  index: string;
  title: string;
  id: string;
  /** visible word, for chapters whose word is not docked by the glyph stage */
  label?: string;
  children?: ReactNode;
}) {
  return (
    <div className="frame__mark">
      <h2 id={id} className="sr-only">
        {index} — {title}
      </h2>
      <span className="chapter__no mono" aria-hidden="true">
        {index} —{label ? <span className="chapter__label"> {label}</span> : null}
      </span>
      {children ? (
        <span className="readout mono" aria-hidden="true">
          {children}
        </span>
      ) : null}
    </div>
  );
}
