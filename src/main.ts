import './style.css';
import { NATURALS, displayName, type PitchClass } from './notes';
import { Engine } from './engine';
import { Player } from './audio';
import { loadProgress, loadSettings, saveProgress, saveSettings } from './storage';
import type { App, Tab } from './ui/app';
import { h } from './ui/dom';
import { createLearn } from './ui/learn';
import { createPractice } from './ui/practice';
import { createExplore } from './ui/explore';
import { createProgress } from './ui/progress';
import { createSettings, instrumentSelect } from './ui/settings';
import { setupPlatform } from './platform';

const settings = loadSettings();

const app: App = {
  settings,
  engine: new Engine(loadProgress(), settings.difficulty),
  player: new Player(import.meta.env.BASE_URL),
  practice: { notes: [...NATURALS], instruments: [settings.instrument], octaves: [4] },
  tab: 'learn',
  render,
  persist() {
    saveSettings(app.settings);
    saveProgress(app.engine.progress);
  },
  go(tab: Tab) {
    stopAll();
    app.tab = tab;
    render();
    window.scrollTo(0, 0);
  },
  name: (pc: PitchClass) => displayName(pc, app.settings.naming),
};

const learn = createLearn(app);
const practice = createPractice(app);
const explore = createExplore(app);
const progress = createProgress(app, () => { learn.session.resetSession(); practice.session.resetSession(); });
const settingsView = createSettings(app, () => { learn.session.resetSession(); practice.session.resetSession(); });

/** Interrupt any question in progress (tab change, app backgrounded). */
function stopAll() {
  learn.session.cancel();
  practice.session.cancel();
  explore.stop();
  app.player.stop();
}

const TABS: [Tab, string, string][] = [
  ['learn', 'Learn', '🎯'], ['practice', 'Practice', '🎧'], ['explore', 'Explore', '🎹'],
  ['progress', 'Progress', '📈'], ['settings', 'Settings', '⚙️'],
];

function render() {
  const view = {
    learn: learn.view, practice: practice.view, explore: explore.view,
    progress: progress.view, settings: settingsView.view,
  }[app.tab]();
  const showInstrument = app.tab === 'learn' || app.tab === 'explore';
  document.getElementById('app')!.replaceChildren(h('div', { class: 'app' },
    h('header', {}, h('h1', {}, '🎵 Perfect Pitch'), showInstrument ? instrumentSelect(app) : null),
    view,
    h('nav', { class: 'tabs', role: 'tablist' }, ...TABS.map(([id, label, icon]) =>
      h('button', { role: 'tab', 'aria-selected': String(app.tab === id), onclick: () => app.go(id) },
        h('span', { class: 'icon', 'aria-hidden': 'true' }, icon), label)))));
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stopAll(); render(); }
});

setupPlatform(app);
app.player.preload(settings.instrument, app.engine.activeNotes().map((pc) => ({ pc, octave: 4 })));
render();
