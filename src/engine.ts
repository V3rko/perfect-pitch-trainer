import { PCS, transpose, type Pitch, type PitchClass } from './notes';
import {
  DIFFICULTY, LEVELS, PASS_WINDOW, RANDOM_POOL, UNLOCK_THRESHOLD, UNLOCK_WINDOW, levelById,
  type Difficulty, type Instrument, type Level,
} from './levels';

export interface NoteStat { seen: number; correct: number }
export interface LevelProgress { unlocked: number; recentUnlock: boolean[]; recentPass: boolean[] }
export interface Progress {
  level: number;
  maxLevel: number;
  completed: number[];
  levels: Record<number, LevelProgress>;
  stats: Partial<Record<PitchClass, NoteStat>>;
  confusion: Partial<Record<PitchClass, Partial<Record<PitchClass, number>>>>;
  days: Record<string, number>;
  totals: { answers: number; correct: number; streak: number; bestStreak: number };
}

export interface QuestionSpec {
  notes: PitchClass[];
  instruments: Instrument[];
  octaves: number[];
  distractor?: boolean;
  chord?: boolean;
}
export interface Question {
  target: Pitch;
  instrument: Instrument;
  chordUpper?: Pitch;
  distractor?: Pitch[];
}
export interface AnswerResult {
  correct: boolean;
  target: Pitch;
  guess: PitchClass | null;
  unlocked?: PitchClass;
  levelPassed?: number;
}

export const DAY_GOAL = 20;
export type Rng = () => number;
const pick = <T>(xs: readonly T[], rng: Rng): T => xs[Math.min(xs.length - 1, Math.floor(rng() * xs.length))];

export const newLevelProgress = (): LevelProgress => ({ unlocked: 0, recentUnlock: [], recentPass: [] });

export function initialProgress(): Progress {
  return {
    level: 1, maxLevel: 1, completed: [], levels: {}, stats: {}, confusion: {}, days: {},
    totals: { answers: 0, correct: 0, streak: 0, bestStreak: 0 },
  };
}

export function dayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Consecutive days with >= DAY_GOAL answers, ending today (or yesterday if today isn't done yet). */
export function dayStreak(days: Record<string, number>, today: Date): number {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if ((days[dayKey(d)] ?? 0) < DAY_GOAL) d.setDate(d.getDate() - 1);
  let n = 0;
  while ((days[dayKey(d)] ?? 0) >= DAY_GOAL) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function topConfusions(p: Progress, n: number): { target: PitchClass; guess: PitchClass; count: number }[] {
  const out: { target: PitchClass; guess: PitchClass; count: number }[] = [];
  for (const t of PCS) for (const g of PCS) {
    const c = p.confusion[t]?.[g] ?? 0;
    if (c > 0) out.push({ target: t, guess: g, count: c });
  }
  return out.sort((a, b) => b.count - a.count).slice(0, n);
}

export function makeQuestion(spec: QuestionSpec, rng: Rng, lastPc?: PitchClass): Question {
  const pool = spec.notes.length > 1 ? spec.notes.filter((n) => n !== lastPc) : spec.notes;
  const target: Pitch = { pc: pick(pool, rng), octave: pick(spec.octaves, rng) };
  const q: Question = { target, instrument: pick(spec.instruments, rng) };
  if (spec.chord) q.chordUpper = transpose(target, 3 + Math.floor(rng() * 10)); // 3..12
  if (spec.distractor) {
    q.distractor = Array.from({ length: 4 }, () => ({ pc: pick(PCS, rng), octave: 3 + Math.floor(rng() * 3) }));
  }
  return q;
}

const accuracy = (xs: boolean[]) => (xs.length ? xs.filter(Boolean).length / xs.length : 0);

export class Engine {
  private current: Question | null = null;
  private lastPc: PitchClass | undefined;

  constructor(
    public progress: Progress,
    public difficulty: Difficulty,
    private rng: Rng = Math.random,
    private now: () => Date = () => new Date(),
  ) {}

  get pending(): Question | null { return this.current; }
  get level(): Level { return levelById(this.progress.level); }

  levelProgress(id = this.progress.level): LevelProgress {
    return (this.progress.levels[id] ??= newLevelProgress());
  }

  activeNotes(id = this.progress.level): PitchClass[] {
    const lvl = levelById(id);
    const set = new Set([...lvl.start, ...lvl.unlock.slice(0, this.levelProgress(id).unlocked)]);
    return PCS.filter((pc) => set.has(pc));
  }

  /** Next note waiting to be unlocked in the current level, if any. */
  nextUnlock(): PitchClass | undefined {
    return this.level.unlock[this.levelProgress().unlocked];
  }

  levelSpec(chosen: Instrument): QuestionSpec {
    const l = this.level;
    return {
      notes: this.activeNotes(),
      instruments: l.instruments === 'random' ? RANDOM_POOL : [chosen],
      octaves: l.octaves,
      distractor: l.distractor,
      chord: l.chord,
    };
  }

  setLevel(id: number): void {
    if (id >= 1 && id <= this.progress.maxLevel && id <= LEVELS.length) this.progress.level = id;
    this.cancel();
  }

  cancel(): void { this.current = null; }

  next(spec: QuestionSpec): Question {
    this.current = makeQuestion(spec, this.rng, this.lastPc);
    this.lastPc = this.current.target.pc;
    return this.current;
  }

  /** `guess === null` means the time ran out. */
  answer(guess: PitchClass | null, mode: 'learn' | 'practice'): AnswerResult | null {
    const q = this.current;
    if (!q) return null;
    this.current = null;
    const p = this.progress;
    const target = q.target;
    const correct = guess === target.pc;

    const st = (p.stats[target.pc] ??= { seen: 0, correct: 0 });
    st.seen++;
    if (correct) st.correct++;
    if (!correct && guess) {
      const row = (p.confusion[target.pc] ??= {});
      row[guess] = (row[guess] ?? 0) + 1;
    }
    const day = dayKey(this.now());
    p.days[day] = (p.days[day] ?? 0) + 1;
    const t = p.totals;
    t.answers++;
    if (correct) { t.correct++; t.streak++; t.bestStreak = Math.max(t.bestStreak, t.streak); } else t.streak = 0;

    const result: AnswerResult = { correct, target, guess };
    if (mode !== 'learn') return result;

    const lvl = this.level;
    const lp = this.levelProgress();
    if (lp.unlocked < lvl.unlock.length) {
      lp.recentUnlock.push(correct);
      if (lp.recentUnlock.length > UNLOCK_WINDOW) lp.recentUnlock.shift();
      if (lp.recentUnlock.length >= UNLOCK_WINDOW && accuracy(lp.recentUnlock) >= UNLOCK_THRESHOLD) {
        result.unlocked = lvl.unlock[lp.unlocked];
        lp.unlocked++;
        lp.recentUnlock = [];
      }
      return result;
    }

    lp.recentPass.push(correct);
    if (lp.recentPass.length > PASS_WINDOW) lp.recentPass.shift();
    if (lp.recentPass.length >= PASS_WINDOW && accuracy(lp.recentPass) >= DIFFICULTY[this.difficulty].target - 1e-9) {
      result.levelPassed = lvl.id;
      lp.recentPass = [];
      if (!p.completed.includes(lvl.id)) p.completed.push(lvl.id);
      if (lvl.id < LEVELS.length) {
        p.maxLevel = Math.max(p.maxLevel, lvl.id + 1);
        p.level = lvl.id + 1;
      }
    }
    return result;
  }
}
