# Perfect Pitch Trainer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Installable offline PWA to train recognition of the 7 natural notes in octave 4.
**Architecture:** Pure logic modules (notes, quiz, storage) unit-tested with Vitest; audio module wraps Web Audio (samples + sine); ui.ts renders Explore/Quiz/Settings with plain DOM.
**Tech Stack:** Vite, TypeScript, vite-plugin-pwa, Vitest, GitHub Pages via Actions.
**Spec:** docs/superpowers/specs/2026-11-30-perfect-pitch-trainer-design.md

## Global Constraints
- A4 = 440 Hz, 12-TET: f = 440 * 2^((midi-69)/12); display 2 decimals.
- Notes: C4 D4 E4 F4 G4 A4 B4 only. Solfège: Do Ré Mi Fa Sol La Si.
- Unlock: start [C,E,G]; order then A, D, F, B; unlock when last 20 answers on current set ≥ 80% correct.
- Vite `base: '/perfect-pitch-trainer/'`.

## Review Focus
- Audio must start only after a user gesture (Android autoplay) — resume AudioContext on tap.
- Corrupt/old localStorage JSON must fall back to defaults, not crash.
- Rapid taps: previous note must stop/fade, no stacking clipping.
- Quiz must not pick the same note twice in a row (when set > 1).
- Offline after first load: samples precached by service worker.

### Task 1: Scaffold + notes module
Files: package.json, vite.config.ts, tsconfig.json, index.html, src/notes.ts, tests/notes.test.ts
Produces: `NOTES: NoteName[]`, `frequency(n: NoteName): number`, `displayName(n, naming: 'letter'|'solfege'): string`, `formatHz(f): string`.
Tests: frequency('A')===440, frequency('C')≈261.63, formatHz(261.6256)==='261.63 Hz', displayName('G','solfege')==='Sol'.

### Task 2: Quiz + progress logic
Files: src/quiz.ts, tests/quiz.test.ts
Produces: `class Quiz { activeNotes(): NoteName[]; next(rng?): NoteName; answer(n): {correct:boolean; target:NoteName; unlocked?:NoteName}; state }`.
Tests: starts with C,E,G; never repeats target; unlocks A after 20 answers at ≥80%; no unlock at 15/20; all-notes mode returns 7; stats per note recorded.

### Task 3: Storage
Files: src/storage.ts, tests/storage.test.ts
Produces: `loadSettings()/saveSettings()`, `loadProgress()/saveProgress()`. Test: invalid JSON → defaults.

### Task 4: Audio + samples
Files: scripts/fetch-samples.sh, public/samples/<inst>/<Note>4.mp3, src/audio.ts
Produces: `Player.play(note, instrument, volume)`, instruments piano/guitar/violin/flute/sine. Stop previous voice with 30 ms fade.

### Task 5: UI + PWA + deploy
Files: src/main.ts, src/ui.ts, src/style.css, public/icon.svg, .github/workflows/deploy.yml, README.md
Verify: `npm test`, `npm run build`, manual check in browser; push to GitHub, enable Pages, confirm live URL.
