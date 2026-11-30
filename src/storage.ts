import type { Naming } from './notes';
import { initialState, UNLOCK_ORDER, START_COUNT, WINDOW, type QuizState } from './quiz';

export type Instrument = 'piano' | 'guitar' | 'violin' | 'flute' | 'sine';
export const INSTRUMENTS: Instrument[] = ['piano', 'guitar', 'violin', 'flute', 'sine'];

export interface Settings {
  instrument: Instrument;
  naming: Naming;
  showFreqBefore: boolean;   // show frequency before answering in quiz
  progressive: boolean;      // gradual unlock vs all 7 notes
  volume: number;            // 0..1
}

export const DEFAULT_SETTINGS: Settings = {
  instrument: 'piano', naming: 'letter', showFreqBefore: false, progressive: true, volume: 0.8,
};

const SETTINGS_KEY = 'ppt.settings';
const PROGRESS_KEY = 'ppt.progress';

function read(key: string): Record<string, unknown> | null {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? 'null');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full/blocked */ }
}

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function loadSettings(): Settings {
  const r = read(SETTINGS_KEY);
  if (!r) return { ...DEFAULT_SETTINGS };
  const d = DEFAULT_SETTINGS;
  return {
    instrument: INSTRUMENTS.includes(r.instrument as Instrument) ? (r.instrument as Instrument) : d.instrument,
    naming: r.naming === 'solfege' || r.naming === 'letter' ? r.naming : d.naming,
    showFreqBefore: typeof r.showFreqBefore === 'boolean' ? r.showFreqBefore : d.showFreqBefore,
    progressive: typeof r.progressive === 'boolean' ? r.progressive : d.progressive,
    volume: clamp(num(r.volume, d.volume), 0, 1),
  };
}

export function saveSettings(s: Settings): void { write(SETTINGS_KEY, s); }

export function loadProgress(): QuizState {
  const r = read(PROGRESS_KEY);
  const init = initialState();
  if (!r) return init;
  const stats: QuizState['stats'] = {};
  if (r.stats && typeof r.stats === 'object') {
    for (const n of UNLOCK_ORDER) {
      const s = (r.stats as Record<string, any>)[n];
      if (s && typeof s === 'object') stats[n] = { seen: num(s.seen, 0), correct: num(s.correct, 0) };
    }
  }
  return {
    unlocked: clamp(Math.round(num(r.unlocked, START_COUNT)), START_COUNT, UNLOCK_ORDER.length),
    recent: Array.isArray(r.recent) ? r.recent.filter((x): x is boolean => typeof x === 'boolean').slice(-WINDOW) : [],
    stats,
    score: num(r.score, 0),
    total: num(r.total, 0),
    streak: num(r.streak, 0),
    bestStreak: num(r.bestStreak, 0),
  };
}

export function saveProgress(p: QuizState): void { write(PROGRESS_KEY, p); }
