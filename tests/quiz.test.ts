import { describe, it, expect } from 'vitest';
import { Quiz, UNLOCK_ORDER, WINDOW } from '../src/quiz';
import type { NoteName } from '../src/notes';

const seq = (vals: number[]) => { let i = 0; return () => vals[i++ % vals.length]; };

function answerMany(q: Quiz, n: number, correctCount: number) {
  for (let i = 0; i < n; i++) {
    const target = q.next();
    const wrong = q.activeNotes().find((x) => x !== target)!;
    q.answer(i < correctCount ? target : wrong);
  }
}

describe('Quiz', () => {
  it('starts with C, E, G in progressive mode', () => {
    expect(new Quiz().activeNotes()).toEqual(['C', 'E', 'G']);
  });
  it('unlock order after C,E,G is A, D, F, B', () => {
    expect(UNLOCK_ORDER).toEqual(['C', 'E', 'G', 'A', 'D', 'F', 'B']);
    expect(WINDOW).toBe(20);
  });
  it('all-notes mode uses all 7', () => {
    expect(new Quiz({ progressive: false }).activeNotes()).toHaveLength(7);
  });
  it('never repeats the same target twice in a row', () => {
    const q = new Quiz({}, seq([0, 0, 0, 0.5, 0.5]));
    let prev: NoteName | null = null;
    for (let i = 0; i < 50; i++) {
      const t = q.next();
      expect(t).not.toBe(prev);
      prev = t;
    }
  });
  it('answer reports correctness and target', () => {
    const q = new Quiz();
    const t = q.next();
    expect(q.answer(t)).toMatchObject({ correct: true, target: t });
    const t2 = q.next();
    const wrong = q.activeNotes().find((x) => x !== t2)!;
    expect(q.answer(wrong)).toMatchObject({ correct: false, target: t2 });
  });
  it('unlocks A after 20 answers at >= 80%', () => {
    const q = new Quiz();
    answerMany(q, 19, 19);
    expect(q.activeNotes()).toHaveLength(3);
    const t = q.next();
    expect(q.answer(t)?.unlocked).toBe('A');
    expect(q.activeNotes()).toEqual(['C', 'E', 'G', 'A']);
  });
  it('does not unlock at 15/20 (75%)', () => {
    const q = new Quiz();
    answerMany(q, 20, 15);
    expect(q.activeNotes()).toHaveLength(3);
  });
  it('window resets after unlock (needs 20 more answers)', () => {
    const q = new Quiz();
    answerMany(q, 20, 20);
    answerMany(q, 19, 19);
    expect(q.activeNotes()).toHaveLength(4);
  });
  it('records per-note stats', () => {
    const q = new Quiz();
    const t = q.next();
    q.answer(t);
    expect(q.state.stats[t]).toEqual({ seen: 1, correct: 1 });
  });
  it('ignores answer when no question pending', () => {
    const q = new Quiz();
    expect(q.answer('C')).toBeNull();
  });
  it('restores from saved state', () => {
    const q = new Quiz();
    answerMany(q, 20, 20);
    const q2 = new Quiz({ state: structuredClone(q.state) });
    expect(q2.activeNotes()).toHaveLength(4);
  });
});
