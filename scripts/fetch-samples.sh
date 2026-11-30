#!/usr/bin/env bash
# Downloads octave-4 natural-note samples from the FluidR3_GM soundfont
# (MIT licensed, rendered by gleitz/midi-js-soundfonts) into public/samples.
set -euo pipefail
cd "$(dirname "$0")/.."
BASE="https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM"
declare -A SRC=( [piano]=acoustic_grand_piano [guitar]=acoustic_guitar_nylon [violin]=violin [flute]=flute )
for inst in "${!SRC[@]}"; do
  mkdir -p "public/samples/$inst"
  for n in C D E F G A B; do
    out="public/samples/$inst/${n}4.mp3"
    [ -s "$out" ] || curl -fsSL "$BASE/${SRC[$inst]}-mp3/${n}4.mp3" -o "$out"
  done
done
echo "samples ready"
