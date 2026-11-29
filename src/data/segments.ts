import type { ChapterId, Formation } from '../animations/world';

/**
 * The whole site is one fixed world. The document is only a scroll track;
 * each segment is a stretch of that track measured in viewport heights.
 */
export interface SegmentDef {
  id: string;
  /** length in viewport heights */
  len: number;
  chapter: ChapterId;
  formation: Formation;
  /** opacity of the word field during this segment */
  fieldAlpha: number;
  /** progress at which the field starts reorganising into the next formation */
  blendAt: number;
  label: string;
}

export const SEGMENTS: SegmentDef[] = [
  { id: 'aperture', len: 2.2, chapter: 'intro', formation: 'drift', fieldAlpha: 1, blendAt: 0.8, label: 'Aperture' },
  { id: 'light', len: 3.6, chapter: 'light', formation: 'drift', fieldAlpha: 0.18, blendAt: 0.9, label: '01 Light' },
  { id: 'light-matter', len: 2.4, chapter: 'light', formation: 'drift', fieldAlpha: 0.55, blendAt: 0.7, label: 'Light becomes matter' },
  { id: 'matter', len: 3.2, chapter: 'matter', formation: 'eye', fieldAlpha: 1, blendAt: 0.9, label: '02 Matter' },
  { id: 'matter-sound', len: 1.8, chapter: 'matter', formation: 'wave', fieldAlpha: 0.9, blendAt: 0.99, label: 'Matter becomes sound' },
  { id: 'sound', len: 2.6, chapter: 'sound', formation: 'wave', fieldAlpha: 1, blendAt: 0.86, label: '03 Sound' },
  { id: 'sound-computation', len: 1.8, chapter: 'sound', formation: 'grid', fieldAlpha: 0.9, blendAt: 0.99, label: 'Sound becomes computation' },
  { id: 'computation', len: 2.6, chapter: 'computation', formation: 'grid', fieldAlpha: 1, blendAt: 0.9, label: '04 Computation' },
  { id: 'works', len: 3.0, chapter: 'works', formation: 'grid', fieldAlpha: 0.14, blendAt: 0.86, label: 'Evidence' },
  { id: 'practice', len: 3.4, chapter: 'practice', formation: 'drift', fieldAlpha: 0.3, blendAt: 0.84, label: 'Practice' },
  { id: 'coda', len: 2.2, chapter: 'coda', formation: 'logo', fieldAlpha: 1, blendAt: 1, label: 'Enter Obscura' },
];
