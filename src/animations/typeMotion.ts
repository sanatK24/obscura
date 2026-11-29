
/**
 * The three verbs of OBSCURA copy. Nothing simply fades:
 *
 *  expose  — a title is developed like a photograph: revealed top to bottom
 *            while its tracking settles from scattered to set.
 *  typeIn  — technical copy is written in discrete steps, like a terminal.
 *  shutter — copy leaves the way an image does when the shutter closes:
 *            it collapses to a single line of light.
 */
type TL = gsap.core.Timeline;
type T = gsap.TweenTarget;

export function expose(tl: TL, t: T, at: number, reduced: boolean, dur = 0.12) {
  if (reduced) {
    tl.fromTo(t, { opacity: 0 }, { opacity: 1, duration: dur * 0.5 }, at);
    return;
  }
  tl.fromTo(
    t,
    { clipPath: 'inset(0% 0% 100% 0%)', letterSpacing: '0.24em', opacity: 1 },
    { clipPath: 'inset(0% 0% 0% 0%)', letterSpacing: '-0.015em', duration: dur, ease: 'expo.out' },
    at,
  );
}

export function typeIn(tl: TL, t: T, at: number, reduced: boolean, dur = 0.1) {
  tl.fromTo(
    t,
    { clipPath: 'inset(0% 100% 0% 0%)', opacity: 1 },
    { clipPath: 'inset(0% 0% 0% 0%)', duration: dur, ease: reduced ? 'none' : 'steps(12)' },
    at,
  );
}

export function shutter(tl: TL, t: T, at: number, reduced: boolean, dur = 0.06) {
  if (reduced) {
    tl.to(t, { opacity: 0, duration: dur }, at);
    return;
  }
  tl.to(t, { scaleY: 0.02, opacity: 0, transformOrigin: '50% 50%', duration: dur, ease: 'power3.in' }, at);
}
