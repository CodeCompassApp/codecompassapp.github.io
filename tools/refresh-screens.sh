#!/bin/zsh
# Rebuilds the website's app images (assets/real/) from the app's UI snapshot renders.
#   tools/refresh-screens.sh [path to the app repository] [git ref, default origin/main]
# The renders are the app's own SwiftUI views from its snapshot tests (AppTests/Snapshots, made-up Acme/Globex
# data). Each window = the real sidebar + one screen, under a macOS title bar, with rounded corners.
# Needs ImageMagick (magick) and cwebp.
set -euo pipefail
APP=${1:-$HOME/projects/PR}
REF=${2:-origin/main}
SITE=$(cd "$(dirname "$0")/.." && pwd)
OUT="$SITE/assets/real"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

git -C "$APP" fetch -q origin 2>/dev/null || true
snap() { git -C "$APP" show "${REF}:AppTests/Snapshots/${1}-dark.png" > "$TMP/$1.png"; }

# window NAME SCREEN HEIGHT [SIDEBAR]
window() {
  local name=$1 screen=$2 H=$3 side=${4:-sidebar-sections}
  snap "$screen"; snap "$side"
  local SW=$(magick identify -format %w "$TMP/$screen.png")
  magick "$TMP/$screen.png" -gravity north -background "#0B0B0C" -extent ${SW}x$H "$TMP/m.png"
  magick "$TMP/$side.png" -gravity north -background "#17171A" -extent 600x$H "$TMP/s.png"
  magick "$TMP/s.png" "$TMP/m.png" +append "$TMP/body.png"
  local W=$(magick identify -format %w "$TMP/body.png")
  magick -size ${W}x76 xc:"#17171A" -fill "#FF5F57" -draw "circle 40,38 52,38" -fill "#FEBC2E" -draw "circle 80,38 92,38" \
    -fill "#28C840" -draw "circle 120,38 132,38" -fill "#2a2a2e" -draw "line 0,75 $W,75" "$TMP/bar.png"
  magick "$TMP/bar.png" "$TMP/body.png" -append "$TMP/w.png"
  local WH=$(magick identify -format %h "$TMP/w.png")
  magick "$TMP/w.png" \( -size ${W}x${WH} xc:none -fill white -draw "roundrectangle 0,0 $((W-1)),$((WH-1)) 28,28" \) \
    -compose DstIn -composite "$TMP/final.png"
  cwebp -quiet -q 88 -resize 2048 0 "$TMP/final.png" -o "$OUT/$name.webp"
  echo "  $name.webp  ($screen)"
}

echo "Windows from $REF:"
window chat        thread-conversation    1520
window thread      thread-with-panel      1520
window home        home-new-thread        1440
window work        work-describe-written  1520
window automations automations-screen     1280
window pr          pr-page-review         2000
window board       reviews-board          1280
window mine        list-mine-comments     1280
window list        list-to-review         1280
window queue       review-board           1520
window road        mine-board             1640

# Rows of the To review list for the hero's 3D fan: the title and status part of each row. The list is grouped
# (Up next · Review posted …), so the rows' tops are measured on the render (2x pixels), not computed: re-measure
# them when the list's layout changes (header rows sit between groups).
ROWS=(347 470 651)
snap list-to-review
for i in 1 2 3; do
  y=${ROWS[$i]}
  magick "$TMP/list-to-review.png" -crop 1180x122+100+$y +repage "$TMP/row.png"
  cwebp -quiet -q 92 "$TMP/row.png" -o "$OUT/row$i.webp"
done
echo "  row1-3.webp (list-to-review)"
snap road-to-merge
cwebp -quiet -q 88 "$TMP/road-to-merge.png" -o "$OUT/merge.webp"
echo "  merge.webp  (road-to-merge)"
