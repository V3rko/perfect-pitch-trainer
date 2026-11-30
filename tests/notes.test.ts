import { describe, it, expect } from 'vitest';
import { PCS, NATURALS, midi, frequency, displayName, formatHz, sampleName, isAccidental, transpose } from '../src/notes';

describe('notes', () => {
  it('has 12 pitch classes and 7 naturals', () => {
    expect(PCS).toEqual(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B']);
    expect(NATURALS).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
  });
  it('midi numbers', () => {
    expect(midi({ pc: 'C', octave: 4 })).toBe(60);
    expect(midi({ pc: 'B', octave: 2 })).toBe(47);
  });
  it('frequencies', () => {
    expect(frequency({ pc: 'A', octave: 4 })).toBe(440);
    expect(frequency({ pc: 'C#', octave: 4 })).toBeCloseTo(277.18, 2);
    expect(frequency({ pc: 'A', octave: 2 })).toBeCloseTo(110, 6);
  });
  it('formats Hz', () => expect(formatHz(261.6256)).toBe('261.63 Hz'));
  it('display names', () => {
    expect(displayName('F#', 'letter')).toBe('F♯');
    expect(displayName('Bb', 'letter')).toBe('B♭');
    expect(displayName('Bb', 'solfege')).toBe('Si♭');
    expect(displayName('G', 'solfege')).toBe('Sol');
  });
  it('sample names use flats', () => {
    expect(sampleName({ pc: 'C#', octave: 4 })).toBe('Db4');
    expect(sampleName({ pc: 'G#', octave: 3 })).toBe('Ab3');
    expect(sampleName({ pc: 'Bb', octave: 5 })).toBe('Bb5');
    expect(sampleName({ pc: 'E', octave: 2 })).toBe('E2');
  });
  it('accidentals', () => {
    expect(isAccidental('Eb')).toBe(true);
    expect(isAccidental('E')).toBe(false);
  });
  it('transpose crosses octaves', () => {
    expect(transpose({ pc: 'A', octave: 3 }, 4)).toEqual({ pc: 'C#', octave: 4 });
    expect(transpose({ pc: 'C', octave: 4 }, 12)).toEqual({ pc: 'C', octave: 5 });
  });
});
