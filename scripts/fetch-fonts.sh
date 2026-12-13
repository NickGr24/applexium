#!/usr/bin/env bash
# Downloads the site's two families from Fontshare into public/fonts/ under
# stable, readable names, then subsets them (scripts/subset-fonts.sh).
#
#   Boska   200 italic   — display only: giant product names, large numerals
#   Switzer 400, 500     — everything else (body, titles, UI)
#
# Fontshare's API names an italic by adding 1 to the weight (201 = 200
# italic). Its CSS lists the faces in the order requested, so the Nth woff2
# URL belongs to the Nth name below. Run from the repo root.
set -euo pipefail

NAMES=(Boska-ExtraLightItalic Switzer-Regular Switzer-Medium)
API="https://api.fontshare.com/v2/css?f[]=boska@201&f[]=switzer@400,500&display=swap"

mkdir -p public/fonts
css=$(curl -s -A "Mozilla/5.0" --max-time 20 "$API")
# Protocol-relative URLs (//cdn.fontshare.com/...): normalise to https.
urls=()
while IFS= read -r url; do urls+=("$url"); done < <(echo "$css" | grep -oE "(https:)?//[^')]+\.woff2")

# The API has been seen to append a face nobody asked for (Switzer 600) after
# the requested ones; only the first ${#NAMES[@]} are taken.
if [ "${#urls[@]}" -lt "${#NAMES[@]}" ]; then
  echo "fetch-fonts: expected ${#NAMES[@]} woff2 URLs from Fontshare, got ${#urls[@]}" >&2
  exit 1
fi

for i in "${!NAMES[@]}"; do
  url="${urls[$i]}"
  case "$url" in //*) url="https:$url" ;; esac
  curl -s -A "Mozilla/5.0" --max-time 30 "$url" -o "public/fonts/${NAMES[$i]}.woff2"
done

"$(dirname "$0")/subset-fonts.sh"
ls -la public/fonts
