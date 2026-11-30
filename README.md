# Perfect Pitch Trainer

Ear-training app to learn absolute ("perfect") pitch, step by step. Android APK + runs locally on Linux.

## Download (Android)
Get the latest `perfect-pitch-*.apk` from [Releases](../../releases), open it on your phone and allow
"install unknown apps" for your browser/file manager when Android asks.

## The course
| Level | What you train |
|---|---|
| 1 First colours | C, E, G → unlock A, D, F, B (your instrument, octave 4) |
| 2 Any instrument | 7 naturals, random instrument |
| 3 Any octave | 7 naturals, octaves 3–5 |
| 4 The black keys | add F♯, B♭, C♯, E♭, G♯ one at a time |
| 5 All twelve, anywhere | 12 notes, random instrument, octaves 3–5 |
| 6 Quick ear | short notes + time limit |
| 7 No anchor | a random melody first to erase any reference, octaves 2–6 |
| 8 Inside a chord | name the lowest of two notes (optional) |

New notes unlock at 80 % over 20 answers; a level is passed at the difficulty's target over 40 answers.

**Difficulty** (Easy / Normal / Hard) changes replays (∞/2/0), note length, time limits and the pass target (85/90/95 %).

Also: 60-question sessions, daily goal and streak, per-note accuracy, "most confused" pairs with one-tap drills,
free Practice mode (any notes / instruments / octaves), Explore with frequencies for every note (A4 = 440 Hz).

## Use on Linux
```sh
npm install
npm run local    # builds and opens http://localhost:4173 — Chromium can "install" it as an app
```

## Build the APK
Needs JDK 21 and the Android SDK (`~/Android/Sdk`, or set `ANDROID_HOME`).
```sh
npm run apk      # -> apk/perfect-pitch-<version>.apk
```
The signing key is created on first build in `~/Android/keystores/` (outside the repo).
**Back it up** — Android only accepts updates signed with the same key.

## Develop
```sh
npm run dev      # dev server
npm test         # unit tests (notes, engine, storage)
./scripts/fetch-samples.sh     # re-download instrument samples
./scripts/android-assets.sh    # regenerate Android icons/splash from public/icon*.svg
```
Sounds: FluidR3 GM soundfont (MIT) via gleitz/midi-js-soundfonts.
