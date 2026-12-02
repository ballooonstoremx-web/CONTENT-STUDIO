#!/usr/bin/env bash
# Prepara las herramientas del motor de Reels en una sesión nueva (idempotente, ~30 s).
# No usa ni guarda credenciales. Deja todo en ~/.cache/content-hq:
#   fonts/  Baloo 2, Poppins y Pacifico (npm @fontsource, licencia OFL) + Noto Color Emoji
#   brand/logo.png  logotipo oficial desde el CDN público de la tienda
set -euo pipefail
CACHE="${CONTENT_HQ_CACHE:-$HOME/.cache/content-hq}"
mkdir -p "$CACHE/fonts" "$CACHE/brand" "$CACHE/npm"

need() { command -v "$1" >/dev/null 2>&1 || { echo "Falta $1"; exit 1; }; }
need ffmpeg; need ffprobe; need python3; need npm
python3 -c "import numpy, PIL" 2>/dev/null || pip install --quiet numpy pillow

if [ ! -f "$CACHE/fonts/poppins-latin-700-normal.woff" ]; then
  (cd "$CACHE/npm" && [ -f package.json ] || npm init -y >/dev/null)
  (cd "$CACHE/npm" && npm i --silent @fontsource/baloo-2@5.2.6 @fontsource/poppins@5.2.6 @fontsource/pacifico@5.2.5 >/dev/null)
  cp "$CACHE"/npm/node_modules/@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff "$CACHE/fonts/"
  for w in 500 600 700 800; do cp "$CACHE/npm/node_modules/@fontsource/poppins/files/poppins-latin-$w-normal.woff" "$CACHE/fonts/"; done
  cp "$CACHE/npm/node_modules/@fontsource/pacifico/files/pacifico-latin-400-normal.woff" "$CACHE/fonts/"
fi

if [ ! -f "$CACHE/fonts/NotoColorEmoji.ttf" ]; then
  EMOJI=$(fc-list 2>/dev/null | grep -m1 -o '^[^:]*NotoColorEmoji.ttf' || true)
  if [ -n "$EMOJI" ]; then cp "$EMOJI" "$CACHE/fonts/"; else echo "Aviso: sin fuente de emoji; los textos con emoji se verán sin ícono."; fi
fi

if [ ! -s "$CACHE/brand/logo.png" ]; then
  curl -sfL -m 60 -o "$CACHE/brand/logo.png" \
    "https://cdn.shopify.com/s/files/1/0703/3136/7481/files/Logo_de_globos_con_estrella_holografica.png"
fi

echo "FONTS=$CACHE/fonts"
echo "LOGO=$CACHE/brand/logo.png"
echo "listo"
