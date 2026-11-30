# Perfect Pitch Trainer

Installable web app (PWA) to train your ear on the 7 natural notes C D E F G A B (octave 4, A4 = 440 Hz).

**Live:** https://v3rko.github.io/perfect-pitch-trainer/

- **Explore** – tap a note to hear it and see its frequency.
- **Quiz** – identify random notes; start with C, E, G and unlock A, D, F, B at ≥ 80 % over 20 answers (or train on all 7).
- Instruments: piano, guitar, violin, flute (FluidR3 GM soundfont, MIT) or a pure sine tone.
- Note names in letters or Do Ré Mi; works offline once loaded.

## Install
- **Android (Chrome):** open the live URL → ⋮ menu → *Add to Home screen / Install app*.
- **Arch Linux (Chromium/Chrome):** open the URL → install icon in the address bar. Firefox: just bookmark it.

## Develop
```sh
npm install
npm run dev      # http://localhost:5173/perfect-pitch-trainer/
npm test
npm run build
./scripts/fetch-samples.sh   # re-download samples if needed
```
Pushing to `main` deploys to GitHub Pages via Actions.
