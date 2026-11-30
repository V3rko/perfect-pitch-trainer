import { DAY_GOAL, dayKey, dayStreak, initialProgress, topConfusions } from '../engine';
import { LEVELS } from '../levels';
import { PCS, formatHz, frequency } from '../notes';
import type { App } from './app';
import { h, pct } from './dom';
import { NOTE_COLORS } from './keyboard';

export function createProgress(app: App, onReset: () => void) {
  function view(): HTMLElement {
    const p = app.engine.progress;
    const now = new Date();
    const today = p.days[dayKey(now)] ?? 0;
    const t = p.totals;
    const pairs = topConfusions(p, 6);
    const maxPair = pairs[0]?.count ?? 1;

    const overview = h('section', { class: 'card' },
      h('h2', {}, 'Overview'),
      h('div', { class: 'stats' },
        h('div', {}, h('b', {}, `🔥 ${dayStreak(p.days, now)}`), 'day streak'),
        h('div', {}, h('b', {}, `${Math.min(today, DAY_GOAL)}/${DAY_GOAL}`), 'today'),
        h('div', {}, h('b', {}, t.answers ? pct(t.correct / t.answers) : '–'), 'accuracy'),
        h('div', {}, h('b', {}, String(t.bestStreak)), 'best run')),
      h('div', { class: 'progress' }, h('div', { style: `width:${Math.min(1, today / DAY_GOAL) * 100}%` })),
      h('p', { class: 'note-line' }, today >= DAY_GOAL ? 'Daily goal reached ✓' : `Answer ${DAY_GOAL - today} more today to keep your streak.`),
      h('p', { class: 'note-line' }, `Level ${p.level}/${LEVELS.length} · ${p.completed.length} passed · ${t.answers} answers total`));

    const notes = h('section', { class: 'card' },
      h('h2', {}, 'Accuracy per note'),
      h('div', { class: 'bars' }, ...PCS.map((pc) => {
        const s = p.stats[pc];
        const acc = s && s.seen ? s.correct / s.seen : 0;
        return h('div', { class: 'bar-row' },
          h('span', { class: 'bar-label' }, app.name(pc)),
          h('div', { class: 'bar' }, h('div', { style: `width:${acc * 100}%;background:${NOTE_COLORS[pc]}` })),
          h('span', { class: 'bar-val' }, s && s.seen ? `${pct(acc)} · ${s.seen}` : '–'));
      })),
      h('p', { class: 'note-line' }, 'Octave-4 frequencies: ' + PCS.filter((x) => !x.includes('#') && !x.includes('b')).map((pc) => `${app.name(pc)} ${formatHz(frequency({ pc, octave: 4 }))}`).join(' · ')));

    const confusion = h('section', { class: 'card' },
      h('h2', {}, 'Most confused notes'),
      pairs.length === 0
        ? h('p', { class: 'hint' }, 'No mistakes recorded yet.')
        : h('div', { class: 'bars' }, ...pairs.map((c) => h('div', { class: 'bar-row' },
            h('span', { class: 'bar-label wide' }, `${app.name(c.target)} → ${app.name(c.guess)}`),
            h('div', { class: 'bar' }, h('div', { style: `width:${(c.count / maxPair) * 100}%;background:var(--bad)` })),
            h('button', {
              class: 'chip', onclick: () => {
                app.practice.notes = PCS.filter((x) => x === c.target || x === c.guess);
                app.go('practice');
              },
            }, `Drill ×${c.count}`)))),
      h('p', { class: 'note-line' }, '"D → E" means D was played and you answered E.'));

    const reset = h('div', { class: 'row' }, h('button', {
      class: 'btn danger', onclick: () => {
        if (!confirm('Reset ALL progress, levels and statistics?')) return;
        app.engine.progress = initialProgress();
        onReset();
        app.persist();
        app.render();
      },
    }, 'Reset all progress'));

    return h('main', {}, overview, notes, confusion, reset);
  }
  return { view };
}
