import { useEffect, useRef } from 'react';
import { onTick } from '../animations/engine';
import { on } from '../animations/world';

/** subscribe a component to the shared engine loop without re-rendering it */
export function useTick(fn: (dt: number, t: number) => void, priority = 0) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => onTick((dt, t) => ref.current(dt, t), priority), [priority]);
}

/** subscribe to a world event (resize, chapter, quality, ready …) */
export function useWorldEvent(evt: string, fn: () => void) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => on(evt, () => ref.current()), [evt]);
}
