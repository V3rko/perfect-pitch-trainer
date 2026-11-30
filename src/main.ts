import './style.css';
import { registerSW } from 'virtual:pwa-register';
import { NOTES, frequency, displayName, formatHz, type NoteName } from './notes';
import { Quiz, WINDOW, THRESHOLD, UNLOCK_ORDER, type AnswerResult } from './quiz';
import { Player } from './audio';
import {
  loadSettings, saveSettings, loadProgress, saveProgress, INSTRUMENTS,
  type Settings, type Instrument,
} from './storage';

registerSW({ immediate: true });

const NOTE_COLORS: Record<NoteName, string> = {
  C: '#f87171', D: '#fb923c', E: '#facc15', F: '#4ade80', G: '#38bdf8', A: '#a5b4fc', B: '#f0abfc',
};
const INSTRUMENT_LABELS: Record<Instrument, string> = {
  piano: 'Piano', guitar: 'Guitar', violin: 'Violin', flute: 'Flute', sine: 'Pure tone',
};

type Tab = 'explore' | 'quiz' | 'settings';
type Phase = 'idle' | 'asking' | 'answered';

const settings: Settings = loadSettings();
const quiz = new Quiz({ progressive: settings.progressive, state: loadProgress() });
const player = new Player(import.meta.env.BASE_URL);

let tab: Tab = 'explore';
let phase: Phase = 'idle';
let last: { result: AnswerResult; guess: NoteName } | null = null;
let exploreNote: NoteName | null = null;
let playingNote: NoteName | null = null;
let playingTimer: number | undefined;

// ---------- tiny DOM helper ----------
type Attrs = Record<string, string | number | boolean | ((e: Event) => void) | undefined>;
function h(tag: string, attrs: Attrs = {}, ...children: (Node | string | null | false)[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (typeof v === 'function') el.addEventListener(k.replace(/^on/, ''), v);
    else if (k === 'class') el.className = String(v);
    else if (k === 'style') el.setAttribute('style', String(v));
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  for (const c of children) if (c !== null && c !== false) el.append(c);
  return el;
}

const name = (n: NoteName) => displayName(n, settings.naming);
const hz = (n: NoteName) => formatHz(frequency(n));

function persist() {
  saveSettings(settings);
  saveProgress(quiz.state);
}

function toast(msg: string) {
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), 2700);
}

function play(n: NoteName) {
  playingNote = n;
  clearTimeout(playingTimer);
  playingTimer = window.setTimeout(() => { playingNote = null; render(); }, 600);
  player.play(n, settings.instrument, settings.volume).catch(() => {
    toast('Could not load sound — check your connection');
  });
}

// ---------- shared pieces ----------
function noteKey(n: NoteName, opts: { disabled?: boolean; extra?: string; showHz?: boolean; onClick: () => void }) {
  const cls = ['key', opts.extra ?? '', playingNote === n ? 'playing' : ''].join(' ').trim();
  return h('button', {
    class: cls, style: `--note:${NOTE_COLORS[n]}`, disabled: opts.disabled,
    'aria-label': `${name(n)} ${hz(n)}`, onclick: opts.onClick,
  }, name(n), opts.showHz ? h('small', {}, frequency(n).toFixed(1)) : null);
}

function keyboard(make: (n: NoteName) => HTMLElement) {
  return h('div', { class: 'keys' }, ...NOTES.map(make));
}

// ---------- Explore ----------
async function playScale() {
  for (const n of NOTES) {
    exploreNote = n;
    play(n);
    render();
    await new Promise((r) => setTimeout(r, 650));
  }
}

function renderExplore(): HTMLElement {
  const display = exploreNote
    ? h('div', { class: 'display' },
        h('div', { class: 'big', style: `color:${NOTE_COLORS[exploreNote]}` }, name(exploreNote)),
        h('div', { class: 'hz' }, hz(exploreNote)),
        h('div', { class: 'hint' }, `${INSTRUMENT_LABELS[settings.instrument]} · octave 4`))
    : h('div', { class: 'display' },
        h('div', { class: 'hint' }, 'Tap a note to hear it and see its frequency.'),
        h('div', { class: 'hint' }, 'Listen for the character of each note, not just high vs low.'));
  return h('main', {},
    display,
    keyboard((n) => noteKey(n, { showHz: true, onClick: () => { exploreNote = n; play(n); render(); } })),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => void playScale() }, 'Play C → B')),
  );
}

// ---------- Quiz ----------
function ask() {
  last = null;
  phase = 'asking';
  const n = quiz.next();
  play(n);
  render();
}

function replay() {
  const n = phase === 'answered' ? last?.result.target : quiz.pending;
  if (n) play(n);
}

function answer(guess: NoteName) {
  const result = quiz.answer(guess);
  if (!result) return;
  last = { result, guess };
  phase = 'answered';
  persist();
  if (result.unlocked) toast(`New note unlocked: ${name(result.unlocked)} 🎉`);
  render();
}

function renderQuiz(): HTMLElement {
  const active = new Set(quiz.activeNotes());
  const s = quiz.state;
  let display: HTMLElement;
  if (phase === 'idle') {
    display = h('div', { class: 'display' },
      h('div', { class: 'hint' }, 'A note will play. Tap the one you think it is.'),
      h('div', { class: 'hint' }, `Notes in play: ${quiz.activeNotes().map(name).join(' · ')}`));
  } else if (phase === 'asking') {
    const target = quiz.pending!;
    display = h('div', { class: 'display' },
      h('div', { class: 'big' }, '?'),
      settings.showFreqBefore ? h('div', { class: 'hz' }, hz(target)) : null,
      h('div', { class: 'hint' }, 'Which note is it?'));
  } else {
    const { result, guess } = last!;
    const t = result.target;
    display = h('div', { class: 'display' },
      h('div', { class: `big ${result.correct ? 'ok' : 'bad'}` }, result.correct ? `✓ ${name(t)}` : `✗ ${name(t)}`),
      h('div', { class: 'hz' }, hz(t)),
      h('div', { class: 'hint' }, result.correct
        ? 'Correct! Tap any note to compare.'
        : `You chose ${name(guess)} (${hz(guess)}). Tap both to compare.`));
  }

  const keys = keyboard((n) => {
    const locked = !active.has(n);
    let extra = '';
    if (phase === 'answered' && last) {
      if (n === last.result.target) extra = 'correct';
      else if (n === last.guess) extra = 'wrong';
    }
    return noteKey(n, {
      extra,
      showHz: phase === 'answered',
      disabled: locked || phase === 'idle',
      onClick: () => (phase === 'asking' ? answer(n) : play(n)),
    });
  });

  const actions = phase === 'idle'
    ? h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: ask }, '▶ Play a note'))
    : h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: replay }, '↻ Replay'),
        h('button', { class: 'btn primary', onclick: ask, disabled: phase === 'asking' }, 'Next note →'));

  const acc = quiz.windowAccuracy();
  const unlocking = quiz.progressive && s.unlocked < UNLOCK_ORDER.length;
  const progress = unlocking
    ? h('div', {},
        h('div', { class: 'progress' }, h('div', { style: `width:${(s.recent.length / WINDOW) * 100}%` })),
        h('div', { class: 'note-line' },
          `Next unlock: ${name(UNLOCK_ORDER[s.unlocked])} — ${s.recent.length}/${WINDOW} answers` +
          (acc !== null ? `, ${Math.round(acc * 100)}% (need ${THRESHOLD * 100}%)` : '')))
    : h('div', { class: 'note-line' }, quiz.progressive ? 'All 7 notes unlocked!' : 'All 7 notes mode');

  return h('main', {},
    display, keys, actions,
    h('div', { class: 'stats' },
      h('div', {}, h('b', {}, String(s.score)), 'correct'),
      h('div', {}, h('b', {}, s.total ? `${Math.round((s.score / s.total) * 100)}%` : '–'), 'accuracy'),
      h('div', {}, h('b', {}, String(s.streak)), 'streak'),
      h('div', {}, h('b', {}, String(s.bestStreak)), 'best')),
    progress,
  );
}

// ---------- Settings ----------
function field(label: string, control: HTMLElement) {
  return h('label', { class: 'field' }, h('span', {}, label), control);
}

function instrumentSelect(): HTMLElement {
  const sel = h('select', {
    'aria-label': 'Instrument',
    onchange: (e) => {
      settings.instrument = (e.target as HTMLSelectElement).value as Instrument;
      persist();
      player.preload(settings.instrument, NOTES);
      render();
    },
  }, ...INSTRUMENTS.map((i) => h('option', { value: i, selected: i === settings.instrument }, INSTRUMENT_LABELS[i])));
  return sel;
}

function renderSettings(): HTMLElement {
  const s = quiz.state;
  const rows = NOTES.map((n) => {
    const st = s.stats[n];
    return h('tr', {},
      h('td', {}, `${name(n)}`),
      h('td', {}, hz(n)),
      h('td', {}, st ? `${st.correct}/${st.seen}` : '–'),
      h('td', {}, st && st.seen ? `${Math.round((st.correct / st.seen) * 100)}%` : '–'));
  });
  return h('main', {},
    h('section', { class: 'card' },
      h('h2', {}, 'Sound & display'),
      field('Instrument', instrumentSelect()),
      field('Note names', h('select', {
        onchange: (e) => { settings.naming = (e.target as HTMLSelectElement).value as Settings['naming']; persist(); render(); },
      }, h('option', { value: 'letter', selected: settings.naming === 'letter' }, 'C D E F G A B'),
         h('option', { value: 'solfege', selected: settings.naming === 'solfege' }, 'Do Ré Mi Fa Sol La Si'))),
      field('Volume', h('input', {
        type: 'range', min: 0, max: 1, step: 0.05, value: settings.volume,
        onchange: (e) => { settings.volume = Number((e.target as HTMLInputElement).value); persist(); },
      }))),
    h('section', { class: 'card' },
      h('h2', {}, 'Quiz'),
      field('Unlock notes gradually', h('input', {
        type: 'checkbox', checked: settings.progressive,
        onchange: (e) => {
          settings.progressive = quiz.progressive = (e.target as HTMLInputElement).checked;
          phase = 'idle'; persist(); render();
        },
      })),
      field('Show frequency before answering', h('input', {
        type: 'checkbox', checked: settings.showFreqBefore,
        onchange: (e) => { settings.showFreqBefore = (e.target as HTMLInputElement).checked; persist(); },
      }))),
    h('section', { class: 'card' },
      h('h2', {}, 'Your results per note'),
      h('table', {},
        h('thead', {}, h('tr', {}, h('th', {}, 'Note'), h('th', {}, 'Frequency'), h('th', {}, 'Right'), h('th', {}, '%'))),
        h('tbody', {}, ...rows)),
      h('div', { class: 'row', style: 'margin-top:12px' },
        h('button', {
          class: 'btn danger',
          onclick: () => {
            if (!confirm('Reset all quiz progress and stats?')) return;
            quiz.resetProgress(); phase = 'idle'; last = null; persist(); render();
          },
        }, 'Reset progress'))),
    h('p', { class: 'note-line' }, 'Sounds: FluidR3 GM soundfont (MIT). A4 = 440 Hz, equal temperament.'),
  );
}

// ---------- shell ----------
function render() {
  const app = document.getElementById('app')!;
  const tabs: [Tab, string][] = [['explore', 'Explore'], ['quiz', 'Quiz'], ['settings', 'Settings']];
  const view = tab === 'explore' ? renderExplore() : tab === 'quiz' ? renderQuiz() : renderSettings();
  app.replaceChildren(h('div', { class: 'app' },
    h('header', {}, h('h1', {}, '🎵 Perfect Pitch'), tab !== 'settings' ? instrumentSelect() : null),
    view,
    h('nav', { class: 'tabs', role: 'tablist' }, ...tabs.map(([id, label]) =>
      h('button', {
        role: 'tab', 'aria-selected': String(tab === id),
        onclick: () => { tab = id; if (id !== 'quiz' && phase === 'asking') phase = 'idle'; render(); },
      }, label))),
  ));
}

player.preload(settings.instrument, NOTES);
render();
