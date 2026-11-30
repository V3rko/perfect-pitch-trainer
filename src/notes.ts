export type PitchClass = 'C' | 'C#' | 'D' | 'Eb' | 'E' | 'F' | 'F#' | 'G' | 'G#' | 'A' | 'Bb' | 'B';
export type Naming = 'letter' | 'solfege';
export interface Pitch { pc: PitchClass; octave: number }

/** Chromatic order, index = semitones above C. */
export const PCS: PitchClass[] = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
export const NATURALS: PitchClass[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

const LETTER: Record<PitchClass, string> = {
  C: 'C', 'C#': 'C♯', D: 'D', Eb: 'E♭', E: 'E', F: 'F', 'F#': 'F♯', G: 'G', 'G#': 'G♯', A: 'A', Bb: 'B♭', B: 'B',
};
const SOLFEGE: Record<PitchClass, string> = {
  C: 'Do', 'C#': 'Do♯', D: 'Ré', Eb: 'Mi♭', E: 'Mi', F: 'Fa', 'F#': 'Fa♯', G: 'Sol', 'G#': 'Sol♯', A: 'La', Bb: 'Si♭', B: 'Si',
};
/** Sample files are named with flats. */
const FILE: Record<PitchClass, string> = {
  C: 'C', 'C#': 'Db', D: 'D', Eb: 'Eb', E: 'E', F: 'F', 'F#': 'Gb', G: 'G', 'G#': 'Ab', A: 'A', Bb: 'Bb', B: 'B',
};

export const isPitchClass = (x: unknown): x is PitchClass => typeof x === 'string' && (PCS as string[]).includes(x);
export const isAccidental = (pc: PitchClass) => !NATURALS.includes(pc);

export function midi(p: Pitch): number {
  return 12 * (p.octave + 1) + PCS.indexOf(p.pc);
}

export function fromMidi(m: number): Pitch {
  return { pc: PCS[((m % 12) + 12) % 12], octave: Math.floor(m / 12) - 1 };
}

export function transpose(p: Pitch, semitones: number): Pitch {
  return fromMidi(midi(p) + semitones);
}

/** Equal temperament, A4 = 440 Hz. */
export function frequency(p: Pitch): number {
  return 440 * Math.pow(2, (midi(p) - 69) / 12);
}

export function displayName(pc: PitchClass, naming: Naming): string {
  return naming === 'solfege' ? SOLFEGE[pc] : LETTER[pc];
}

export function formatHz(f: number): string {
  return `${f.toFixed(2)} Hz`;
}

export function sampleName(p: Pitch): string {
  return `${FILE[p.pc]}${p.octave}`;
}
