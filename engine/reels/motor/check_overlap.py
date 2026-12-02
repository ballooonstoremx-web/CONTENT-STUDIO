"""Verifica que los textos no tapen los diseños de los globos.

Para cada versión, cada 0.2 s: arma el cuadro SIN textos, detecta los píxeles
de globo (color saturado: rojos, verdes, rosas, pieles; el piso beige y las
cajas cafés quedan fuera) y mide qué porcentaje del área de cada texto cae
encima de un globo. Umbral de aprobación: <= 2 % del área del texto.

Uso: python3 check_overlap.py --frames <cuadros> --fonts <fuentes> --logo logo.png timelines/*.json
"""
import argparse
import json

import numpy as np
from PIL import Image

import render as R


def balloon_mask(rgb):
    a = np.asarray(rgb, dtype=np.float32) / 255
    r, g, bl = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a.max(2), a.min(2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    d = np.maximum(mx - mn, 1e-6)
    hue = np.where(mx == r, ((g - bl) / d) % 6, np.where(mx == g, (bl - r) / d + 2, (r - g) / d + 4)) * 60
    # cardboard / beige floor: orange-brown hue, not very saturated, not very bright
    cardboard = (hue > 12) & (hue < 50) & (sat < 0.68) & (mx < 0.84)
    return (sat > 0.42) & (mx > 0.18) & ~cardboard


def layer_alpha_box(frame_size, limg, spec, st):
    """Renders a single layer on an empty canvas and returns its alpha (0..1)."""
    canvas = Image.new("RGBA", frame_size, (0, 0, 0, 0))
    R.composite(canvas, limg, spec, st)
    return np.asarray(canvas.split()[3], dtype=np.float32) / 255


def check(tl, frames_dir, logo, step=0.2):
    frames = R.Frames(frames_dir)
    layers = [(s, R.build_layer(s, logo)) for s in tl["texts"] if s["type"] in ("card", "pill", "counter", "native") and not s.get("cierre")]
    worst = []
    t = 0.0
    while t < tl["duration"]:
        active = [(s, l, R.layer_state(s, t)) for s, l in layers]
        active = [x for x in active if x[2]]
        if active:
            seg = R.segment_at(tl["segments"], t)
            img, u = R.source_frame(frames, seg, t)
            base = R.zoom_crop(img, seg, u)
            mask = balloon_mask(base)
            for s, l, st in active:
                al = layer_alpha_box(base.size, l, s, (1.0, st[1], st[2])) > 0.5
                area = al.sum()
                if area:
                    ov = (al & mask).sum() / area * 100
                    first = seg is tl["segments"][0]
                    moving = seg.get("reverse") or seg.get("curve", "linear") != "linear" or list(seg["zoom"]) == [1.0, 1.0]
                    kind = "destape" if (moving and not first) else "globo quieto"
                    worst.append((ov, round(t, 2), kind, " / ".join(x["text"] for x in s.get("lines", [])) or s.get("label", "")))
        t += step
    worst.sort(reverse=True)
    return worst


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("timelines", nargs="+")
    ap.add_argument("--frames", required=True)
    ap.add_argument("--fonts", required=True)
    ap.add_argument("--logo", required=True)
    ap.add_argument("--limit", type=float, default=2.0)
    ap.add_argument("--json", default=None)
    a = ap.parse_args()
    R.FONT_DIR = a.fonts
    report = {}
    for p in a.timelines:
        tl = json.load(open(p))
        w = check(tl, a.frames, a.logo)
        still = [x for x in w if x[2] == "globo quieto"]
        mv = [x for x in w if x[2] == "destape"]
        ms = still[0] if still else (0, 0, "-", "-")
        mm = mv[0] if mv else (0, 0, "-", "-")
        fails = [x for x in still if x[0] > a.limit]
        report[tl["name"]] = {"quieto_max_pct": round(ms[0], 2), "quieto_at_s": ms[1], "quieto_text": ms[3],
                              "destape_max_pct": round(mm[0], 2), "destape_at_s": mm[1],
                              "samples": len(w), "quieto_over_limit": len(fails), "ok": not fails}
        print(f"{tl['name']:20s} QUIETO max {ms[0]:5.2f}% @{ms[1]}s [{ms[3][:34]}] >{a.limit}%: {len(fails)}/{len(still)} | DESTAPE max {mm[0]:5.2f}% @{mm[1]}s")
    if a.json:
        json.dump(report, open(a.json, "w"), ensure_ascii=False, indent=1)
