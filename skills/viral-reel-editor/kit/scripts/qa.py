"""Control de calidad del MP4 final (paso de entrega). Sale con código 1 si algo no cumple.

Uso: python3 qa.py final.mp4 [--min 17 --max 20] [--loop] [--hoja hoja.jpg] [--reporte qa.json]

Revisa: 1080×1920, 30 fps, H.264 High, yuv420p rango TV, AAC 48 kHz, duración, que se decodifique
completo, sonoridad entre -16 y -13 LUFS y pico real ≤ -1 dBTP. Con --loop compara el primer y el
último cuadro (diferencia media ≤ 6 %). La hoja de cuadros (4 por segundo) es para revisarla A OJO:
textos cortados, encuadres vacíos, manos en la revelación, globos deformados.
"""
import argparse
import json
import math
import re
import subprocess
import sys

FUENTE = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def run(*a):
    return subprocess.run(a, capture_output=True, text=True)


def cuadro(ruta, sel):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", ruta, "-vf", f"select={sel},scale=64:114,format=gray", "-frames:v", "1",
                        "-f", "rawvideo", "-"], capture_output=True, check=True)
    return r.stdout


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("mp4"); ap.add_argument("--min", type=float, default=0); ap.add_argument("--max", type=float, default=90)
    ap.add_argument("--loop", action="store_true"); ap.add_argument("--hoja"); ap.add_argument("--reporte")
    a = ap.parse_args()
    j = json.loads(run("ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", "-count_frames", a.mp4).stdout)
    v = next(s for s in j["streams"] if s["codec_type"] == "video")
    au = next((s for s in j["streams"] if s["codec_type"] == "audio"), {})
    dur = float(j["format"]["duration"])
    loud = run("ffmpeg", "-nostats", "-i", a.mp4, "-af", "ebur128=peak=true", "-f", "null", "-").stderr
    resumen = loud[loud.rfind("Summary"):]
    I = float(re.search(r"I:\s+(-?[0-9.]+) LUFS", resumen).group(1))
    TP = float(re.search(r"Peak:\s+(-?[0-9.]+|-inf) dBFS", resumen).group(1))
    dec = run("ffmpeg", "-v", "error", "-i", a.mp4, "-f", "null", "-")
    ch = {
        "resolucion_1080x1920": (v["width"], v["height"]) == (1080, 1920),
        "fps_30": v["r_frame_rate"] == "30/1",
        "h264_high": v["codec_name"] == "h264" and v.get("profile") == "High",
        "yuv420p_rango_tv": v["pix_fmt"] == "yuv420p" and v.get("color_range") == "tv",
        "audio_aac_48k": au.get("codec_name") == "aac" and au.get("sample_rate") == "48000",
        "duracion": a.min <= dur <= a.max,
        "decodifica_completo": dec.returncode == 0 and not dec.stderr.strip(),
        "sonoridad_-16_a_-13_LUFS": -16 <= I <= -13,
        "pico_real_<=_-1dBTP": TP <= -1.0,
    }
    rep = {"archivo": a.mp4, "duracion_s": round(dur, 3), "cuadros": int(v.get("nb_read_frames", 0)), "LUFS": I, "dBTP": TP}
    if a.loop:
        n = int(v.get("nb_read_frames", 0))
        x, y = cuadro(a.mp4, "eq(n\\,0)"), cuadro(a.mp4, f"eq(n\\,{n - 1})")
        d = sum(abs(p - q) for p, q in zip(x, y)) / len(x) / 255
        rep["loop_diferencia"] = round(d, 4)
        ch["loop_primer_y_ultimo_cuadro"] = d <= 0.06
    if a.hoja:
        txt = r"%{pts\:flt}"
        run("ffmpeg", "-v", "error", "-y", "-i", a.mp4, "-vf",
            f"fps=4,scale=135:240,drawtext=fontfile={FUENTE}:text='{txt}':x=2:y=226:fontsize=11:fontcolor=yellow:box=1:boxcolor=black,tile=15x{max(1, math.ceil(dur * 4 / 15))}",
            "-frames:v", "1", a.hoja)
        rep["hoja"] = a.hoja
    rep["checks"] = ch; rep["ok"] = all(ch.values())
    if a.reporte:
        json.dump(rep, open(a.reporte, "w"), ensure_ascii=False, indent=1)
    for k, ok in ch.items():
        print(("OK   " if ok else "FALLA"), k)
    print(json.dumps({k: rep[k] for k in rep if k not in ("checks",)}, ensure_ascii=False))
    sys.exit(0 if rep["ok"] else 1)


if __name__ == "__main__":
    main()
