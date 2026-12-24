#!/usr/bin/env bash
# Derive deployment assets from Felipe's approved transparent logo. ImageMagick 7.
set -euo pipefail
cd "$(dirname "$0")/.."
b=assets/brand
i=assets/images
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
source="$b/official-source.png"
# Fixed crop bounds reference the original 1404 x 1120 image; retain its artwork.
magick "$source" -crop 690x635+365+212 +repage -strip PNG32:"$b/logo-stacked.png"
magick "$source" -crop 480x480+468+215 +repage -strip PNG32:"$t/symbol.png"
magick "$source" -crop 690x110+366+734 +repage -strip PNG32:"$b/wordmark-light.png"
magick "$b/wordmark-light.png" -channel RGB -evaluate set 100% +channel -strip PNG32:"$b/wordmark-dark.png"
# Horizontal lockups retain the original symbol and letterforms. Light tile
# around the symbol protects the charcoal silhouette on dark backgrounds.
for mode in light dark; do
  magick "$t/symbol.png" -resize 150x150 "$t/small.png"
  magick -size 180x180 xc:'#FAF7F2' "$t/small.png" -gravity center -composite "$t/tile.png"
  magick "$b/wordmark-$mode.png" -resize 548x84 "$t/word-$mode.png"
  magick -size 760x180 xc:none "$t/tile.png" -gravity west -geometry +0+0 -composite "$t/word-$mode.png" -gravity east -geometry +10+0 -composite -strip PNG32:"$b/logo-$mode.png"
done
# Safe centered foreground for Android adaptive launcher, with a smaller
# mark to accommodate masked shapes; app icon itself may be larger.
magick "$t/symbol.png" -resize 560x560 -gravity center -background none -extent 1024x1024 -strip PNG32:"$i/minhaobra-adaptive.png"
magick "$i/minhaobra-adaptive.png" -channel RGB -evaluate set 0 +channel -strip PNG32:"$i/minhaobra-monochrome.png"
magick "$t/symbol.png" -resize 790x790 -gravity center -background '#FAF7F2' -alpha remove -alpha off -extent 1024x1024 -strip PNG24:"$i/minhaobra-icon.png"
magick "$i/minhaobra-icon.png" -resize 64x64 -strip PNG24:"$i/minhaobra-favicon.png"
magick "$t/symbol.png" -resize 450x450 -gravity center -background none -extent 512x512 -strip PNG32:"$i/minhaobra-mark.png"
# Brand sheet showing the actual approved art and current palette.
font=${MINHAOBRA_SHEET_FONT:-/usr/share/fonts/truetype/artifacts/manrope/Manrope_700Bold.ttf}
regular=${MINHAOBRA_SHEET_REGULAR:-/usr/share/fonts/truetype/artifacts/manrope/Manrope_400Regular.ttf}
magick "$b/logo-stacked.png" -resize 470x434 "$t/stack.png"
magick "$b/logo-dark.png" -resize 640x "$t/horizontal.png"
magick -size 1600x1000 xc:'#FAF7F2' -font "$font" -fill '#272522' -pointsize 58 -annotate +64+92 'MinhaObra' \
  -font "$regular" -pointsize 27 -fill '#625A51' -annotate +66+138 'Identidade oficial  •  Seu trabalho, suas contas.' \
  -fill white -stroke '#E5DED4' -strokewidth 2 -draw 'roundrectangle 64,190 782,650 26,26' \
  -fill '#272522' -stroke none -draw 'roundrectangle 814,190 1536,650 26,26' \
  "$t/stack.png" -gravity northwest -geometry +188+202 -composite "$t/horizontal.png" -geometry +853+330 -composite \
  -font "$font" -pointsize 28 -fill '#272522' -annotate +66+700 'Paleta de cores' \
  -fill '#272522' -draw 'roundrectangle 66,743 338,850 16,16' \
  -fill '#F49A25' -draw 'roundrectangle 363,743 635,850 16,16' \
  -fill '#A54C00' -draw 'roundrectangle 660,743 932,850 16,16' \
  -fill '#FFF0DC' -draw 'roundrectangle 957,743 1229,850 16,16' \
  -fill '#FAF7F2' -stroke '#E5DED4' -strokewidth 2 -draw 'roundrectangle 1254,743 1526,850 16,16' \
  -stroke none -fill '#272522' -pointsize 24 -annotate +66+887 'Grafite' -annotate +363+887 'Laranja' -annotate +660+887 'Ação' -annotate +957+887 'Suave' -annotate +1254+887 'Fundo' \
  -font "$regular" -fill '#625A51' -pointsize 22 -annotate +66+921 '#272522' -annotate +363+921 '#F49A25' -annotate +660+921 '#A54C00' -annotate +957+921 '#FFF0DC' -annotate +1254+921 '#FAF7F2' \
  -strip PNG24:"$b/brand-sheet.png"
