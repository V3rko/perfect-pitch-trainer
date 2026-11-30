# Learning path, difficulty, Android APK — Design (approved 2026-11-30)

## Intent
Turn the beginner trainer into a complete perfect-pitch course, ship it as a self-contained Android APK, and retire the GitHub Pages site (repo stays). Laptop use continues locally.

## Approaches
- **Chosen:** Capacitor wraps the existing Vite/TS web app into an APK; all assets bundled; signed with a local keystore (never committed); APK attached to a GitHub Release.
- Rejected: Trusted Web Activity (still needs the website); native Kotlin rewrite (double work, no gain).

## Learning path (pass = last 40 answers ≥ difficulty target, all level notes unlocked)
| # | Notes | Conditions |
|---|---|---|
| 1 | C E G → +A D F B | piano, octave 4 |
| 2 | 7 naturals | random instrument |
| 3 | 7 naturals | octaves 3–5, piano |
| 4 | +F♯ B♭ C♯ E♭ G♯ one at a time | piano, octave 4 |
| 5 | 12 | random instrument, octaves 3–5 |
| 6 | 12 | short notes + time limit, random instrument, octaves 3–5 |
| 7 | 12 | random distractor melody first, octaves 2–6 |
| 8 | lowest note of 2-note chord | optional expert, octaves 3–4 lower note |
Within-level unlock: new note when last 20 answers since previous unlock ≥ 80 %.

## Difficulty (orthogonal to level)
| | Easy | Normal | Hard |
|---|---|---|---|
| Replays | unlimited | 2 | 0 |
| Note length (normal / short levels) | 2.5 s / 0.8 s | 1.5 s / 0.4 s | 1.0 s / 0.3 s |
| Time limit (untimed / timed levels) | none / 6 s | none / 3 s | 5 s / 2 s |
| Wrong answer | correct note replays | – | – |
| Pass target | 85 % | 90 % | 95 % |

## Other features
- Session = 60 questions with end summary; day streak (a day counts with ≥ 20 answers).
- Confusion stats (target → guess), top confused pairs with "Drill" → Practice on those notes.
- Practice mode: free choice of notes / instruments / octaves; counts in stats, not level progress.
- Explore: 12 notes, octave 2–6 selector, frequency display.
- Keyboard: piano layout (accidentals row above naturals), accidentals hidden when the level has none.
- Spelling: C♯ E♭ F♯ G♯ B♭; solfège Do♯ Mi♭ Fa♯ Sol♯ Si♭.

## Non-goals
Interval/chord-quality training, cloud sync, Play Store publishing.

## Builder's calls
Timeout counts as a wrong answer. Distractor = 4 random notes × 0.18 s then 0.8 s gap. Chord upper note 3–12 semitones above. New storage keys (old PWA progress is not migrated: it lives on the site's origin, which is being retired). Laptop: `npm run local` serves the build on localhost (installable as PWA from localhost).
