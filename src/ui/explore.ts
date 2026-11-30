import { INSTRUMENT_LABELS } from '../levels';
import { NATURALS, PCS, formatHz, frequency, type Pitch, type PitchClass } from '../notes';
import type { App } from './app';
import { h } from './dom';
import { NOTE_COLORS, keyboard } from './keyboard';

export function createExplore(app: App) {
  let octave = 4;
  let current: Pitch | null = null;
  let scaleToken = 0;

  function play(pc: PitchClass) {
    current = { pc, octave };
    void app.player.playPitch(current, app.settings.instrument, 1.6, app.settings.volume);
    app.render();
  }

  async function scale(notes: PitchClass[]) {
    const tok = ++scaleToken;
    for (const pc of notes) {
      if (tok !== scaleToken || app.tab !== 'explore') return;
      play(pc);
      await new Promise((r) => setTimeout(r, 600));
    }
  }

  function view(): HTMLElement {
    const display = current
      ? h('div', { class: 'display' },
          h('div', { class: 'big', style: `color:${NOTE_COLORS[current.pc]}` }, `${app.name(current.pc)}${current.octave}`),
          h('div', { class: 'hz' }, formatHz(frequency(current))),
          h('div', { class: 'hint' }, `${INSTRUMENT_LABELS[app.settings.instrument]} · octave ${current.octave}`))
      : h('div', { class: 'display' },
          h('div', { class: 'hint' }, 'Tap a note to hear it and see its frequency.'),
          h('div', { class: 'hint' }, 'Listen for each note\'s character, not just high vs low.'));
    return h('main', {},
      display,
      h('div', { class: 'chips center' }, ...[2, 3, 4, 5, 6].map((o) =>
        h('button', { class: `chip ${o === octave ? 'on' : ''}`, onclick: () => { octave = o; app.render(); } }, `Octave ${o}`))),
      keyboard({
        label: app.name,
        sub: (pc) => frequency({ pc, octave }).toFixed(1),
        enabled: () => true,
        extra: (pc) => (current?.pc === pc && current.octave === octave ? 'playing' : ''),
        showAccidentals: true,
        onPress: play,
      }),
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: () => void scale(NATURALS) }, 'Naturals C → B'),
        h('button', { class: 'btn', onclick: () => void scale(PCS) }, 'All 12')));
  }

  return { view, stop: () => { scaleToken++; } };
}
