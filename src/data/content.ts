/**
 * All copy for OBSCURA lives here. Components never hard-code prose.
 */

export const CORPUS = `LIGHT LEAVES EVIDENCE ON EVERYTHING IT TOUCHES. A SHADOW IS A RECORD OF WHAT STOOD IN THE WAY.
MATTER REMEMBERS EVERY FORCE THAT SHAPED IT. STONE IS SLOW WEATHER. GLASS IS A LIQUID THAT DECIDED TO WAIT.
EVERY SIGNAL HAS A SHAPE. SOUND IS MATTER LEARNING TO MOVE TOGETHER. SILENCE IS NOT EMPTY, IT IS LISTENING.
COMPUTATION IS THE ART OF ASKING THE SAME QUESTION UNTIL THE ANSWER CHANGES.
WE BUILD INSTRUMENTS FOR PHENOMENA THAT HAVE NOT YET LEARNED THEIR NAMES.
THE ROOM IS THE CAMERA. THE EYE IS AN APERTURE THAT DREAMS. TO SEE IS TO RECEIVE. TO MEASURE IS TO DISTURB.
EVERY IMAGE IS A NEGOTIATION BETWEEN DARKNESS AND DETAIL. WE WORK WHERE THE SIGNAL MEETS THE NOISE.
A PHOTON TRAVELS FOR EIGHT MINUTES TO END QUIETLY ON YOUR RETINA. DUST IS THE ARCHIVE OF ROOMS.
RESONANCE IS AGREEMENT WITHOUT WORDS. ENTROPY IS TIME WRITING IN PENCIL. NOTHING HERE IS DECORATION.
LOOK LONGER AND THE TEXTURE BECOMES LANGUAGE. READ CLOSER AND THE LANGUAGE BECOMES LIGHT.`;

export const CORPUS_WORDS: string[] = CORPUS.replace(/[.,]/g, ' ')
  .split(/\s+/)
  .filter(Boolean);

/** Hidden phrases: nearly invisible in the field, legible only inside the lens. */
export const SECRETS = [
  'LOOK CLOSER',
  'YOU ARE OBSERVED',
  'NOTHING IS DARK',
  'THE ROOM IS THE CAMERA',
  'LISTEN WITH YOUR EYES',
  'ERROR IS A TEXTURE',
  'STAY A WHILE',
  'WE SEE YOU SEEING',
];

/** Vocabulary for the three-dimensional corridor of LIGHT. */
export const TUNNEL_WORDS = [
  'LIGHT', 'LUMEN', 'PHOTON', 'APERTURE', 'HALO', 'SPECTRUM', 'REFRACTION', 'SHADOW',
  'EVIDENCE', 'WITNESS', 'EXPOSURE', 'GLARE', 'DUSK', 'TRACE', 'RADIANCE', 'PRISM',
  'SIGNAL', 'VOID', 'FORM', 'ENERGY', 'BLOOM', 'FLARE', 'MERIDIAN', '550 NM',
];

export type ChapterKey = 'light' | 'matter' | 'sound' | 'computation';

export interface FieldNote {
  /** what the studio believes about this phenomenon */
  thesis: string;
  /** the question the instrument was built to answer */
  question: string;
  /** index into WORKS */
  work: number;
}

export interface Chapter {
  key: ChapterKey;
  index: string;
  word: string;
  /** segment the index navigates to */
  target: string;
  line: string;
  note: FieldNote;
}

export const CHAPTERS: Chapter[] = [
  {
    key: 'light', index: '01', word: 'LIGHT', target: 'light', line: 'Light leaves evidence.',
    note: {
      thesis: 'Light carries a record of every surface it touches. We build rooms that develop that record in front of the people standing in them.',
      question: 'What does a room remember of a day?',
      work: 0,
    },
  },
  {
    key: 'matter', index: '02', word: 'MATTER', target: 'matter', line: 'Matter remembers.',
    note: {
      thesis: 'Objects are archives of force — heat, pressure, time. We make surfaces that keep that memory and hand it back, legibly.',
      question: 'Can a single surface keep a whole year?',
      work: 1,
    },
  },
  {
    key: 'sound', index: '03', word: 'SOUND', target: 'sound', line: 'Every signal has a shape.',
    note: {
      thesis: 'Sound is matter moving together. We tune materials until a vibration leaves a drawing you can walk around.',
      question: 'What does a voice look like in stone?',
      work: 2,
    },
  },
  {
    key: 'computation', index: '04', word: 'COMPUTATION', target: 'computation', line: 'We ask the world questions in its own grammar.',
    note: {
      thesis: 'A computer is a way of asking. We build machines that answer with light and matter instead of screens.',
      question: 'Can light make a decision?',
      work: 3,
    },
  },
];

export const LOADER_LINES: [string, string][] = [
  ['OBSERVING LIGHT', '0.0031 lx'],
  ['MEASURING MATTER', '7.874 g/cm³'],
  ['LISTENING TO SIGNAL', '41.20 Hz'],
  ['ENTERING OBSCURA', '∅'],
];

export const HERO = {
  kicker: 'N° 000 — A studio for perceptual instruments',
  manifesto: 'We build instruments for phenomena that have not yet learned their names.',
  purpose: 'Installations that make invisible phenomena perceptible — for museums, architecture and science.',
  cue: 'Scroll to open the aperture',
};

export const LIGHT_LINES = [
  { text: 'Light leaves evidence.', at: 0.08 },
  { text: 'Every surface is a witness. Every shadow, a testimony.', at: 0.36 },
  { text: 'We build rooms where light is asked to testify.', at: 0.62 },
];

export const MATTER_COPY = {
  title: 'Matter remembers.',
  closing: 'THE EYE CLOSES · THE LIDS BECOME A STRING',
};

export const SOUND_COPY = {
  title: 'Every signal has a shape.',
  listen: 'PRESS TO LISTEN',
  listening: 'LISTENING',
};

export const COMPUTATION_COPY = {
  title: 'We do not simulate the world.',
  title2: 'We ask it questions in its own grammar.',
};

export interface Work {
  id: string;
  no: string;
  title: string;
  year: string;
  chapter: ChapterKey;
  medium: string;
  note: string;
  site: string;
  mode: string;
  generator: 'caustic' | 'chladni' | 'interference' | 'sun';
}

/** All places and institutions are fictional. */
export const WORKS: Work[] = [
  {
    id: 'heliograph', no: 'I', title: 'HELIOGRAPH', year: '2023', chapter: 'light',
    medium: 'A room that photographs its own afternoon.',
    note: 'Pinhole · silver gelatin · 9 h exposure',
    site: 'Casa Sombra, Lisbon', mode: 'Permanent commission', generator: 'caustic',
  },
  {
    id: 'solar-archive', no: 'II', title: 'SOLAR ARCHIVE', year: '2024', chapter: 'matter',
    medium: 'Every sunrise of one year, exposed onto a single plate.',
    note: '365 exposures · 1 frame · one window',
    site: 'Halden Observatory', mode: 'Collection', generator: 'sun',
  },
  {
    id: 'lithophone', no: 'III', title: 'LITHOPHONE', year: '2025', chapter: 'sound',
    medium: 'Basalt plates tuned until the sand drew their voices.',
    note: 'Chladni study · 211 Hz · basalt, sand',
    site: 'Kunsthalle Niebla', mode: 'Touring exhibition', generator: 'chladni',
  },
  {
    id: 'two-slits', no: 'IV', title: 'TWO SLITS', year: '2026', chapter: 'computation',
    medium: 'An optical machine that answers yes or no with interference.',
    note: 'Sodium light · 589 nm · two openings',
    site: 'Institute for Slow Measurement', mode: 'Research', generator: 'interference',
  },
];

export const WORKS_COPY = {
  label: 'Evidence',
  title: 'Four instruments, 2023 — 2026',
};

export const PRACTICE = {
  label: 'Practice',
  why: 'Why build instruments?',
  thesis:
    'Most of what shapes a life cannot be seen: the slow drift of a shadow, the memory held in stone, a resonance in a floor, a decision inside a machine. OBSCURA builds instruments that make these phenomena perceptible — so a museum, a building or a laboratory can share them with people instead of describing them.',
  waysTitle: 'Three ways we work',
  ways: [
    { no: '01', name: 'Commissions', text: 'Permanent instruments built into architecture: rooms, facades, thresholds.', time: '18 – 24 months' },
    { no: '02', name: 'Exhibitions', text: 'Touring installations for museums and biennials, designed to travel in crates.', time: '6 – 9 months' },
    { no: '03', name: 'Research', text: 'Perception studies with scientists. Every result is published openly.', time: 'Ongoing' },
  ],
  processTitle: 'A commission begins with a phenomenon, not a brief.',
  steps: [
    ['Observe', 'A season on site, measuring before designing.'],
    ['Translate', 'The phenomenon is given a material and a scale.'],
    ['Build', 'Made by hand in our Lisbon workshop.'],
    ['Remain', 'We maintain every instrument for its lifetime.'],
  ] as [string, string][],
  facts: [
    ['14', 'instruments built'],
    ['9', 'cities'],
    ['3', 'rooms that are cameras'],
    ['0', 'screens'],
  ] as [string, string][],
};

export const CODA = {
  enter: 'ENTER OBSCURA',
  leave: 'LEAVE',
  inside: 'Bring us something you cannot see yet.',
  email: 'darkroom@obscura.studio',
  before: 'Write to',
  after: 'Commissions for 2027 are open. Studio visits by appointment, after dusk, in Lisbon, Kyoto and Reykjavík.',
  top: 'RETURN TO THE APERTURE',
  colophon: 'OBSCURA © 2026 — Every image on this page is made of words.',
};
