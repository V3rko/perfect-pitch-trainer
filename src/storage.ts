import { PCS, isPitchClass, type Naming, type PitchClass } from './notes';
import { INSTRUMENTS, LEVELS, PASS_WINDOW, UNLOCK_WINDOW, levelById, type Difficulty, type Instrument } from './levels';
import { initialProgress, type Progress } from './engine';

export interface Settings {
  instrument: Instrument;
  naming: Naming;
  difficulty: Difficulty;
  showFreqBefore: boolean;
  volume: number;
}

export const DEFAULT_SETTINGS: Settings = {
  instrument: 'piano', naming: 'letter', difficulty: 'normal', showFreqBefore: false, volume: 0.8,
};

const SETTINGS_KEY = 'ppt2.settings';
const PROGRESS_KEY = 'ppt2.progress';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);

function read(key: string): Obj | null {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? 'null');
    return isObj(v) ? v : null;
  } catch {
    return null;
  }
}
function write(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* full or blocked */ }
}

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const int = (v: unknown, d: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(num(v, d))));
const bools = (v: unknown, max: number) =>
  Array.isArray(v) ? v.filter((x): x is boolean => typeof x === 'boolean').slice(-max) : [];

export function loadSettings(): Settings {
  const r = read(SETTINGS_KEY);
  const d = DEFAULT_SETTINGS;
  if (!r) return { ...d };
  return {
    instrument: INSTRUMENTS.includes(r.instrument as Instrument) ? (r.instrument as Instrument) : d.instrument,
    naming: r.naming === 'solfege' || r.naming === 'letter' ? r.naming : d.naming,
    difficulty: r.difficulty === 'easy' || r.difficulty === 'normal' || r.difficulty === 'hard' ? r.difficulty : d.difficulty,
    showFreqBefore: typeof r.showFreqBefore === 'boolean' ? r.showFreqBefore : d.showFreqBefore,
    volume: Math.min(1, Math.max(0, num(r.volume, d.volume))),
  };
}
export function saveSettings(s: Settings): void { write(SETTINGS_KEY, s); }

export function loadProgress(): Progress {
  const r = read(PROGRESS_KEY);
  const p = initialProgress();
  if (!r) return p;
  const n = LEVELS.length;
  p.maxLevel = int(r.maxLevel, 1, 1, n);
  p.level = int(r.level, 1, 1, p.maxLevel);
  p.completed = Array.isArray(r.completed)
    ? [...new Set(r.completed.filter((x): x is number => Number.isInteger(x) && x >= 1 && x <= n))]
    : [];
  if (isObj(r.levels)) {
    for (const l of LEVELS) {
      const lp = r.levels[l.id];
      if (!isObj(lp)) continue;
      p.levels[l.id] = {
        unlocked: int(lp.unlocked, 0, 0, levelById(l.id).unlock.length),
        recentUnlock: bools(lp.recentUnlock, UNLOCK_WINDOW),
        recentPass: bools(lp.recentPass, PASS_WINDOW),
      };
    }
  }
  if (isObj(r.stats)) {
    for (const pc of PCS) {
      const s = r.stats[pc];
      if (isObj(s)) p.stats[pc] = { seen: num(s.seen, 0), correct: num(s.correct, 0) };
    }
  }
  if (isObj(r.confusion)) {
    for (const [t, row] of Object.entries(r.confusion)) {
      if (!isPitchClass(t) || !isObj(row)) continue;
      const clean: Partial<Record<PitchClass, number>> = {};
      for (const [g, c] of Object.entries(row)) if (isPitchClass(g) && typeof c === 'number' && c > 0) clean[g] = c;
      if (Object.keys(clean).length) p.confusion[t] = clean;
    }
  }
  if (isObj(r.days)) {
    for (const [k, v] of Object.entries(r.days)) if (/^\d{4}-\d\d-\d\d$/.test(k) && typeof v === 'number') p.days[k] = v;
  }
  if (isObj(r.totals)) {
    const t = r.totals;
    p.totals = { answers: num(t.answers, 0), correct: num(t.correct, 0), streak: num(t.streak, 0), bestStreak: num(t.bestStreak, 0) };
  }
  return p;
}
export function saveProgress(p: Progress): void { write(PROGRESS_KEY, p); }
