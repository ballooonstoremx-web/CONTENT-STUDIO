#!/usr/bin/env bash
# Autoprueba de punta a punta con material SINTÉTICO (sin fotos ni clips reales):
# analizar → cortar → mezclar → render (Demo) → masterizar → qa. Falla si algo no cumple.
set -euo pipefail
KIT="$(cd "$(dirname "$0")/.." && pwd)"; S="$KIT/scripts"
W="${1:-$(mktemp -d)}"; mkdir -p "$W/fuentes" "$W/public"
ffmpeg -v error -y -f lavfi -i testsrc2=s=1920x1080:r=30:d=6 -f lavfi -i sine=f=440:d=6 -c:v libx264 -c:a aac -shortest "$W/fuentes/A0.mp4"
# como un iPhone: video horizontal con rotación en metadatos (debe salir vertical sin deformar)
ffmpeg -v error -y -display_rotation 90 -i "$W/fuentes/A0.mp4" -c copy "$W/fuentes/A.mov"
ffmpeg -v error -y -f lavfi -i "mandelbrot=s=1080x1920:r=30" -t 6 -c:v libx264 "$W/fuentes/B.mp4"
ffmpeg -v error -y -f lavfi -i "gradients=s=1080x1920:n=3:seed=4" -frames:v 1 "$W/public/foto.jpg"
python3 "$S/analizar.py" --clips "$W/fuentes/A.mov" "$W/fuentes/B.mp4" --refs "$W/fuentes/B.mp4" --salida "$W/analisis" >/dev/null
cat > "$W/cortes.json" <<J
{"bpm": 120, "origen": "$W/fuentes", "fuentes": {"A": "A.mov", "B": "B.mp4"},
 "clips": [{"id": "d0", "fuente": "A", "t": 0.5, "velocidad": 1, "beats": 4}, {"id": "d1", "fuente": "B", "t": 1, "velocidad": 2, "beats": 4}]}
J
python3 "$S/cortar.py" "$W/cortes.json" "$W/public/clips"
cat > "$W/audio.json" <<J
{"bpm": 120, "beats": 12, "estilo": "pop", "silencios": [[7.6, 8]],
 "sfx": [{"tipo": "pop", "beat": 0}, {"tipo": "whoosh", "beat": 4, "seg": -0.2}, {"tipo": "impact", "beat": 8}, {"tipo": "sparkle", "beat": 8}]}
J
python3 "$S/mezclar.py" "$W/audio.json" "$W/audio.wav"
python3 "$S/marca_props.py" balloon-store "$W/props.json"
bash "$S/render.sh" Demo "$W/video.mp4" "$W/public" "$W/props.json"
bash "$S/masterizar.sh" "$W/video.mp4" "$W/audio.wav" "$W/final.mp4"
python3 "$S/qa.py" "$W/final.mp4" --min 5.5 --max 6.5 --hoja "$W/hoja.jpg" --reporte "$W/qa.json"
echo "VERIFICACION_OK $W"
