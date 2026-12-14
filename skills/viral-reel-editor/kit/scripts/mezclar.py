"""Música y efectos sincronizados a la rejilla de beats, con el motor de audio existente.

Uso: python3 mezclar.py <plan_audio.json> <salida.wav>

Usa engine/reels/motor/audio.py sin modificarlo (música 100 % sintetizada: uso comercial sin licencias).
Plan:
{"bpm": 128, "beats": 40,
 "estilo": "navidad" | "pop" | "suave" | "pista",
 "pista": "ruta.wav",            (solo estilo "pista": música con licencia comercial CONFIRMADA por la dueña)
 "energia": 1.0, "intro_suave": false,
 "cinta":    [[3.5, 4]],         (frenado tipo cinta / rewind, en beats)
 "silencios":[[25.35, 26]],      (corte de música antes del impacto: el «drop»)
 "sfx": [{"tipo": "pop", "beat": 6, "seg": 0.02, "gain": 0.5, "pan": 0.15}, ...]}
Tipos de sfx: pop, whoosh, whoosh_rev, riser, sparkle, sparkle_rev, impact, foil, kick, clap.
`dur` opcional para whoosh/whoosh_rev/riser/foil. El tiempo es beat (cuantizado a cuadro) + seg.
"""
import json
import pathlib
import subprocess
import sys

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[4] / "engine/reels/motor"))
import audio as A  # noqa: E402  motor existente, sin cambios

SR = A.SR


def impacto(g=1.0):
    m = int(1.3 * SR); t = np.arange(m) / SR
    boom = np.sin(2 * np.pi * np.cumsum(38 + 70 * np.exp(-t / 0.12)) / SR) * np.exp(-t / 0.5) * 0.9
    q = int(0.22 * SR)
    boom[:q] += A.lowpass(A.rng.standard_normal(q), 900) * np.exp(-np.arange(q) / SR / 0.05) * 1.5
    k = A.kick(); boom[:len(k)] += k * 0.8
    return boom * g


def sfx(tipo: str, dur=None):
    if tipo == "pop": return A.pop()
    if tipo == "whoosh": return A.whoosh(dur or 0.42)
    if tipo == "whoosh_rev": return A.whoosh(dur or 0.5)[::-1]
    if tipo == "riser":
        w = A.whoosh(dur or 0.95)[::-1]; return w * np.linspace(0.2, 1, len(w))
    if tipo == "sparkle": return A.sparkle()
    if tipo == "sparkle_rev": return A.sparkle()[::-1]
    if tipo == "impact": return impacto()
    if tipo == "foil": return A.foil(dur or 0.5)
    if tipo == "kick": return A.kick()
    if tipo == "clap": return A.clap()
    raise SystemExit(f"sfx desconocido: {tipo}")


# Arreglos alternativos con los mismos instrumentos del motor (sin cascabeles navideños).
POP = dict(acordes=[(60, 64, 67), (55, 59, 62), (57, 60, 64), (53, 57, 60)], raices=[36, 43, 45, 41],
           mel=[[72, None, 74, 76, None, 79, 76, None, 74, 72, None, 74, 76, None, None, None],
                [76, None, 79, 81, None, 79, 76, None, 74, None, 72, 74, 72, None, None, None]])


def arreglo(total, bpm, energia=1.0, suave=False):
    beat = 60.0 / bpm; buf = np.zeros((int(total * SR) + SR, 2))
    K, C = A.kick(), A.clap()
    for b in range(int(np.ceil(total / beat))):
        t = b * beat; bar, pos = divmod(b, 4); ci = bar % 4
        if not suave or pos == 0:
            A.place(buf, K, t, (0.5 if suave else 0.9) * energia)
        if pos in (1, 3) and not suave:
            A.place(buf, C, t, energia, pan=0.1)
        A.place(buf, A.bass(POP["raices"][ci], beat * 0.48), t, 0.8 if suave else 1.0)
        for m in POP["acordes"][ci]:
            A.place(buf, A.pluck(m + 12, 0.35), t + beat / 2, 0.45, pan=-0.3)
        if pos == 0:
            A.place(buf, A.pad(POP["acordes"][ci], beat * 4), t, 1.2 if suave else 1.0)
        if not suave:  # hi-hat de ruido en corcheas
            for s in range(2):
                n = int(0.03 * SR); h = A.highpass_fast(A.rng.standard_normal(n), 2) * np.exp(-np.arange(n) / SR / 0.008) * 0.05
                A.place(buf, h, t + s * beat / 2, energia * (1 if s else 0.6), pan=0.3)
    e = beat / 2
    for k in range(int(np.ceil(total / e))):
        m = POP["mel"][(k // 16) % 2][k % 16]
        if m is not None:
            A.place(buf, A.glock(m), k * e, 0.8 if suave else 1.0, pan=-0.15)
    return buf[: int(total * SR)]


def pista(ruta, total):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", ruta, "-t", str(total), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"],
                         check=True, capture_output=True).stdout
    x = np.frombuffer(raw, dtype="<f4").reshape(-1, 2).astype(float)
    out = np.zeros((int(total * SR), 2)); out[: len(x)] = x[: len(out)]
    return out


def main(ruta_plan: str, salida: str) -> None:
    p = json.load(open(ruta_plan))
    bpm = p["bpm"]; b = 60 / bpm; T = p["beats"] * b
    Fb = lambda k: round(k * b * 30) / 30  # beat → segundo exacto de cuadro
    estilo = p.get("estilo", "navidad")
    if estilo == "navidad":
        music = A.build_music(T, bpm, energy=p.get("energia", 1.0), sparse_intro=p.get("intro_suave", False))
    elif estilo in ("pop", "suave"):
        music = arreglo(T, bpm, p.get("energia", 1.0), suave=estilo == "suave")
    elif estilo == "pista":
        music = pista(p["pista"], T)
    else:
        raise SystemExit(f"estilo desconocido: {estilo}")
    n = len(music)
    for b0, b1 in p.get("cinta", []):  # frenado de cinta
        a0, a1 = int(Fb(b0) * SR), int(Fb(b1) * SR); L = a1 - a0
        idx = (a0 + np.cumsum(np.linspace(1, 0.1, L))).astype(int)
        music[a0:a1] = music[np.clip(idx, 0, n - 1)] * np.linspace(1, 0.3, L)[:, None]
    for b0, b1 in p.get("silencios", []):  # drop
        d0, d1 = int(Fb(b0) * SR), int(Fb(b1) * SR); r = int(0.03 * SR)
        music[d0:d1] = 0; music[d0 - r:d0] *= np.linspace(1, 0, r)[:, None]
    fx = np.zeros((n, 2))
    for s in p.get("sfx", []):
        A.place(fx, sfx(s["tipo"], s.get("dur")), Fb(s["beat"]) + s.get("seg", 0), s.get("gain", 0.7), s.get("pan", 0.0))
    out = A.master(music * p.get("musica", 0.8) + fx * p.get("efectos", 0.95))
    A.write_wav(salida, out)
    print(f"audio {estilo}: {len(out) / SR:.3f} s, {len(p.get('sfx', []))} efectos → {salida}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
