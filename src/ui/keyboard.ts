import { NATURALS, PCS, isAccidental, type PitchClass } from '../notes';
import { h } from './dom';

export const NOTE_COLORS: Record<PitchClass, string> = {
  C: '#f87171', D: '#fb923c', E: '#facc15', F: '#4ade80', G: '#38bdf8', A: '#a5b4fc', B: '#f0abfc',
  'C#': '#f9a07a', Eb: '#fcb52a', 'F#': '#4fc2c0', 'G#': '#6fa0f6', Bb: '#c9a0f8',
};

export interface KeyOpts {
  label: (pc: PitchClass) => string;
  sub?: (pc: PitchClass) => string | null;
  enabled: (pc: PitchClass) => boolean;
  extra?: (pc: PitchClass) => string;
  showAccidentals: boolean;
  onPress: (pc: PitchClass) => void;
}

/** Piano-style layout: naturals on the bottom row, accidentals above and between them. */
export function keyboard(o: KeyOpts): HTMLElement {
  const keys = PCS.filter((pc) => o.showAccidentals || !isAccidental(pc)).map((pc) => {
    const acc = isAccidental(pc);
    const idx = acc ? NATURALS.indexOf(PCS[PCS.indexOf(pc) - 1]) : NATURALS.indexOf(pc);
    const col = acc ? 2 * idx + 2 : 2 * idx + 1;
    const sub = o.sub?.(pc);
    const enabled = o.enabled(pc);
    return h('button', {
      class: `key ${acc ? 'acc' : 'nat'} ${o.extra?.(pc) ?? ''}`.trim(),
      style: `--note:${NOTE_COLORS[pc]};grid-column:${col} / span 2;grid-row:${acc ? 1 : 2}`,
      disabled: !enabled,
      'aria-label': o.label(pc),
      onclick: () => o.onPress(pc),
    }, o.label(pc), sub ? h('small', {}, sub) : null);
  });
  return h('div', { class: `keys ${o.showAccidentals ? 'with-acc' : ''}` }, ...keys);
}
