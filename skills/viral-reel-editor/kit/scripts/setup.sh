#!/usr/bin/env bash
# Prepara la skill viral-reel-editor en una sesión nueva (sin credenciales, sin pagos).
# 1) fuentes libres del motor existente  2) Remotion fijado por versión  3) revisa ffmpeg y numpy.
set -euo pipefail
KIT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$KIT/../../.." && pwd)"
export CONTENT_HQ_CACHE="${CONTENT_HQ_CACHE:-$HOME/.cache/content-hq}"
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null || { echo "Falta ffmpeg/ffprobe"; exit 1; }
command -v node >/dev/null || { echo "Falta Node.js (18 o más)"; exit 1; }
python3 -c "import numpy, PIL" 2>/dev/null || pip install -q -r "$REPO/requirements.txt" || pip install -q numpy Pillow
bash "$REPO/engine/reels/motor/setup.sh" >/dev/null 2>&1 || echo "Aviso: setup del motor incompleto (p. ej. logo sin red); reviso las fuentes una por una."
for f in baloo-2-latin-800-normal.woff poppins-latin-600-normal.woff poppins-latin-700-normal.woff poppins-latin-800-normal.woff pacifico-latin-400-normal.woff NotoColorEmoji.ttf; do
  [ -f "$CONTENT_HQ_CACHE/fonts/$f" ] || { echo "Falta la fuente $f en $CONTENT_HQ_CACHE/fonts"; exit 1; }
done
(cd "$KIT/remotion" && npm ci --no-audit --no-fund --loglevel=error)
echo "viral-reel-editor listo: Remotion $(cd "$KIT/remotion" && node -p "require('remotion/package.json').version"), $(ffmpeg -version | head -1 | cut -d' ' -f1-3)"
