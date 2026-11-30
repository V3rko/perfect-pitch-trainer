# Perfect Pitch Trainer — Design (approved 2026-11-30)

## Intent
Ear-training app usable on an Arch Linux laptop and an Android phone. Beginner goal: tell apart the 7 natural notes (C D E F G A B) — no sharps, chords, intervals.

## Approach
- **Chosen:** installable PWA (Vite + TypeScript, plain DOM, Web Audio), hosted on GitHub Pages (HTTPS so Android can install it). Works offline via service worker.
- Rejected: native Android + Linux apps (double work); Flutter/Capacitor APK (only needed for store distribution).

## Features
- Instruments: Piano, Acoustic guitar, Violin, Flute (FluidR3 GM samples, bundled for octave 4 only) + Pure tone (sine).
- Octave 4, A4 = 440 Hz; frequency shown for each note (12-TET).
- Explore: 7 buttons, play + show name/frequency.
- Quiz: random note, answer with buttons, feedback + correct note/frequency, replay, score/streak.
- Progressive unlock: start C, E, G; add next note when accuracy ≥ 80% over last 20 answers (min 20). Toggle to use all 7.
- Settings: instrument, naming (ABC / Do Ré Mi), show frequency before/after answer, volume. Persisted in localStorage with per-note stats.
- Mobile-first, dark/light via prefers-color-scheme.

## Non-goals (v1)
Accidentals, other octaves, intervals, chords.

## Builder's calls
Unlock order after C,E,G: A, D, F, B (spreads neighbours apart). Samples fetched once at build-prep time and committed.
