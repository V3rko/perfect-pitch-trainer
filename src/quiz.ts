import { NOTES, type NoteName } from './notes';

/** First three are the starting set; the rest unlock in this order. */
export const UNLOCK_ORDER: NoteName[] = ['C', 'E', 'G', 'A', 'D', 'F', 'B'];
export const START_COUNT = 3;
export const WINDOW = 20;
export const THRESHOLD = 0.8;

export interface NoteStat { seen: number; correct: number }

export interface QuizState {
  unlocked: number;            // how many of UNLOCK_ORDER are active
  recent: boolean[];           // results since last unlock (max WINDOW)
  stats: Partial<Record<NoteName, NoteStat>>;
  score: number;
  total: number;
  streak: number;
  bestStreak: number;
}

export interface AnswerResult {
  correct: boolean;
  target: NoteName;
  unlocked?: NoteName;
}

export function initialState(): QuizState {
  return { unlocked: START_COUNT, recent: [], stats: {}, score: 0, total: 0, streak: 0, bestStreak: 0 };
}

export class Quiz {
  state: QuizState;
  progressive: boolean;
  private current: NoteName | null = null;
  private last: NoteName | null = null;

  constructor(
    opts: { progressive?: boolean; state?: QuizState } = {},
    private rng: () => number = Math.random,
  ) {
    this.progressive = opts.progressive ?? true;
    this.state = opts.state ?? initialState();
  }

  activeNotes(): NoteName[] {
    if (!this.progressive) return [...NOTES];
    const set = new Set(UNLOCK_ORDER.slice(0, this.state.unlocked));
    return NOTES.filter((n) => set.has(n)); // keep scale order for display
  }

  get pending(): NoteName | null { return this.current; }

  /** Pick a new random target, never the same as the previous one. */
  next(): NoteName {
    const pool = this.activeNotes().filter((n) => n !== this.last);
    const idx = Math.min(pool.length - 1, Math.floor(this.rng() * pool.length));
    this.current = pool[idx];
    this.last = this.current;
    return this.current;
  }

  answer(guess: NoteName): AnswerResult | null {
    const target = this.current;
    if (!target) return null;
    this.current = null;
    const correct = guess === target;
    const s = this.state;
    const stat = (s.stats[target] ??= { seen: 0, correct: 0 });
    stat.seen++;
    s.total++;
    if (correct) {
      stat.correct++;
      s.score++;
      s.streak++;
      s.bestStreak = Math.max(s.bestStreak, s.streak);
    } else {
      s.streak = 0;
    }
    const result: AnswerResult = { correct, target };
    if (this.progressive && s.unlocked < UNLOCK_ORDER.length) {
      s.recent.push(correct);
      if (s.recent.length > WINDOW) s.recent.shift();
      const acc = s.recent.filter(Boolean).length / s.recent.length;
      if (s.recent.length >= WINDOW && acc >= THRESHOLD) {
        result.unlocked = UNLOCK_ORDER[s.unlocked];
        s.unlocked++;
        s.recent = [];
      }
    }
    return result;
  }

  /** Accuracy over the current unlock window (0..1), or null if empty. */
  windowAccuracy(): number | null {
    const r = this.state.recent;
    return r.length ? r.filter(Boolean).length / r.length : null;
  }

  resetProgress(): void {
    this.state = initialState();
    this.current = null;
    this.last = null;
  }
}
