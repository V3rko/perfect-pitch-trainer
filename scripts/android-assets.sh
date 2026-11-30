#!/usr/bin/env bash
# Regenerates Android launcher icons and splash screens from public/icon*.svg.
# Needs rsvg-convert and ImageMagick (magick).
set -euo pipefail
cd "$(dirname "$0")/.."
RES=android/app/src/main/res
declare -A LEG=( [mdpi]=48 [hdpi]=72 [xhdpi]=96 [xxhdpi]=144 [xxxhdpi]=192 )
declare -A FG=( [mdpi]=108 [hdpi]=162 [xhdpi]=216 [xxhdpi]=324 [xxxhdpi]=432 )
for d in "${!LEG[@]}"; do
  s=${LEG[$d]}
  rsvg-convert -w "$s" -h "$s" public/icon.svg -o "$RES/mipmap-$d/ic_launcher.png"
  rsvg-convert -w "$s" -h "$s" public/icon.svg | magick - \( -size "${s}x${s}" xc:none -fill white -draw "circle $((s/2)),$((s/2)) $((s/2)),0" \) -compose DstIn -composite "$RES/mipmap-$d/ic_launcher_round.png"
  rsvg-convert -w "${FG[$d]}" -h "${FG[$d]}" public/icon-fg.svg -o "$RES/mipmap-$d/ic_launcher_foreground.png"
done
logo=$(mktemp --suffix=.png)
rsvg-convert -w 512 -h 512 public/icon.svg -o "$logo"
for f in $(find "$RES" -name splash.png); do
  dims=$(magick identify -format '%wx%h' "$f")
  w=${dims%x*}; h=${dims#*x}; m=$(( (w < h ? w : h) * 30 / 100 ))
  magick -size "$dims" xc:'#14161c' \( "$logo" -resize "${m}x${m}" \) -gravity center -composite "$f"
done
rm -f "$logo"
sed -i 's/#[0-9A-Fa-f]\{6\}/#14161C/' "$RES/values/ic_launcher_background.xml"
echo "android assets regenerated"
