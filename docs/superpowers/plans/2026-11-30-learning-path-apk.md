# Learning Path + APK Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans.

**Goal:** 8-level course with difficulty, practice, stats; Android APK; Pages retired.
**Spec:** docs/superpowers/specs/2026-11-30-learning-path-apk-design.md

## Review Focus
- Timer must be cleared when the user answers, leaves the tab, or the app backgrounds.
- Level selection must never point past the highest reached level after load of corrupt storage.
- Level-up resets windows; quiz must not continue drawing locked notes of the old level.
- APK must play audio from bundled files with no network.
- Rapid replays / chord / distractor sequences must not stack with a new question.

### Task 1: notes.ts — 12 pitch classes, Pitch {pc, octave}, midi/frequency/sampleName/displayName (tests: A4=440, C♯4≈277.18, sampleName C♯4→'Db4', solfège 'Si♭').
### Task 2: levels.ts + engine.ts — LEVELS, DIFFICULTY, makeQuestion, Engine.answer with unlock/level-up/confusion/streak (tests per spec tables).
### Task 3: storage.ts — sanitising load/save for settings + progress.
### Task 4: audio.ts — playPitch with duration, playQuestion (distractor, chord), cancel token.
### Task 5: UI — Learn, Practice, Explore, Progress, Settings; Playwright smoke run.
### Task 6: Capacitor Android + scripts/build-apk.sh (release build, zipalign, apksigner with keystore outside repo); GitHub Release with APK.
### Task 7: After user confirms APK works: disable Pages, remove deploy workflow (replace with CI test workflow).
