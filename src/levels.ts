import { NATURALS, PCS, type PitchClass } from './notes';

export type Instrument = 'piano' | 'guitar' | 'violin' | 'flute' | 'sine';
export const INSTRUMENTS: Instrument[] = ['piano', 'guitar', 'violin', 'flute', 'sine'];
/** Real instruments used when a level says "random instrument". */
export const RANDOM_POOL: Instrument[] = ['piano', 'guitar', 'violin', 'flute'];
export const INSTRUMENT_LABELS: Record<Instrument, string> = {
  piano: 'Piano', guitar: 'Guitar', violin: 'Violin', flute: 'Flute', sine: 'Pure tone',
};

export type Difficulty = 'easy' | 'normal' | 'hard';
export interface DifficultyRules {
  label: string;
  replays: number;              // extra listens allowed after the first
  noteLen: number;              // seconds, normal levels
  shortLen: number;             // seconds, "short note" levels
  timeLimit: number | null;     // seconds, untimed levels
  timedLimit: number;           // seconds, timed levels
  replayCorrectOnWrong: boolean;
  target: number;               // pass accuracy over PASS_WINDOW
}
export const DIFFICULTY: Record<Difficulty, DifficultyRules> = {
  easy:   { label: 'Easy',   replays: Infinity, noteLen: 2.5, shortLen: 0.8, timeLimit: null, timedLimit: 6, replayCorrectOnWrong: true,  target: 0.85 },
  normal: { label: 'Normal', replays: 2,        noteLen: 1.5, shortLen: 0.4, timeLimit: null, timedLimit: 3, replayCorrectOnWrong: false, target: 0.9 },
  hard:   { label: 'Hard',   replays: 0,        noteLen: 1.0, shortLen: 0.3, timeLimit: 5,    timedLimit: 2, replayCorrectOnWrong: false, target: 0.95 },
};

export const UNLOCK_WINDOW = 20;
export const UNLOCK_THRESHOLD = 0.8;
export const PASS_WINDOW = 40;

export interface Level {
  id: number;
  title: string;
  goal: string;
  tip: string;
  start: PitchClass[];
  unlock: PitchClass[];
  instruments: 'chosen' | 'random';
  octaves: number[];
  short?: boolean;
  timed?: boolean;
  distractor?: boolean;
  chord?: boolean;
  optional?: boolean;
}

const ALL = PCS;
const SHARPS_ORDER: PitchClass[] = ['F#', 'Bb', 'C#', 'Eb', 'G#'];

export const LEVELS: Level[] = [
  { id: 1, title: 'First colours', goal: 'Tell apart the 7 natural notes, starting with C, E and G.',
    tip: 'Don\'t compare notes by "higher/lower" — try to remember each note\'s own character, like a colour.',
    start: ['C', 'E', 'G'], unlock: ['A', 'D', 'F', 'B'], instruments: 'chosen', octaves: [4] },
  { id: 2, title: 'Any instrument', goal: 'Recognise the 7 naturals whatever instrument plays them.',
    tip: 'The note stays the same when the timbre changes. Listen past the instrument.',
    start: NATURALS, unlock: [], instruments: 'random', octaves: [4] },
  { id: 3, title: 'Any octave', goal: 'Recognise the 7 naturals in octaves 3, 4 and 5.',
    tip: 'A C is a C in any octave — notice what low and high C share.',
    start: NATURALS, unlock: [], instruments: 'chosen', octaves: [3, 4, 5] },
  { id: 4, title: 'The black keys', goal: 'Add F♯, B♭, C♯, E♭ and G♯ one at a time.',
    tip: 'Sharps sit between two notes you know. Learn them as notes of their own, not as "a bit higher than F".',
    start: NATURALS, unlock: SHARPS_ORDER, instruments: 'chosen', octaves: [4] },
  { id: 5, title: 'All twelve, anywhere', goal: 'All 12 notes, any instrument, octaves 3–5.',
    tip: 'Mistakes between neighbours are normal now. Check the Progress tab and drill your confused pairs.',
    start: ALL, unlock: [], instruments: 'random', octaves: [3, 4, 5] },
  { id: 6, title: 'Quick ear', goal: 'Short notes and a time limit.',
    tip: 'Answer from your first impression. Real perfect pitch is immediate, not calculated.',
    start: ALL, unlock: [], instruments: 'random', octaves: [3, 4, 5], short: true, timed: true },
  { id: 7, title: 'No anchor', goal: 'A random melody plays first to erase any reference. Octaves 2–6.',
    tip: 'The melody tries to make you guess by interval. Ignore it and listen to the last note alone.',
    start: ALL, unlock: [], instruments: 'random', octaves: [2, 3, 4, 5, 6], distractor: true },
  { id: 8, title: 'Inside a chord', goal: 'Name the lowest note of two notes played together.',
    tip: 'Optional expert level. Focus on the bass note and let the top note fade into the background.',
    start: ALL, unlock: [], instruments: 'random', octaves: [3, 4], chord: true, optional: true },
];

export const levelById = (id: number): Level => LEVELS[Math.min(LEVELS.length, Math.max(1, id)) - 1];
