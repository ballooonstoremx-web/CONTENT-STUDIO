"""Música y efectos originales para los Reels de Navidad de Balloon Store.

Todo el audio se sintetiza aquí con numpy (no usa samples ni grabaciones de
terceros), por lo que Balloon Store puede usarlo comercialmente sin licencias.
La melodía es original (no es un villancico existente).

Uso:  python3 audio.py <timeline.json> <salida.wav>
"""
import json
import sys
import wave

import numpy as np

SR = 44100
rng = np.random.default_rng(7)


def env_exp(n, decay):
    t = np.arange(n) / SR
    return np.exp(-t / decay)


def place(buf, sig, t, gain=1.0, pan=0.0):
    i = int(round(t * SR))
    if i >= buf.shape[0]:
        return
    sig = sig[: buf.shape[0] - i]
    l = gain * np.sqrt(0.5 * (1 - pan))
    r = gain * np.sqrt(0.5 * (1 + pan))
    buf[i : i + len(sig), 0] += sig * l
    buf[i : i + len(sig), 1] += sig * r


def lowpass(x, cutoff):
    # simple one-pole low-pass, applied twice
    a = np.exp(-2 * np.pi * cutoff / SR)
    for _ in range(2):
        y = np.empty_like(x)
        acc = 0.0
        for i in range(len(x)):
            acc = (1 - a) * x[i] + a * acc
            y[i] = acc
        x = y
    return x


def highpass_fast(x, k=1):
    # difference filter: cheap high-pass for noise
    y = x.copy()
    for _ in range(k):
        y = np.diff(y, prepend=0.0)
    return y


def note_hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


# ---------- instruments ----------
def kick():
    n = int(0.32 * SR)
    t = np.arange(n) / SR
    f = 45 + 95 * np.exp(-t / 0.045)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env_exp(n, 0.11) * 0.95


def clap():
    n = int(0.22 * SR)
    noise = highpass_fast(rng.standard_normal(n), 1)
    e = env_exp(n, 0.05)
    # three quick bursts like a hand clap
    for d in (0.0, 0.011, 0.022):
        j = int(d * SR)
        e[j : j + 40] += 0.6
    return noise * e * 0.22


def bell_jingle():
    """Sleigh-bell hit: cluster of inharmonic high partials + bright noise."""
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for f in rng.uniform(5200, 9800, 6):
        s += np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28))
    s = s / 6 + 0.5 * highpass_fast(rng.standard_normal(n), 2) / 4
    return s * env_exp(n, 0.028) * 0.16


def glock(midi, dur=0.9):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = note_hz(midi)
    s = (
        np.sin(2 * np.pi * f * t)
        + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / 0.12)
        + 0.15 * np.sin(2 * np.pi * f * 5.40 * t) * np.exp(-t / 0.05)
    )
    att = np.minimum(1, t / 0.002)
    return s * att * env_exp(n, 0.35) * 0.22


def pluck(midi, dur=0.45):
    """Karplus-Strong plucked string for chord stabs."""
    f = note_hz(midi)
    period = int(SR / f)
    n = int(dur * SR)
    buf = rng.uniform(-1, 1, period)
    out = np.empty(n)
    for i in range(n):
        out[i] = buf[i % period]
        buf[i % period] = 0.497 * (buf[i % period] + buf[(i + 1) % period])
    return out * 0.18


def bass(midi, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = note_hz(midi)
    s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)
    att = np.minimum(1, t / 0.005)
    rel = np.clip((dur - t) / 0.04, 0, 1)
    return s * att * rel * env_exp(n, dur * 0.9) * 0.32


def pad(midis, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for m in midis:
        for det in (-0.12, 0.12):
            f = note_hz(m + det)
            s += 2 * ((f * t) % 1.0) - 1  # saw
    s /= 2 * len(midis)
    s = lowpass(s[::4].copy(), 1400 / 4 * 4 / 4)  # filter at reduced rate for speed
    s = np.repeat(s, 4)[:n]
    att = np.minimum(1, t / 0.25)
    rel = np.clip((dur - t) / 0.3, 0, 1)
    return s * att * rel * 0.12


# ---------- sound effects ----------
def whoosh(dur=0.42):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    # sweep: mix of progressively brighter noise
    bright = highpass_fast(noise, 1) / 2
    mix = noise * (1 - t / dur) * 0.3 + bright * (t / dur)
    shape = np.sin(np.pi * t / dur) ** 2
    return mix * shape * 0.30


def sparkle():
    out = np.zeros(int(0.6 * SR))
    for k, m in enumerate((88, 91, 95, 100)):
        g = glock(m, 0.5) * 0.55
        j = int(k * 0.045 * SR)
        out[j : j + len(g)] += g[: len(out) - j]
    return out


def pop():
    n = int(0.09 * SR)
    t = np.arange(n) / SR
    f = 900 * np.exp(-t / 0.02) + 300
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 0.025) * 0.35


# ---------- arrangement ----------
# Key of D major, progression D - Bm - G - A (one chord per bar of 4 beats)
CHORDS = [(62, 66, 69), (59, 62, 66), (55, 59, 62), (57, 61, 64)]
ROOTS = [38, 35, 43, 45]
# Original 2-bar melody motif in 8th notes (None = rest), D major
MELODY_A = [74, 76, 78, None, 81, 78, 76, None, 74, 76, 78, 81, 83, None, 81, None]
MELODY_B = [78, 79, 81, None, 83, 81, 78, None, 76, 78, 76, 74, 76, None, None, None]


def build_music(total, bpm, energy=1.0, sparse_intro=False):
    beat = 60.0 / bpm
    buf = np.zeros((int(total * SR) + SR, 2))
    nbeats = int(np.ceil(total / beat))
    K, C, B = kick(), clap(), None
    for b in range(nbeats):
        t = b * beat
        bar, pos = divmod(b, 4)
        ci = bar % 4
        intro = sparse_intro and bar == 0
        if not intro or pos == 0:
            place(buf, K, t, 0.9 * energy)
        if pos in (1, 3) and not intro:
            place(buf, C, t, 1.0 * energy, pan=0.1)
        # bass on every beat, octave jump on the "and"
        place(buf, bass(ROOTS[ci], beat * 0.48), t, 1.0)
        place(buf, bass(ROOTS[ci] + 12, beat * 0.4), t + beat / 2, 0.7)
        # chord stabs on off-beats
        for m in CHORDS[ci]:
            place(buf, pluck(m + 12, 0.35), t + beat / 2, 0.55, pan=-0.3)
        if pos == 0:
            place(buf, pad(CHORDS[ci], beat * 4), t, 1.0)
        # sleigh bells: 16ths, accent on 8ths
        for s in range(4):
            acc = 1.0 if s % 2 == 0 else 0.55
            place(buf, bell_jingle(), t + s * beat / 4, acc * energy, pan=0.35)
    # melody: alternating A/B motifs every 2 bars
    eighth = beat / 2
    n8 = int(np.ceil(total / eighth))
    for k in range(n8):
        two_bar = (k // 16) % 2
        mel = MELODY_A if two_bar == 0 else MELODY_B
        m = mel[k % 16]
        if m is not None:
            place(buf, glock(m), k * eighth, 1.0, pan=-0.15)
    return buf[: int(total * SR)]


def master(buf):
    # gentle glue: soft clip + normalise to -2 dBFS, 15 ms fades (loop friendly)
    buf = np.tanh(buf * 1.3) / np.tanh(1.3)
    buf /= max(1e-9, np.abs(buf).max()) / 0.80
    f = int(0.015 * SR)
    ramp = np.linspace(0, 1, f)[:, None]
    buf[:f] *= ramp
    buf[-f:] *= ramp[::-1]
    return buf


def write_wav(path, buf):
    pcm = (np.clip(buf, -1, 1) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def foil(dur=0.5):
    """Soft foil/mylar crinkle: sparse random crackles through a bright band."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    k = int(dur * 90)
    for _ in range(k):
        i = rng.integers(0, max(1, n - 900))
        ln = rng.integers(150, 800)
        burst = highpass_fast(rng.standard_normal(ln), 2) * np.exp(-np.arange(ln) / (ln / 4))
        out[i : i + ln] += burst * rng.uniform(0.2, 1.0)
    shape = np.sin(np.pi * np.minimum(1, t / dur)) ** 0.7
    return out * shape * 0.05


def load_mono(path):
    with wave.open(path) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(float) / 32768
        if w.getnchannels() == 2:
            x = x.reshape(-1, 2).mean(1)
        assert w.getframerate() == SR
    return x


def natural_track(timeline, natural_wav):
    """Rebuilds the cleaned original sound following the exact same time mapping
    as the video (cuts, speed ramps, reverse), so the foil sounds stay in sync."""
    src = load_mono(natural_wav)
    total = timeline["duration"]
    out = np.zeros(int(total * SR))
    for seg in timeline["segments"]:
        a = int(seg["out_start"] * SR)
        n = int(seg["out_dur"] * SR)
        u = np.arange(n) / max(1, n - 1)
        c = seg.get("curve", "linear")
        p = seg.get("ramp_power", 1.8)
        us = u**p if c == "ramp" else (1 - (1 - u) ** p if c == "ramp_out" else u)
        span = seg["src_out"] - seg["src_in"]
        st = seg["src_out"] - us * span if seg.get("reverse") else seg["src_in"] + us * span
        idx = np.clip(st * SR, 0, len(src) - 2)
        i0 = idx.astype(int)
        fr = idx - i0
        piece = src[i0] * (1 - fr) + src[i0 + 1] * fr
        # short crossfades at every cut so jump cuts never click
        f = min(int(0.012 * SR), n // 4)
        if f > 0:
            piece[:f] *= np.linspace(0, 1, f)
            piece[-f:] *= np.linspace(1, 0, f)
        out[a : a + n] += piece[: len(out) - a]
    return np.stack([out, out], 1)


def render(timeline, out, music=True, natural_wav=None):
    total = timeline["duration"]
    a = timeline.get("audio", {})
    n = int(total * SR)
    buf = np.zeros((n, 2))
    if music and a.get("music", True):
        buf += build_music(total, a.get("bpm", 120), a.get("energy", 1.0), a.get("sparse_intro", False))[:n] * a.get("music_gain", 0.85)
    sfx = np.zeros((n, 2))
    W, S, P = whoosh(), sparkle(), pop()
    for e in timeline.get("sfx", []):
        sig = {"whoosh": W, "sparkle": S, "pop": P}.get(e["type"])
        if e["type"] == "foil":
            sig = foil(e.get("dur", 0.5))
        place(sfx, sig, e["t"], e.get("gain", 1.0), e.get("pan", 0.0))
    # without music the effects are the soundtrack, so they come down a little
    buf += sfx * a.get("sfx_gain", 0.9) * (1.0 if (music and a.get("music", True)) else a.get("sfx_gain_nomusic", 0.6))
    if natural_wav and (a.get("natural_gain", 0) > 0 or not (music and a.get("music", True))):
        g = a.get("natural_gain", 0) if (music and a.get("music", True)) else a.get("natural_gain_nomusic", 1.0)
        buf += natural_track(timeline, natural_wav) * g
    write_wav(out, master(buf))


if __name__ == "__main__":
    with open(sys.argv[1]) as fh:
        render(json.load(fh), sys.argv[2])
    print("audio ->", sys.argv[2])
