// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { loadSettings, saveSettings, loadProgress, saveProgress, DEFAULT_SETTINGS } from '../src/storage';
import { initialState } from '../src/quiz';

describe('storage', () => {
  beforeEach(() => localStorage.clear());

  it('returns defaults when empty', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    expect(loadProgress()).toEqual(initialState());
  });
  it('round-trips settings', () => {
    const s = { ...DEFAULT_SETTINGS, instrument: 'violin' as const, naming: 'solfege' as const };
    saveSettings(s);
    expect(loadSettings()).toEqual(s);
  });
  it('falls back to defaults on corrupt JSON', () => {
    localStorage.setItem('ppt.settings', '{nope');
    localStorage.setItem('ppt.progress', 'garbage');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    expect(loadProgress()).toEqual(initialState());
  });
  it('sanitises invalid values field by field', () => {
    localStorage.setItem('ppt.settings', JSON.stringify({ instrument: 'banjo', volume: 7, naming: 'solfege' }));
    const s = loadSettings();
    expect(s.instrument).toBe(DEFAULT_SETTINGS.instrument);
    expect(s.volume).toBe(1);
    expect(s.naming).toBe('solfege');
  });
  it('round-trips progress and clamps unlocked', () => {
    const p = initialState();
    p.unlocked = 5; p.score = 3;
    saveProgress(p);
    expect(loadProgress()).toEqual(p);
    localStorage.setItem('ppt.progress', JSON.stringify({ ...p, unlocked: 99 }));
    expect(loadProgress().unlocked).toBe(7);
  });
});
