#!/usr/bin/env bash
# Renderiza una composición del kit con Remotion (local, sin servicios de pago).
# Uso: render.sh <Composicion> <salida.mp4> <carpeta_public> [props.json]
#   BORRADOR=1 → mitad de resolución y crf 23, para revisar ritmo rápido.
set -euo pipefail
KIT="$(cd "$(dirname "$0")/.." && pwd)"
COMP="$1"; OUT="$(realpath -m "$2")"; PUB="$(realpath "$3")"; PROPS="${4:-}"
CACHE="${CONTENT_HQ_CACHE:-$HOME/.cache/content-hq}"
[ -d "$KIT/remotion/node_modules" ] || { echo "Ejecuta antes scripts/setup.sh"; exit 1; }
mkdir -p "$PUB/fuentes"
cp -f "$CACHE"/fonts/* "$PUB/fuentes/"
ARGS=(--codec=h264 --concurrency="${CONCURRENCIA:-4}" --public-dir="$PUB")
if [ "${BORRADOR:-0}" = 1 ]; then ARGS+=(--scale=0.5 --crf=23); else ARGS+=(--crf=15); fi
[ -n "$PROPS" ] && ARGS+=(--props="$(realpath "$PROPS")")
CH=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell 2>/dev/null | tail -1 || true)
[ -n "$CH" ] && ARGS+=(--browser-executable="$CH")
cd "$KIT/remotion" && npx remotion render src/index.ts "$COMP" "$OUT" "${ARGS[@]}" 2>&1 | tail -3
