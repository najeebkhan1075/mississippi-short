# Every sound effect + ambience bed of the Mississippi short as a cue list timed to the
# narration (timeline.py / words.json), rendered into one stereo SFX stem.
# Levels follow the user's standard mix: each EVENT has a "naive" level (LU relative
# to the voice stem, measured as the event's max momentary loudness) and is placed
# SFX_DB = -6 dB under it; ambience BEDS (integrated loudness) are not reduced.
# All sound is original: synthesized in numpy/scipy by sfx_gen.py / instruments.py.
import math
import numpy as np
from dsp import (SR, ns, tt, rng, dbg, lp, hp, bp, peq, shelf, pan, st, place, fades, widen, make_ir, convolve_st,
                 momentary_max, integrated, colored, smooth_noise, modal)
import sfx_gen as G
import timeline as T

N = ns(T.DUR)
SFX_DB = -6.0


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, extra=0.0, lpf=None, send=0.12, group=None, cut=None):
        self.t, self.name, self.desc, self.gen, self.naive = t, name, desc, gen, naive
        self.kind, self.p, self.extra, self.lpf, self.send, self.cut = kind, p, extra, lpf, send, cut
        self.group = group or name
        self.applied = naive + (SFX_DB if kind == "event" else 0.0) + extra
        self.measured = None


def _cut(gen, dur, fin, fout):
    def g():
        x, a = gen()
        return fades(x, fin, fout), a
    return g


def _env(gen, dur, fin, fout):
    return _cut(gen, dur, fin, fout)


def _pad(x, dur):
    """pad (or trim) a mono clip to exactly dur seconds so `+` never broadcasts wrong"""
    n = ns(dur)
    x = np.asarray(x, float)
    if len(x) >= n:
        return x[:n]
    return np.pad(x, (0, n - len(x)))


def _riverbank(dur, r):
    """New Madrid riverbank day air: river flow + breeze + birds (hook-setting)."""
    n = ns(dur)
    x = G.water_bed(dur, r, close=0.7, slosh_rate=0.6) * 0.8
    x += G.breeze(dur, r, 0.9, 0.15, 850) * 0.5  # breeze is already stereo
    x += pan(G.bird_chirps(dur, r, 0.4, "sparrow") * 0.07, 0.5)
    x += pan(G.bird_chirps(dur, r, 0.25, "sparrow") * 0.05, -0.6)
    return x


def _quake_rumble(dur, r):
    """the ground shaking: deep modal rumble that swells, plus grinding rattle."""
    n = ns(dur)
    t = np.arange(n) / SR
    rum = modal(dur, [(38, 1.0, 0.5), (55, 0.8, 0.4), (82, 0.5, 0.25), (120, 0.3, 0.15)], r) * 1.1
    grind = lp(colored(n, r, 1.2), 320, 1) * (0.5 + 0.5 * smooth_noise(n, r, 0.9))
    ratt = G.rattle(dur, r, density=38, heavy=True) * 0.5
    env = np.interp(t, [0, dur * 0.35, dur], [0.4, 1.0, 0.75])
    return st(rum) * env[None, :] + st(grind) * env[None, :] * 0.8 + pan(ratt, 0.0) * env


def _thud(r, big=1.0):
    """soft earth-cave thud: low modal thump + dirt rustle"""
    y = modal(0.4, [(70, 1.0, 0.12), (140, 0.6, 0.07), (260, 0.3, 0.04)], r) * big
    y += bp(r.standard_normal(ns(0.4)), 500, 2500, 1) * np.exp(-tt(0.4) / 0.06) * 0.3 * big
    return y


def _crash(r):
    """the river reverses: deep boom + big splash + grinding earth"""
    y = G.splash_big(r) * 0.9
    boom = modal(1.6, [(42, 1.0, 0.5), (84, 0.6, 0.32), (168, 0.3, 0.16)], r)
    y = np.pad(y, (0, max(0, ns(1.6) - len(y))))[: ns(1.6)] + boom
    y += G.whoosh(1.6, r, 0.5, 120, 800, 1.0, 0.4, 0.1)
    return y


def _murmur(dur, r, voices, early=False):
    n = ns(dur)
    out = np.zeros((2, n))
    for v in range(voices):
        kind = r.uniform()
        base, scale = ((r.uniform(95, 140), r.uniform(0.95, 1.05)) if kind < 0.45 else
                       (r.uniform(175, 235), r.uniform(1.12, 1.2)) if kind < 0.85 else (r.uniform(260, 330), r.uniform(1.25, 1.35)))
        y = G.babble(dur, r, base, scale, r.uniform(3.6, 4.8), r.uniform(0.55, 0.8), fmax=3400)
        y = lp(y, r.uniform(2200, 3600), 1) * r.uniform(0.3, 1.0)
        out += pan(y, r.uniform(-0.85, 0.85))
    if early:
        for k in range(4):
            h = G.hurrah(r, r.uniform(110, 230), r.uniform(1.0, 1.18))
            place(out, pan(lp(h, 3000, 1) * 0.5, r.uniform(-0.8, 0.8)), r.uniform(0.2, 1.6))
    return fades(out, 0.25, 0.8)


def _groans(r, parts):
    out = np.zeros((2, ns(0.9)))
    for tm, kd, g in parts:
        o = G.oof(r, kd, base=r.uniform(90, 125), scale=r.uniform(0.95, 1.05))
        place(out, pan(o * g, r.uniform(-0.6, 0.6)), tm)
    return out


def _slosh(dur, r):
    """shaking a bowl of water: close sloshes + drips + a ceramic clink"""
    x = G.water_bed(dur, r, close=1.4, slosh_rate=2.2) * 1.1
    place(x, pan(G.clink(r, 1900, 0.12) * 0.5, 0.2), 1.2)  # clink placed, not added (lengths differ)
    return x


def cues():
    C = []
    R = rng(1812)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append

    # ------------------------------------------------ ambience beds (not reduced by the -6 dB event rule)
    add(Cue(0.0, "amb_river", "Mississippi day air: river flow, breeze, birds (hook-setting)",
            _cut(lambda: (_riverbank(T.QUAKE, rng(1)), 0.0), T.QUAKE, 0.4, 0.5), -29, "bed", send=0.0))
    add(Cue(T.QUAKE, "amb_quake", "quake rumble bed, grinding through the snap (quake through deadpan)",
            _env(lambda: (_quake_rumble(T.RETURN - T.QUAKE, rng(41)), 0.0), T.RETURN - T.QUAKE, 0.2, 0.6),
            -18, "bed", send=0.0))
    add(Cue(T.RETURN, "amb_river2", "quiet river returns: gentle flow, faint birds (deadpan-bowl-callback)",
            _cut(lambda: (_riverbank(T.DUR - T.RETURN, rng(52)), 0.0), T.DUR - T.RETURN, 0.5, 0.05), -30, "bed", send=0.0))

    # ------------------------------------------------ town (setting)
    add(Cue(T.HOOK_END, "town_murmur", "New Madrid townsfolk by the river: murmur of ~18 voices",
            lambda: (_murmur(8.0, rng(21), 18, early=False), 0.0), -10, lpf=3600, send=0.35))

    # ------------------------------------------------ the quake: shake, banks, islands, falls, boats, reverse
    add(Cue(T.QUAKE, "quake_hit", "the ground shook at 3 am: deep boom + grinding rumble + first rattle",
            lambda: (_quake_rumble(2.6, rng(24)) * 0.9 + G.rattle(2.6, rng(25), density=45, heavy=True) * 0.6, 0.0), -4, send=0.2))
    add(Cue(T.BANKS, "banks_cave", "riverbanks caved in: earth thuds + dirt whoosh + splash",
            lambda: (G.whoosh(1.4, rng(26), 0.4, 200, 1400, 1.0, 0.25, 0.12)
                     + _pad(_thud(rng(27), 1.2), 1.4) + _pad(G.splash_big(rng(28)) * 0.4, 1.4), 0.0), -6, send=0.2))
    add(Cue(T.ISLANDS, "islands_gone", "islands disappeared: low whoosh + water closing over them",
            lambda: (G.whoosh(1.6, rng(29), 0.5, 150, 900, 1.0, 0.3, 0.1)
                     + _pad(G.splash_big(rng(30)) * 0.5, 1.6), 0.0), -8, send=0.15))
    add(Cue(T.FALLS, "falls_appear", "water turned brown, whirlpools opened, waterfalls appeared: big splash + bubble swirl",
            lambda: (_pad(G.splash_big(rng(31)) * 0.9, 2.6)
                     + _pad(G.bubbles(2.6, rng(32), 120, 300, 2500) * 0.8, 2.6), 0.0), -5, send=0.2))
    add(Cue(T.BOATS, "boats_thrown", "boats were thrown over the falls: timber crack + splash + creak",
            lambda: (np.pad(G.timber_tear(rng(33), 0.8) * 0.9, (0, ns(1.6) - ns(0.8)))
                     + _pad(G.wood_crack(rng(34)) * 0.8, 1.6) + _pad(G.splash_big(rng(35)) * 0.6, 1.6), 0.0),
            -5, send=0.15))
    add(Cue(T.REVERSE, "reverse_swell", "the river, blocked by rising land, began to flow the wrong way: low swell + rumble",
            lambda: (G.whoosh(2.4, rng(36), 0.6, 120, 700, 1.0, 0.3, 0.1)
                     + st(modal(2.4, [(48, 1.0, 0.4), (96, 0.5, 0.25)], rng(37)) * 0.8), 0.0), -7, send=0.15))
    add(Cue(T.SNAP, "reverse_crash", "BIG SNAP as the river runs backwards: deep boom + big splash + grinding earth",
            lambda: (_crash(rng(38)), 0.0), -3, send=0.15))

    # ------------------------------------------------ deadpan: groans on "Unluckily..."
    add(Cue(T.UNLUCKY + 0.2, "groans", "a few quiet groans from the town on 'Unluckily...'",
            lambda: (_groans(rng(39), [(0.0, "ugh", 1.0), (0.15, "ow", 0.6)]), 0.0), -14, lpf=5000, send=0.2, group="groans"))

    # ------------------------------------------------ explanation: dam rises, bowl sinks
    add(Cue(T.DAM, "dam_rise", "some rose like a dam: low earth groan + rumble",
            lambda: (st(G.creak(1.8, rng(40), 40, 90, G.CHAIN, [(0, 0), (0.5, 1), (1, 0.6)], 0.25, 0.05) * 0.9)
                     + st(modal(1.8, [(55, 1.0, 0.35), (110, 0.5, 0.2)], rng(41)) * 0.7), 0.0), -9, send=0.15))
    add(Cue(T.BOWL, "bowl_sink", "some sank like a bowl: soft earth settle + water slosh",
            lambda: (G.whoosh(1.6, rng(42), 0.4, 200, 900, 0.9, 0.3, 0.1)
                     + _pad(G.water_bed(1.6, rng(43), close=1.0, slosh_rate=1.2)[:, :ns(1.6)].mean(0) * 0.7, 1.6), 0.0),
            -10, send=0.15))

    # ------------------------------------------------ bowl analogy
    add(Cue(T.BOWL_ANALOGY, "bowl_slosh", "shaking a bowl of water: close sloshes, drips, a ceramic clink",
            lambda: (_slosh(3.4, rng(44)), 0.0), -10, send=0.1))

    # ------------------------------------------------ callback: the lake
    add(Cue(T.LAKE, "lake_fill", "the water filled a sunken stretch of land: gentle flow + birds return",
            lambda: (G.water_bed(3.0, rng(45), close=0.6, slosh_rate=0.5) * 0.9
                     + pan(G.bird_chirps(3.0, rng(46), 0.5, "sparrow") * 0.08, -0.4), 0.0), -12, send=0.1))
    for k, tm in enumerate([T.STILL + 0.3, T.STILL + 1.1, T.STILL + 1.9]):
        add(Cue(tm, "lake_step", f"quiet footstep {k + 1}/3 by the lake as visitors pass",
                (lambda r=rr(): (G.stroll_step(r, 0.4) * 0.8, 0.0)), -16, p=0.2 - 0.2 * k, send=0.2, group="lake_step"))
    add(Cue(67.0, "final_chime", "soft triangle chime on the final chord",
            lambda: (G.clink(rng(63), 2600, 0.5) * 0.7, 0.0), -12, p=0.3, send=0.25))
    return C


# ================================================================ render
def render(v_ref, on_event=None):
    """v_ref = integrated loudness of the voice stem (stereo). Returns (stereo stem, cue list with measured levels)."""
    C = cues()
    out = np.zeros((2, N))
    send = np.zeros(N)
    for c in C:
        x, anchor = c.gen()
        x = np.asarray(x, float)
        x = pan(x, c.p) if x.ndim == 1 else x
        if c.cut is not None:
            k = ns(c.cut - (c.t - anchor))
            if 0 < k < x.shape[1]:
                x = fades(x[:, :k], 0.0, 0.02)
        tgt = v_ref + c.applied
        cur = momentary_max(x) if c.kind == "event" else integrated(x)
        if np.isfinite(cur):
            x = x * dbg(tgt - cur)
        if c.lpf:
            x = lp(x, c.lpf, 1)
        c.measured = momentary_max(x) - v_ref if c.kind == "event" else integrated(x) - v_ref
        t0 = c.t - anchor
        place(out, x, t0)
        if on_event:
            on_event(c, x, t0)
        if c.send > 0:
            G._place_mono(send, c.send * x.mean(0), t0)
    field = make_ir(1.1, 77, pre=0.01, hf=1.6, early=[(0.09, 0.45, -0.5), (0.14, 0.3, 0.6), (0.23, 0.2, -0.2)])
    out += 0.55 * convolve_st(send, field)
    out = hp(out, 25, 2)
    end = ns(T.DUR - 0.12)
    out[:, end:] *= np.linspace(1, 0, N - end)[None, :] ** 2
    return out, C
