#!/usr/bin/env bash
# Une video (Remotion) + audio (mezclar.py) y deja el MP4 final de entrega.
# Lección V2: el AAC sube ~2.7 dB el pico real. Por eso: prelimitado a 192 kHz,
# loudnorm en dos pasadas (lineal) a -14.5 LUFS / -4 dBTP, y AAC twoloop 256k → ~-14.7 LUFS, ≤ -1 dBTP.
# Lección V2: Remotion entrega yuvj420p (rango completo) → se convierte a rango TV bt709.
# Uso: masterizar.sh <video.mp4> <audio.wav> <salida.mp4>
set -euo pipefail
V="$1"; A="$2"; OUT="$3"; T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
ffmpeg -v error -y -i "$A" -af "volume=-3dB,alimiter=limit=0.6:attack=2:release=80:level=false,aresample=192000,alimiter=limit=0.6:attack=1:release=50:level=false,aresample=48000" "$T/pre.wav"
J=$(ffmpeg -i "$T/pre.wav" -af loudnorm=I=-14.5:TP=-4:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
M=$(echo "$J" | python3 -c "import json,sys;d=json.load(sys.stdin);print(':'.join(f'{k}={d[v]}' for k,v in [('measured_I','input_i'),('measured_TP','input_tp'),('measured_LRA','input_lra'),('measured_thresh','input_thresh'),('offset','target_offset')]))")
ffmpeg -v error -y -i "$T/pre.wav" -af "loudnorm=I=-14.5:TP=-4:LRA=11:$M:linear=true,aresample=48000" "$T/a.wav"
ffmpeg -v error -y -i "$V" -i "$T/a.wav" -map 0:v -map 1:a \
  -vf "scale=in_range=full:out_range=tv,format=yuv420p" -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:v libx264 -profile:v high -level 4.2 -preset slow -crf 16 -r 30 \
  -c:a aac -aac_coder twoloop -b:a 256k -movflags +faststart -shortest "$OUT"
echo "listo: $OUT"
