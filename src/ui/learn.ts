import { DIFFICULTY, LEVELS, PASS_WINDOW, UNLOCK_THRESHOLD, UNLOCK_WINDOW } from '../levels';
import { PCS } from '../notes';
import type { App } from './app';
import { h, pct } from './dom';
import { QuizSession } from './quiz';

export function createLearn(app: App) {
  const e = app.engine;
  const session = new QuizSession(app, {
    mode: 'learn',
    spec: () => e.levelSpec(app.settings.instrument),
    layoutNotes: () => { const l = e.level; const s = new Set([...l.start, ...l.unlock]); return PCS.filter((p) => s.has(p)); },
    noteLen: () => { const r = DIFFICULTY[app.settings.difficulty]; return e.level.short ? r.shortLen : r.noteLen; },
    timeLimit: () => { const r = DIFFICULTY[app.settings.difficulty]; return e.level.timed ? r.timedLimit : r.timeLimit; },
  });

  function levelStatus(): HTMLElement {
    const lp = e.levelProgress();
    const next = e.nextUnlock();
    const target = DIFFICULTY[app.settings.difficulty].target;
    const win = next ? lp.recentUnlock : lp.recentPass;
    const size = next ? UNLOCK_WINDOW : PASS_WINDOW;
    const need = next ? UNLOCK_THRESHOLD : target;
    const acc = win.length ? win.filter(Boolean).length / win.length : null;
    const label = next ? `Unlock ${app.name(next)}` : (e.progress.completed.includes(e.level.id) ? 'Passed ✓ — keep it sharp' : 'Pass the level');
    return h('div', { class: 'level-status' },
      h('div', { class: 'progress' }, h('div', { style: `width:${(win.length / size) * 100}%` })),
      h('div', { class: 'note-line' },
        `${label}: ${win.length}/${size} answers` + (acc !== null ? ` · ${pct(acc)} (need ${pct(need)})` : ` · need ${pct(need)}`)));
  }

  function levelCard(): HTMLElement {
    const l = e.level;
    return h('div', { class: 'display level-card' },
      h('div', { class: 'eyebrow' }, `Level ${l.id} of ${LEVELS.length}${l.optional ? ' · optional' : ''}`),
      h('div', { class: 'title' }, l.title),
      h('div', { class: 'hint' }, l.goal),
      h('div', { class: 'notes-line' }, e.activeNotes().map(app.name).join(' · ')),
      levelStatus());
  }

  function path(): HTMLElement {
    const p = e.progress;
    return h('section', { class: 'card' },
      h('h2', {}, 'Learning path'),
      h('ol', { class: 'path' }, ...LEVELS.map((l) => {
        const reached = l.id <= p.maxLevel;
        const done = p.completed.includes(l.id);
        const current = l.id === p.level;
        return h('li', { class: `${current ? 'current' : ''} ${reached ? '' : 'locked'}` },
          h('button', {
            disabled: !reached,
            onclick: () => { session.resetSession(); e.setLevel(l.id); app.persist(); app.render(); },
          },
            h('span', { class: 'badge' }, done ? '✓' : reached ? String(l.id) : '🔒'),
            h('span', {}, h('b', {}, l.title), h('small', {}, l.goal))));
      })));
  }

  function guide(): HTMLElement {
    return h('details', { class: 'card guide' },
      h('summary', {}, 'How to train (read me)'),
      h('ul', {},
        h('li', {}, 'Train every day: one 60-question session (~10 min) beats one long session a week.'),
        h('li', {}, 'Don\'t hum or sing a reference note first, and don\'t work out notes by intervals. Try to recognise each note directly, like a colour.'),
        h('li', {}, 'When you get one wrong, tap the right note and your wrong guess to hear the difference.'),
        h('li', {}, `New notes unlock at ${pct(UNLOCK_THRESHOLD)} over ${UNLOCK_WINDOW} answers. Pass a level with your difficulty's target over ${PASS_WINDOW} answers.`),
        h('li', {}, 'Use Practice to drill the pairs you confuse most (see Progress).'),
        h('li', {}, 'Be patient: adults improve a lot with weeks of daily training. Reaching full perfect pitch is possible for some, not guaranteed for all.')));
  }

  function view(): HTMLElement {
    const l = e.level;
    const idle = h('div', { class: 'stack' }, levelCard(), h('p', { class: 'tip' }, `💡 ${l.tip}`));
    const quiz = session.view(idle);
    if (session.active) return h('main', {}, quiz, h('div', { class: 'level-mini' }, `Level ${l.id} · ${l.title}`, levelStatus()));
    return h('main', {}, quiz, path(), guide());
  }

  return { view, session };
}
