import { DIFFICULTY, INSTRUMENTS, INSTRUMENT_LABELS, type Difficulty, type Instrument } from '../levels';
import type { App } from './app';
import { h, pct } from './dom';

export function instrumentSelect(app: App): HTMLElement {
  return h('select', {
    'aria-label': 'Instrument',
    onchange: (e) => { app.settings.instrument = (e.target as HTMLSelectElement).value as Instrument; app.persist(); app.render(); },
  }, ...INSTRUMENTS.map((i) => h('option', { value: i, selected: i === app.settings.instrument }, INSTRUMENT_LABELS[i])));
}

function field(label: string, control: HTMLElement, hint?: string) {
  return h('label', { class: 'field' }, h('span', {}, label, hint ? h('small', {}, hint) : null), control);
}

export function createSettings(app: App, onDifficulty: () => void) {
  function view(): HTMLElement {
    const s = app.settings;
    const diffs: Difficulty[] = ['easy', 'normal', 'hard'];
    const lim = (x: number | null) => (x === null ? 'none' : `${x} s`);
    return h('main', {},
      h('section', { class: 'card' },
        h('h2', {}, 'Difficulty'),
        h('div', { class: 'segmented' }, ...diffs.map((d) => h('button', {
          class: d === s.difficulty ? 'on' : '', 'aria-pressed': String(d === s.difficulty),
          onclick: () => { s.difficulty = d; app.engine.difficulty = d; onDifficulty(); app.persist(); app.render(); },
        }, DIFFICULTY[d].label))),
        h('table', { class: 'diff' },
          h('thead', {}, h('tr', {}, h('th', {}, ''), ...diffs.map((d) => h('th', { class: d === s.difficulty ? 'on' : '' }, DIFFICULTY[d].label)))),
          h('tbody', {},
            ...([
              ['Replays', (d: Difficulty) => (DIFFICULTY[d].replays === Infinity ? '∞' : String(DIFFICULTY[d].replays))],
              ['Note length', (d: Difficulty) => `${DIFFICULTY[d].noteLen} s`],
              ['Time limit', (d: Difficulty) => lim(DIFFICULTY[d].timeLimit)],
              ['Timed levels', (d: Difficulty) => `${DIFFICULTY[d].timedLimit} s`],
              ['Pass target', (d: Difficulty) => pct(DIFFICULTY[d].target)],
            ] as const).map(([k, f]) => h('tr', {}, h('td', {}, k), ...diffs.map((d) => h('td', { class: d === s.difficulty ? 'on' : '' }, f(d))))))),
        h('p', { class: 'note-line' }, 'On Easy the right note replays automatically after a mistake.')),
      h('section', { class: 'card' },
        h('h2', {}, 'Sound & display'),
        field('Instrument', instrumentSelect(app), 'Used on levels 1, 3, 4 and in Explore'),
        field('Note names', h('select', {
          onchange: (e) => { s.naming = (e.target as HTMLSelectElement).value as typeof s.naming; app.persist(); app.render(); },
        }, h('option', { value: 'letter', selected: s.naming === 'letter' }, 'C D E F G A B'),
           h('option', { value: 'solfege', selected: s.naming === 'solfege' }, 'Do Ré Mi Fa Sol La Si'))),
        field('Volume', h('input', {
          type: 'range', min: 0, max: 1, step: 0.05, value: s.volume,
          onchange: (e) => { s.volume = Number((e.target as HTMLInputElement).value); app.persist(); },
        })),
        field('Show frequency before answering', h('input', {
          type: 'checkbox', checked: s.showFreqBefore,
          onchange: (e) => { s.showFreqBefore = (e.target as HTMLInputElement).checked; app.persist(); },
        }), 'Makes the quiz much easier')),
      h('p', { class: 'note-line' }, 'Sounds: FluidR3 GM soundfont (MIT). A4 = 440 Hz, equal temperament.'));
  }
  return { view };
}
