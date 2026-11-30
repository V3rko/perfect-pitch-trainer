#!/usr/bin/env bash
# Downloads all 12 pitch classes, octaves 2-6, from the FluidR3_GM soundfont
# (MIT licensed, rendered by gleitz/midi-js-soundfonts) into public/samples.
# Files are named with flats (Db, Eb, Gb, Ab, Bb) as in the source.
set -euo pipefail
cd "$(dirname "$0")/.."
BASE="https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM"
declare -A SRC=( [piano]=acoustic_grand_piano [guitar]=acoustic_guitar_nylon [violin]=violin [flute]=flute )
jobs=()
for inst in "${!SRC[@]}"; do
  mkdir -p "public/samples/$inst"
  for o in 2 3 4 5 6; do
    for n in C Db D Eb E F Gb G Ab A Bb B; do
      out="public/samples/$inst/${n}${o}.mp3"
      [ -s "$out" ] || jobs+=("$BASE/${SRC[$inst]}-mp3/${n}${o}.mp3 $out")
    done
  done
done
printf '%s\n' "${jobs[@]}" | xargs -r -P 12 -L 1 sh -c 'curl -fsSL --retry 3 "$0" -o "$1"'
echo "samples ready: $(find public/samples -name '*.mp3' | wc -l) files"
