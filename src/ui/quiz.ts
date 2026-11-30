import { formatHz, frequency, isAccidental, type PitchClass } from '../notes';
import { DIFFICULTY, INSTRUMENT_LABELS } from '../levels';
import type { AnswerResult, Question, QuestionSpec } from '../engine';
import type { App } from './app';
import { h, pct, toast } from './dom';
import { keyboard } from './keyboard';

export const SESSION_LEN = 60;
type Phase = 'idle' | 'asking' | 'answered' | 'summary';

export interface QuizHooks {
  mode: 'learn' | 'practice';
  spec(): QuestionSpec;
  /** All notes that may appear in this mode (locked ones shown disabled). */
  layoutNotes(): PitchClass[];
  noteLen(): number;
  timeLimit(): number | null;
  onResult?(r: AnswerResult): void;
}

/** One question/answer loop, shared by Learn and Practice. */
export class QuizSession {
  phase: Phase = 'idle';
  private q: Question | null = null;
  private result: AnswerResult | null = null;
  private replaysLeft = 0;
  private timer: number | undefined;
  private deadline: number | null = null;
  private limit: number | null = null;
  private token = 0;
  count = 0;
  correct = 0;
  private run = 0;
  bestRun = 0;
  events: string[] = [];

  constructor(private app: App, private hooks: QuizHooks) {}

  get active(): boolean { return this.phase !== 'idle'; }

  private rules() { return DIFFICULTY[this.app.settings.difficulty]; }

  private clearTimer() {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.deadline = null;
  }

  /** Stop everything (tab change, app backgrounded). Session counters are kept. */
  cancel(): void {
    this.token++;
    this.clearTimer();
    this.app.player.stop();
    this.app.engine.cancel();
    if (this.phase === 'asking' || this.phase === 'answered') this.phase = 'idle';
  }

  resetSession(): void {
    this.cancel();
    this.phase = 'idle';
    this.count = this.correct = this.run = this.bestRun = 0;
    this.events = [];
  }

  private async playCurrent(): Promise<void> {
    const q = this.q;
    if (!q) return;
    const tok = ++this.token;
    const s = this.app.settings;
    let delay: number | null;
    try {
      delay = await this.app.player.playQuestion(q, this.hooks.noteLen(), s.volume);
    } catch {
      toast('Could not load the sound');
      return;
    }
    if (delay === null || tok !== this.token || this.phase !== 'asking') return;
    if (this.limit !== null && this.deadline === null) {
      const ms = (delay + this.limit) * 1000;
      this.deadline = performance.now() + ms;
      this.timer = window.setTimeout(() => this.answer(null), ms);
      this.app.render();
    }
  }

  ask(): void {
    if (this.count >= SESSION_LEN) this.resetSession();
    this.clearTimer();
    this.result = null;
    this.q = this.app.engine.next(this.hooks.spec());
    this.replaysLeft = this.rules().replays;
    this.limit = this.hooks.timeLimit();
    this.phase = 'asking';
    this.app.render();
    void this.playCurrent();
  }

  replay(): void {
    if (this.phase === 'asking') {
      if (this.replaysLeft <= 0) return;
      this.replaysLeft--;
      const tok = ++this.token;
      void this.app.player.playQuestion(this.q!, this.hooks.noteLen(), this.app.settings.volume)
        .then(() => { if (tok === this.token) this.app.render(); });
      this.app.render();
    } else if (this.phase === 'answered' && this.q) {
      void this.app.player.playQuestion(this.q, this.hooks.noteLen(), this.app.settings.volume, false);
    }
  }

  answer(guess: PitchClass | null): void {
    if (this.phase !== 'asking') return;
    this.token++;
    this.clearTimer();
    const r = this.app.engine.answer(guess, this.hooks.mode);
    if (!r) return;
    this.result = r;
    this.phase = 'answered';
    this.count++;
    if (r.correct) { this.correct++; this.run++; this.bestRun = Math.max(this.bestRun, this.run); } else this.run = 0;
    if (r.unlocked) { const m = `New note unlocked: ${this.app.name(r.unlocked)}`; this.events.push(m); toast(`🎉 ${m}`); }
    if (r.levelPassed) { const m = `Level ${r.levelPassed} passed!`; this.events.push(m); toast(`🏆 ${m}`, 4000); }
    this.app.persist();
    this.hooks.onResult?.(r);
    if (!r.correct && this.rules().replayCorrectOnWrong && this.q) {
      void this.app.player.playQuestion(this.q, this.hooks.noteLen(), this.app.settings.volume, false);
    } else {
      this.app.player.stop();
    }
    this.app.render();
  }

  private comparePlay(pc: PitchClass): void {
    const q = this.q;
    if (!q) return;
    void this.app.player.playPitch({ pc, octave: q.target.octave }, q.instrument, this.hooks.noteLen(), this.app.settings.volume);
  }

  // ---------- view ----------
  view(idleDisplay: HTMLElement): HTMLElement {
    const app = this.app;
    const name = app.name;
    if (this.phase === 'summary') return this.summaryView();

    let display = idleDisplay;
    const q = this.q;
    if (this.phase === 'asking' && q) {
      const hint = q.chordUpper ? 'Two notes — which is the LOWEST?'
        : q.distractor ? 'Ignore the melody — name the LAST note.' : 'Which note is it?';
      display = h('div', { class: 'display' },
        h('div', { class: 'big' }, '?'),
        app.settings.showFreqBefore ? h('div', { class: 'hz' }, formatHz(frequency(q.target))) : null,
        h('div', { class: 'hint' }, hint),
        this.timerBar());
    } else if (this.phase === 'answered' && q && this.result) {
      const r = this.result;
      const t = r.target;
      display = h('div', { class: 'display' },
        h('div', { class: `big ${r.correct ? 'ok' : 'bad'}` }, `${r.correct ? '✓' : '✗'} ${name(t.pc)}`),
        h('div', { class: 'hz' }, formatHz(frequency(t))),
        h('div', { class: 'hint' }, `${INSTRUMENT_LABELS[q.instrument]} · octave ${t.octave}`),
        h('div', { class: 'hint' }, r.correct ? 'Correct! Tap any note to compare.'
          : r.guess ? `You chose ${name(r.guess)}. Tap both keys to compare.` : 'Time\'s up! Tap the keys to compare.'));
    }

    const layout = this.hooks.layoutNotes();
    const enabledSet = new Set(this.phase === 'asking' ? this.hooks.spec().notes : this.phase === 'answered' ? layout : []);
    const kb = keyboard({
      label: name,
      sub: (pc) => (this.phase === 'answered' && q ? frequency({ pc, octave: q.target.octave }).toFixed(1) : null),
      enabled: (pc) => enabledSet.has(pc),
      extra: (pc) => {
        if (this.phase !== 'answered' || !this.result) return '';
        if (pc === this.result.target.pc) return 'correct';
        if (pc === this.result.guess) return 'wrong';
        return '';
      },
      showAccidentals: layout.some(isAccidental),
      onPress: (pc) => (this.phase === 'asking' ? this.answer(pc) : this.comparePlay(pc)),
    });

    const rules = this.rules();
    let actions: HTMLElement;
    if (this.phase === 'idle') {
      actions = h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: () => this.ask() },
        this.count > 0 ? `▶ Continue (${this.count}/${SESSION_LEN})` : '▶ Start session'));
    } else {
      const replayLabel = this.phase === 'asking'
        ? (rules.replays === Infinity ? '↻ Replay' : `↻ Replay (${this.replaysLeft})`) : '↻ Hear it again';
      const last = this.count >= SESSION_LEN && this.phase === 'answered';
      actions = h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: () => this.replay(), disabled: this.phase === 'asking' && this.replaysLeft <= 0 }, replayLabel),
        h('button', {
          class: 'btn primary', disabled: this.phase === 'asking',
          onclick: () => (last ? ((this.phase = 'summary'), app.render()) : this.ask()),
        }, last ? 'See results →' : 'Next →'));
    }

    const session = h('div', { class: 'session' },
      h('div', { class: 'progress' }, h('div', { style: `width:${(this.count / SESSION_LEN) * 100}%` })),
      h('div', { class: 'note-line' },
        `Session ${this.count}/${SESSION_LEN} · ${this.correct} correct` + (this.count ? ` (${pct(this.correct / this.count)})` : '') +
        ` · ${rules.label}`));

    return h('div', { class: 'quiz' }, display, kb, actions, session);
  }

  private timerBar(): HTMLElement | null {
    if (this.limit === null) return null;
    if (this.deadline === null) return h('div', { class: 'timer' }, h('div', { style: 'width:100%' }));
    const remain = Math.max(0, this.deadline - performance.now());
    const frac = remain / (this.limit * 1000);
    return h('div', { class: 'timer' },
      h('div', { style: `width:${Math.min(100, frac * 100)}%;animation-duration:${remain}ms` }));
  }

  private summaryView(): HTMLElement {
    const acc = this.count ? this.correct / this.count : 0;
    const msg = acc >= 0.9 ? 'Excellent work!' : acc >= 0.7 ? 'Good session — keep going daily.' : 'Hard one! Short daily sessions are what make it click.';
    return h('div', { class: 'card summary' },
      h('h2', {}, 'Session complete'),
      h('div', { class: 'stats' },
        h('div', {}, h('b', {}, `${this.correct}/${this.count}`), 'correct'),
        h('div', {}, h('b', {}, pct(acc)), 'accuracy'),
        h('div', {}, h('b', {}, String(this.bestRun)), 'best run')),
      h('p', { class: 'hint' }, msg),
      ...this.events.map((e) => h('p', { class: 'event' }, e)),
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: () => this.app.go('progress') }, 'See progress'),
        h('button', { class: 'btn primary', onclick: () => { this.resetSession(); this.ask(); } }, 'New session')));
  }
}

