import { describe, it, expect } from 'vitest';
import { Engine, initialProgress, makeQuestion, dayStreak, topConfusions, dayKey } from '../src/engine';
import { LEVELS, DIFFICULTY, UNLOCK_WINDOW, PASS_WINDOW } from '../src/levels';
import { NATURALS, PCS, midi, type PitchClass } from '../src/notes';

const fixedNow = () => new Date(2026, 10, 30, 12);
const eng = (difficulty: 'easy' | 'normal' | 'hard' = 'normal') =>
  new Engine(initialProgress(), difficulty, Math.random, fixedNow);

/** Answer n learn-mode questions, the first `right` of them correctly. */
function run(e: Engine, n: number, right = n) {
  let last;
  for (let i = 0; i < n; i++) {
    const q = e.next(e.levelSpec('piano'));
    const wrong = e.activeNotes().find((x) => x !== q.target.pc)!;
    last = e.answer(i < right ? q.target.pc : wrong, 'learn');
  }
  return last!;
}

describe('levels table', () => {
  it('has 8 levels matching the spec', () => {
    expect(LEVELS).toHaveLength(8);
    expect(LEVELS[0].start).toEqual(['C', 'E', 'G']);
    expect(LEVELS[0].unlock).toEqual(['A', 'D', 'F', 'B']);
    expect(LEVELS[3].unlock).toEqual(['F#', 'Bb', 'C#', 'Eb', 'G#']);
    expect(LEVELS[6].octaves).toEqual([2, 3, 4, 5, 6]);
    expect(LEVELS[7].chord).toBe(true);
  });
  it('difficulty table matches the spec', () => {
    expect(DIFFICULTY.easy).toMatchObject({ replays: Infinity, noteLen: 2.5, shortLen: 0.8, timeLimit: null, timedLimit: 6, target: 0.85, replayCorrectOnWrong: true });
    expect(DIFFICULTY.normal).toMatchObject({ replays: 2, noteLen: 1.5, shortLen: 0.4, timeLimit: null, timedLimit: 3, target: 0.9 });
    expect(DIFFICULTY.hard).toMatchObject({ replays: 0, noteLen: 1.0, shortLen: 0.3, timeLimit: 5, timedLimit: 2, target: 0.95 });
    expect(UNLOCK_WINDOW).toBe(20);
    expect(PASS_WINDOW).toBe(40);
  });
});

describe('makeQuestion', () => {
  const spec = { notes: NATURALS, instruments: ['piano', 'violin'] as const, octaves: [3, 5] };
  it('respects notes, instruments and octaves, never repeats last pc', () => {
    let last: PitchClass | undefined;
    for (let i = 0; i < 200; i++) {
      const q = makeQuestion({ ...spec, instruments: [...spec.instruments] }, Math.random, last);
      expect(NATURALS).toContain(q.target.pc);
      expect([3, 5]).toContain(q.target.octave);
      expect(['piano', 'violin']).toContain(q.instrument);
      expect(q.target.pc).not.toBe(last);
      last = q.target.pc;
    }
  });
  it('chord: upper note 3–12 semitones above the target', () => {
    for (let i = 0; i < 100; i++) {
      const q = makeQuestion({ notes: PCS, instruments: ['piano'], octaves: [3, 4], chord: true }, Math.random);
      const d = midi(q.chordUpper!) - midi(q.target);
      expect(d).toBeGreaterThanOrEqual(3);
      expect(d).toBeLessThanOrEqual(12);
    }
  });
  it('distractor: 4 pitches in octaves 3–5', () => {
    const q = makeQuestion({ notes: PCS, instruments: ['piano'], octaves: [4], distractor: true }, Math.random);
    expect(q.distractor).toHaveLength(4);
    q.distractor!.forEach((p) => expect([3, 4, 5]).toContain(p.octave));
  });
  it('single-note pool still works', () => {
    const q1 = makeQuestion({ notes: ['C'], instruments: ['piano'], octaves: [4] }, Math.random, 'C');
    expect(q1.target.pc).toBe('C');
  });
});

describe('Engine learn mode', () => {
  it('starts at level 1 with C E G', () => {
    expect(eng().activeNotes()).toEqual(['C', 'E', 'G']);
  });
  it('unlocks A after 20 answers at >= 80 %, not at 75 %', () => {
    const e = eng();
    expect(run(e, 20, 20).unlocked).toBe('A');
    expect(e.activeNotes()).toEqual(['C', 'E', 'G', 'A']);
    const e2 = eng();
    run(e2, 20, 15);
    expect(e2.activeNotes()).toHaveLength(3);
  });
  it('passes level 1 after all unlocks + 40 answers at target, moves to level 2', () => {
    const e = eng();
    for (let i = 0; i < 4; i++) run(e, 20);
    expect(e.activeNotes()).toHaveLength(7);
    const r1 = run(e, 39);
    expect(r1.levelPassed).toBeUndefined();
    const r = run(e, 1);
    expect(r.levelPassed).toBe(1);
    expect(e.progress.level).toBe(2);
    expect(e.progress.maxLevel).toBe(2);
    expect(e.progress.completed).toContain(1);
  });
  it('pass target depends on difficulty (36/40 = 90 %)', () => {
    for (const [d, passes] of [['easy', true], ['normal', true], ['hard', false]] as const) {
      const e = eng(d);
      for (let i = 0; i < 4; i++) run(e, 20);
      const r = run(e, 40, 36);
      expect(!!r.levelPassed).toBe(passes);
    }
  });
  it('practice answers do not move level progress but update stats', () => {
    const e = eng();
    for (let i = 0; i < 25; i++) {
      const q = e.next({ notes: ['C', 'D'], instruments: ['piano'], octaves: [4] });
      e.answer(q.target.pc, 'practice');
    }
    expect(e.activeNotes()).toHaveLength(3);
    expect(e.progress.totals.answers).toBe(25);
  });
  it('records confusion target -> guess, timeouts count wrong without confusion', () => {
    const e = eng();
    const q = e.next(e.levelSpec('piano'));
    const wrong = e.activeNotes().find((x) => x !== q.target.pc)!;
    const r = e.answer(wrong, 'learn')!;
    expect(r.correct).toBe(false);
    expect(e.progress.confusion[q.target.pc]![wrong]).toBe(1);
    const q2 = e.next(e.levelSpec('piano'));
    expect(e.answer(null, 'learn')!.correct).toBe(false);
    expect(e.progress.stats[q2.target.pc]!.seen).toBeGreaterThan(0);
  });
  it('answer without pending question returns null', () => {
    expect(eng().answer('C', 'learn')).toBeNull();
  });
  it('setLevel cannot go past maxLevel', () => {
    const e = eng();
    e.setLevel(5);
    expect(e.progress.level).toBe(1);
  });
  it('counts answers per day', () => {
    const e = eng();
    run(e, 3);
    expect(e.progress.days[dayKey(fixedNow())]).toBe(3);
  });
});

describe('dayStreak / topConfusions', () => {
  const today = new Date(2026, 10, 30);
  it('counts consecutive days with >= 20 answers, today optional', () => {
    expect(dayStreak({ '2026-11-30': 25, '2026-11-29': 20, '2026-11-28': 40, '2026-11-26': 50 }, today)).toBe(3);
    expect(dayStreak({ '2026-11-30': 5, '2026-11-29': 20 }, today)).toBe(1);
    expect(dayStreak({}, today)).toBe(0);
  });
  it('sorts confusions by count', () => {
    const p = initialProgress();
    p.confusion = { D: { E: 5, C: 1 }, F: { G: 3 } };
    expect(topConfusions(p, 2)).toEqual([
      { target: 'D', guess: 'E', count: 5 },
      { target: 'F', guess: 'G', count: 3 },
    ]);
  });
});
