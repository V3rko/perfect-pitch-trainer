// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { loadSettings, saveSettings, loadProgress, saveProgress, DEFAULT_SETTINGS } from '../src/storage';
import { initialProgress } from '../src/engine';

describe('storage', () => {
  beforeEach(() => localStorage.clear());

  it('defaults when empty', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    expect(loadProgress()).toEqual(initialProgress());
  });
  it('round-trips settings', () => {
    const s = { ...DEFAULT_SETTINGS, instrument: 'violin' as const, difficulty: 'hard' as const, naming: 'solfege' as const };
    saveSettings(s);
    expect(loadSettings()).toEqual(s);
  });
  it('corrupt JSON -> defaults', () => {
    localStorage.setItem('ppt2.settings', '{nope');
    localStorage.setItem('ppt2.progress', '[1,2]');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    expect(loadProgress()).toEqual(initialProgress());
  });
  it('sanitises fields', () => {
    localStorage.setItem('ppt2.settings', JSON.stringify({ instrument: 'banjo', volume: 7, difficulty: 'insane', naming: 'solfege' }));
    const s = loadSettings();
    expect(s).toMatchObject({ instrument: 'piano', volume: 1, difficulty: 'normal', naming: 'solfege' });
  });
  it('round-trips progress', () => {
    const p = initialProgress();
    p.level = 3; p.maxLevel = 4; p.completed = [1, 2, 3];
    p.levels[1] = { unlocked: 4, recentUnlock: [], recentPass: [true, false] };
    p.stats.C = { seen: 3, correct: 2 };
    p.confusion.D = { E: 2 };
    p.days['2026-11-30'] = 12;
    p.totals.answers = 3;
    saveProgress(p);
    expect(loadProgress()).toEqual(p);
  });
  it('clamps level to maxLevel and unlocked to level size', () => {
    localStorage.setItem('ppt2.progress', JSON.stringify({
      level: 9, maxLevel: 2, levels: { 1: { unlocked: 99, recentUnlock: 'x', recentPass: [true] } },
      confusion: { D: { E: 2, Q: 5 }, Z: { C: 1 } },
    }));
    const p = loadProgress();
    expect(p.maxLevel).toBe(2);
    expect(p.level).toBe(2);
    expect(p.levels[1]).toEqual({ unlocked: 4, recentUnlock: [], recentPass: [true] });
    expect(p.confusion).toEqual({ D: { E: 2 } });
  });
});
