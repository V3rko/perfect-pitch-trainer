import { describe, it, expect } from 'vitest';
import { NOTES, frequency, displayName, formatHz } from '../src/notes';

describe('notes', () => {
  it('has the 7 natural notes in scale order', () => {
    expect(NOTES).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
  });
  it('A4 is 440 Hz', () => expect(frequency('A')).toBe(440));
  it('C4 is ~261.63 Hz', () => expect(frequency('C')).toBeCloseTo(261.63, 2));
  it('B4 is ~493.88 Hz', () => expect(frequency('B')).toBeCloseTo(493.88, 2));
  it('formats Hz with 2 decimals', () => expect(formatHz(261.6256)).toBe('261.63 Hz'));
  it('solfege names', () => {
    expect(displayName('G', 'solfege')).toBe('Sol');
    expect(displayName('D', 'solfege')).toBe('Ré');
    expect(displayName('G', 'letter')).toBe('G');
  });
});
