import { useEffect, useRef } from 'react';
import { registerVeil } from '../animations/travel';

/** The closing aperture used for spatial navigation. */
export default function Veil() {
  const root = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const index = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    registerVeil({ root: root.current!, word: word.current!, index: index.current! });
    return () => registerVeil(null);
  }, []);
  return (
    <div ref={root} className="veil" aria-hidden="true">
      <span ref={index} className="veil__index mono" />
      <span ref={word} className="veil__word display" />
    </div>
  );
}
