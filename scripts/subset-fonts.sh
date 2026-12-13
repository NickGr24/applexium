#!/usr/bin/env bash
# Subsets the self-hosted Boska and Switzer files to what this site can
# render: Basic Latin, Latin-1, Latin Extended-A (ă â î), the comma-below
# forms ș ț Ș Ț (U+0218–021B), general punctuation („ ” — … and friends),
# € ™, arrows and ✓. Layout features are cut to kerning, composition, marks,
# localised forms (Romanian comma-below substitution) and standard ligatures.
# tests/fonts.test.ts enforces a 40 KB budget per file, so an unsubsetted
# re-download cannot ship.
#
# Needs fontTools with WOFF2 support (`pip install fonttools brotli`;
# `pyftsubset` is fontTools' CLI). Run from the repo root, after
# scripts/fetch-fonts.sh — which calls this itself.
set -euo pipefail

UNICODES="U+0020-007E,U+00A0-00FF,U+0100-017F,U+0218-021B,U+2000-206F,U+20AC,U+2122,U+2190-2199,U+2713"
FEATURES="kern,ccmp,locl,mark,mkmk,liga"

for f in public/fonts/Boska-*.woff2 public/fonts/Switzer-*.woff2; do
  tmp="${f%.woff2}.subset.woff2"
  pyftsubset "$f" --output-file="$tmp" --flavor=woff2 --unicodes="$UNICODES" --layout-features="$FEATURES"
  mv "$tmp" "$f"
  printf '%s: %s bytes\n' "$f" "$(wc -c <"$f" | tr -d ' ')"
done
