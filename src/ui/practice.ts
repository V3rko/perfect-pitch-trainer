import { DIFFICULTY, INSTRUMENTS, INSTRUMENT_LABELS, type Instrument } from '../levels';
import { NATURALS, PCS, type PitchClass } from '../notes';
import { topConfusions } from '../engine';
import type { App } from './app';
import { h } from './dom';
import { QuizSession } from './quiz';

const OCTAVES = [2, 3, 4, 5, 6];

function toggle<T>(list: T[], v: T, order: readonly T[]): T[] {
  const next = list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
  return order.filter((x) => next.includes(x));
}

export function createPractice(app: App) {
  const cfg = () => app.practice;
  const session = new QuizSession(app, {
    mode: 'practice',
    spec: () => ({ notes: cfg().notes, instruments: cfg().instruments, octaves: cfg().octaves }),
    layoutNotes: () => cfg().notes,
    noteLen: () => DIFFICULTY[app.settings.difficulty].noteLen,
    timeLimit: () => DIFFICULTY[app.settings.difficulty].timeLimit,
  });

  function chips<T extends string | number>(items: readonly T[], selected: T[], label: (x: T) => string, set: (v: T[]) => void, order: readonly T[]) {
    return h('div', { class: 'chips' }, ...items.map((x) =>
      h('button', {
        class: `chip ${selected.includes(x) ? 'on' : ''}`, 'aria-pressed': String(selected.includes(x)),
        onclick: () => { const n = toggle(selected, x, order); if (n.length) { set(n); session.resetSession(); app.render(); } },
      }, label(x))));
  }

  function setNotes(n: PitchClass[]) { app.practice.notes = n; session.resetSession(); app.render(); }

  function setup(): HTMLElement {
    const c = cfg();
    const pairs = topConfusions(app.engine.progress, 3);
    return h('section', { class: 'card' },
      h('h2', {}, 'Practice setup'),
      h('p', { class: 'hint' }, 'Free training. Counts in your stats, not in level progress.'),
      h('h3', {}, 'Notes'),
      chips(PCS, c.notes, app.name, (v) => (app.practice.notes = v), PCS),
      h('div', { class: 'chips presets' },
        h('button', { class: 'chip', onclick: () => setNotes([...NATURALS]) }, 'Naturals'),
        h('button', { class: 'chip', onclick: () => setNotes([...PCS]) }, 'All 12'),
        ...pairs.map((p) => h('button', {
          class: 'chip', onclick: () => setNotes(PCS.filter((x) => x === p.target || x === p.guess)),
        }, `${app.name(p.target)} / ${app.name(p.guess)}`))),
      h('h3', {}, 'Instruments'),
      chips(INSTRUMENTS, c.instruments, (i: Instrument) => INSTRUMENT_LABELS[i], (v) => (app.practice.instruments = v), INSTRUMENTS),
      h('h3', {}, 'Octaves'),
      chips(OCTAVES, c.octaves, String, (v) => (app.practice.octaves = v), OCTAVES));
  }

  function view(): HTMLElement {
    const idle = h('div', { class: 'display' },
      h('div', { class: 'hint' }, 'Practice: ' + (cfg().notes.length < 2 ? 'pick at least 2 notes.' : cfg().notes.map(app.name).join(' · '))));
    return h('main', {}, session.view(idle), session.active ? null : setup());
  }

  return { view, session };
}
