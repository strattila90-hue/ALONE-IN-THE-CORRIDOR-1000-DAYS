"""v22.5: a biomok (helyszínek) kellékei – saját rajz, determinisztikus, a kapuval azonos cel-shaded stílusban.

Kimenet: assets/concept/prop_*.png (RGBA). A build_assets.py a PROPS csoportba teszi őket.
Futtatás: python3 tools/build_biome_props.py
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_gate import (K, OUT, STEEL, STEEL_D, STEEL_DD, STEEL_H, STEEL_L, YEL, Canvas, ibeam_v,  # noqa: E402
                        lighten)

FLESH = (168, 74, 72)
FLESH_L = (214, 122, 112)
FLESH_D = (104, 36, 40)
BLOOD = (120, 10, 18)
GLASS = (120, 170, 180)


def pipes(w=460, h=320, seed=101):
    """Gépház: vastag csőköteg könyökökkel, karimákkal és szeleppel."""
    c = Canvas(w, h, seed)
    for i, (y, r) in enumerate(((60, 30), (140, 24), (212, 34))):
        col = (88, 78, 66) if i != 1 else (70, 82, 90)
        c.rect(0, y - r, w, y + r, K)
        c.rect(0, y - r + 5, w, y + r - 5, col)
        c.rect(0, y - r + 5, w, y - r + 12, lighten(col, 1.5))
        c.rect(0, y + r - 14, w, y + r - 5, lighten(col, 0.6))
        for x in range(50 + i * 30, w, 150):  # karimák
            c.rect(x - 9, y - r - 6, x + 9, y + r + 6, K)
            c.rect(x - 5, y - r - 2, x + 5, y + r + 2, STEEL_L)
            c.rivet(x, y - r + 2, 3.5)
            c.rivet(x, y + r - 2, 3.5)
    # függőleges felszálló cső + szelepkerék
    c.rect(w * 0.72 - 24, 0, w * 0.72 + 24, h, K)
    c.rect(w * 0.72 - 18, 0, w * 0.72 + 18, h, (96, 84, 70))
    c.rect(w * 0.72 - 18, 0, w * 0.72 - 10, h, (150, 132, 110))
    cx, cy = w * 0.72, h - 60
    c.ell(cx - 46, cy - 46, cx + 46, cy + 46, K)
    c.ell(cx - 38, cy - 38, cx + 38, cy + 38, (170, 40, 30))
    c.ell(cx - 26, cy - 26, cx + 26, cy + 26, K)
    for a in range(0, 360, 60):
        r = math.radians(a)
        c.line([(cx, cy), (cx + math.cos(r) * 36, cy + math.sin(r) * 36)], (170, 40, 30), 8)
    c.ell(cx - 9, cy - 9, cx + 9, cy + 9, STEEL_L)
    return c.finish(seed, grime=0.3)


def gauge(w=170, h=230, seed=103):
    """Gépház: nyomásmérő-panel két órával és kapcsolókkal."""
    c = Canvas(w, h, seed)
    c.plate(0, 0, w, h, ow=6)
    for cx, cy in ((w * 0.3, 62), (w * 0.7, 62)):
        c.ell(cx - 34, cy - 34, cx + 34, cy + 34, K)
        c.ell(cx - 28, cy - 28, cx + 28, cy + 28, (226, 220, 196))
        c.line([(cx, cy), (cx + 18, cy - 14)], (180, 20, 20), 4)
        c.ell(cx - 4, cy - 4, cx + 4, cy + 4, K)
    for k in range(4):
        x = 26 + k * 34
        c.rect(x, 130, x + 22, 170, K)
        c.rect(x + 4, 134, x + 18, 150 if k % 2 else 160, YEL if k == 2 else STEEL_L)
    c.rect(20, 186, w - 20, 206, K)
    c.rect(24, 190, w - 24, 202, (30, 120, 60))
    return c.finish(seed)


def cryopod(w=200, h=400, seed=105):
    """Hűtőkamra: álló krio-kapszula zúzmarás üveggel, bent sötét emberi sziluett."""
    c = Canvas(w, h, seed)
    c.plate(10, 0, w - 10, 50, ow=6)
    c.plate(10, h - 60, w - 10, h, ow=6)
    c.rect(18, 44, w - 18, h - 54, K)
    c.rect(26, 50, w - 26, h - 60, (70, 120, 140))
    # sziluett
    cx = w / 2
    c.ell(cx - 22, 90, cx + 22, 138, (24, 38, 46))
    c.poly([(cx - 40, 140), (cx + 40, 140), (cx + 30, 300), (cx + 16, h - 66), (cx - 16, h - 66), (cx - 30, 300)], (24, 38, 46))
    # zúzmara és csillanás
    c.rect(30, 56, 46, h - 66, (180, 220, 232))
    c.rect(w - 52, 56, w - 44, h - 66, (150, 200, 214))
    for y in range(60, h - 70, 46):
        c.ell(w - 70, y, w - 40, y + 16, (210, 236, 244))
    c.rect(0, 0, 14, h, K)
    c.rect(w - 14, 0, w, h, K)
    c.rect(4, 0, 10, h, STEEL_L)
    c.rect(w - 10, 0, w - 4, h, STEEL_D)
    c.rect(cx - 30, 14, cx + 30, 34, (40, 200, 240))
    return c.finish(seed, grime=0.12, wear=False)


def hook(w=150, h=440, seed=107):
    """Hűtőkamra: lánc a mennyezetről, kampó, rajta lógó húsdarab."""
    c = Canvas(w, h, seed)
    cx = w / 2
    for y in range(0, 200, 26):  # lánc
        c.ell(cx - 10, y, cx + 10, y + 30, K)
        c.ell(cx - 5, y + 5, cx + 5, y + 25, STEEL_L if (y // 26) % 2 else STEEL)
    c.line([(cx, 200), (cx, 228), (cx + 22, 250), (cx + 6, 270)], K, 12)
    c.line([(cx, 200), (cx, 228), (cx + 22, 250), (cx + 6, 270)], STEEL_H, 5)
    pts = [(cx - 50, 250), (cx + 40, 244), (cx + 58, 320), (cx + 40, 400), (cx + 6, h - 8), (cx - 34, 400), (cx - 60, 320)]
    c.poly(pts, K)
    inner = [(x * 0.86 + cx * 0.14, y * 0.97 + 8) for x, y in pts]
    c.poly(inner, FLESH)
    c.poly([(cx - 40, 262), (cx - 10, 258), (cx - 18, 400), (cx - 46, 330)], FLESH_L)
    for y in (290, 330, 370):  # bordák
        c.line([(cx - 36, y), (cx + 34, y - 8)], (236, 222, 200), 7)
    c.line([(cx + 30, 280), (cx + 40, 390)], FLESH_D, 10)
    c.ell(cx - 6, h - 22, cx + 8, h - 4, BLOOD)
    return c.finish(seed, grime=0.12, wear=False, vgrad=0)


def growtank(w=180, h=400, seed=109):
    """Hidroponika: üveg növénytartály mérgező zöld folyadékkal és mutáns növénnyel."""
    c = Canvas(w, h, seed)
    c.plate(0, 0, w, 46, ow=6)
    c.plate(0, h - 70, w, h, ow=6)
    c.rect(14, 40, w - 14, h - 64, K)
    c.rect(20, 46, w - 20, h - 70, (40, 120, 60))
    c.rect(20, 46, w - 20, 90, (30, 70, 40))
    cx = w / 2
    c.line([(cx, h - 70), (cx - 6, 220), (cx + 10, 130)], (24, 70, 30), 12)
    for (x, y, s) in ((cx - 40, 220, 30), (cx + 34, 180, 26), (cx - 26, 150, 22), (cx + 20, 260, 28)):
        c.ell(x - s, y - s * 0.5, x + s, y + s * 0.5, K)
        c.ell(x - s + 5, y - s * 0.5 + 4, x + s - 5, y + s * 0.5 - 4, (110, 190, 80))
    c.ell(cx - 6, 110, cx + 26, 142, (200, 70, 160))   # mutáns bimbó
    for y in range(110, h - 90, 40):  # buborékok
        c.ell(w - 46, y, w - 36, y + 10, (180, 255, 190))
    c.rect(24, 50, 34, h - 74, (190, 240, 200))
    c.rect(cx - 26, 12, cx + 26, 30, (60, 255, 120))
    return c.finish(seed, grime=0.12, wear=False)


def bunk(w=380, h=270, seed=111):
    """Legénységi szint: emeletes priccs gyűrött matraccal."""
    c = Canvas(w, h, seed)
    for x in (0, w - 22):
        c.rect(x, 0, x + 22, h, K)
        c.rect(x + 4, 0, x + 18, h, STEEL)
        c.rect(x + 4, 0, x + 9, h, STEEL_L)
    for y in (70, 190):
        c.rect(18, y, w - 18, y + 22, K)
        c.rect(22, y + 4, w - 22, y + 18, STEEL_D)
        c.poly([(30, y + 2), (w - 30, y + 2), (w - 40, y - 30), (60, y - 34)], K)
        c.poly([(36, y - 2), (w - 36, y - 2), (w - 46, y - 26), (64, y - 30)], (70, 86, 70))
        c.ell(w - 110, y - 40, w - 46, y - 8, K)
        c.ell(w - 104, y - 36, w - 52, y - 12, (196, 190, 170))
    c.ell(80, 150, 110, 166, BLOOD)
    return c.finish(seed)


def lockers(w=320, h=320, seed=113):
    """Legénységi szint: szekrénysor, egy ajtó kitépve."""
    c = Canvas(w, h, seed)
    lw = w / 4
    for i in range(4):
        x = i * lw
        c.plate(x, 0, x + lw, h, ow=5, base=(70, 92, 96), lit=0.1, shade=0.15)
        for y in (30, 46, 62):
            c.rect(x + 18, y, x + lw - 18, y + 6, K)
        c.rect(x + lw - 20, h * 0.5 - 16, x + lw - 12, h * 0.5 + 16, K)
        if i == 2:
            c.rect(x + 6, 6, x + lw - 6, h - 6, (14, 16, 16))
            c.poly([(x + 10, h - 60), (x + lw - 10, h - 90), (x + lw - 20, h - 10), (x + 14, h - 10)], (120, 20, 24))
    return c.finish(seed)


def tendril(w=150, h=460, seed=115):
    """„Bél”: a mennyezetről lógó húscsáp erekkel és csöpögő váladékkal."""
    c = Canvas(w, h, seed)
    cx = w / 2
    pts = []
    for k in range(13):
        t = k / 12
        pts.append((cx + math.sin(t * 5) * 22, t * (h - 40)))
    for wd, col in ((54, K), (42, FLESH), (16, FLESH_L)):
        for i in range(len(pts) - 1):
            t = i / (len(pts) - 1)
            ww = wd * (1 - t * 0.6)
            c.line([pts[i], pts[i + 1]], col, ww)
            if col == FLESH:
                c.ell(pts[i][0] - ww / 2, pts[i][1] - ww / 2, pts[i][0] + ww / 2, pts[i][1] + ww / 2, col)
    for i in range(1, len(pts) - 2, 2):  # erek
        x, y = pts[i]
        c.line([(x - 10, y), (x + 4, y + 20), (x - 4, y + 34)], FLESH_D, 4)
    x, y = pts[-1]
    for dx, L in ((-6, 30), (8, 22)):
        c.line([(x + dx, y), (x + dx, y + L)], (150, 190, 60), 5)
        c.ell(x + dx - 5, y + L - 4, x + dx + 5, y + L + 6, (170, 210, 70))
    return c.finish(seed, grime=0.12, wear=False, vgrad=0)


def reactor(w=280, h=560, seed=117):
    """Mag: reaktoroszlop, középen izzó magablak (a fényt a kód adja), vezetékek."""
    c = Canvas(w, h, seed)
    ibeam_v(c, 0, 50, h)
    ibeam_v(c, w - 50, w, h)
    c.plate(40, 0, w - 40, 80, ow=6)
    c.plate(40, h - 90, w - 40, h, ow=6)
    c.rect(56, 74, w - 56, h - 84, K)
    c.rect(64, 80, w - 64, h - 90, STEEL_DD)
    cx = w / 2
    c.ell(cx - 66, h / 2 - 110, cx + 66, h / 2 + 110, K)
    c.ell(cx - 56, h / 2 - 100, cx + 56, h / 2 + 100, (150, 90, 230))
    c.ell(cx - 34, h / 2 - 70, cx + 34, h / 2 + 70, (226, 200, 255))
    c.ell(cx - 14, h / 2 - 40, cx + 14, h / 2 + 40, (255, 250, 255))
    for y in range(110, h - 100, 60):
        if abs(y - h / 2) > 110:
            c.rect(70, y, w - 70, y + 12, (110, 70, 180))
    for x in (70, w - 70):
        c.rect(x - 6, 80, x + 6, h - 90, (60, 40, 100))
    return c.finish(seed, grime=0.12, wear=False)


PARTS = {
    'prop_pipes.png': pipes, 'prop_gauge.png': gauge, 'prop_cryopod.png': cryopod, 'prop_hook.png': hook,
    'prop_growtank.png': growtank, 'prop_bunk.png': bunk, 'prop_lockers.png': lockers, 'prop_tendril.png': tendril,
    'prop_reactor.png': reactor,
}


def main():
    for fn, f in PARTS.items():
        im = f()
        im.save(os.path.join(OUT, fn), optimize=True)
        print(fn, im.size)


if __name__ == '__main__':
    main()
