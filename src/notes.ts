export type NoteName = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
export type Naming = 'letter' | 'solfege';

export const NOTES: NoteName[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

/** MIDI numbers for octave 4 (C4 = 60). */
const MIDI: Record<NoteName, number> = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 };

const SOLFEGE: Record<NoteName, string> = {
  C: 'Do', D: 'Ré', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si',
};

/** Equal temperament, A4 = 440 Hz. */
export function frequency(note: NoteName): number {
  return 440 * Math.pow(2, (MIDI[note] - 69) / 12);
}

export function displayName(note: NoteName, naming: Naming): string {
  return naming === 'solfege' ? SOLFEGE[note] : note;
}

export function formatHz(f: number): string {
  return `${f.toFixed(2)} Hz`;
}

export function isNote(x: unknown): x is NoteName {
  return typeof x === 'string' && (NOTES as string[]).includes(x);
}
