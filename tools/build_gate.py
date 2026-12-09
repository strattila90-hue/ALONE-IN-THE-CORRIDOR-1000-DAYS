"""v22.3: a klasszikus űrhajós kapu HD darabjainak megrajzolása (saját rajz, determinisztikus).

Stílus: a tulajdonos etalon-képéhez igazodó, tiszta, képregényes cel-shading – vastag fekete körvonal,
2–3 tónusú szürkéskék acél, éles csillanó élek, kopott sárga-fekete veszélycsík, szegecsek, finom kosz.
Kimenet: assets/concept/gate_*.png (RGBA). A build_assets.py ezeket teszi az atlaszba (GATE csoport).
Futtatás: python3 tools/build_gate.py
"""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'concept')
SS = 2  # szuperminta: 2× méretben rajzolunk, a végén élsimítva kicsinyítünk

K = (6, 8, 9, 255)            # körvonal
STEEL = (78, 90, 99)          # alap acél
STEEL_L = (118, 132, 141)     # megvilágított oldal
STEEL_H = (176, 190, 196)     # csillanás
STEEL_D = (44, 52, 58)        # árnyék
STEEL_DD = (26, 31, 35)       # mély árnyék / bemélyedés
YEL = (226, 170, 30)
YEL_D = (160, 112, 14)
RUST = (122, 70, 34)


def rgba(c, a=255):
    return tuple(c[:3]) + (a,)


def noise(w, h, seed, cells=(6, 14, 30), amps=(0.5, 0.3, 0.2)):
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32)
    for c, a in zip(cells, amps):
        g = rng.random((max(2, int(h / w * c) + 2), c + 2)).astype(np.float32)
        im = Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
        out += np.asarray(im, np.float32) / 255 * a
    return out


class Canvas:
    def __init__(self, w, h, seed):
        self.w, self.h, self.seed = w, h, seed
        self.img = Image.new('RGBA', (w * SS, h * SS), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.img)

    def s(self, *v):
        return [round(x * SS) for x in v]

    def rect(self, x0, y0, x1, y1, fill, outline=None, ow=0):
        self.d.rectangle(self.s(x0, y0, x1 - 1, y1 - 1), fill=rgba(fill), outline=rgba(outline) if outline else None,
                         width=round(ow * SS))

    def poly(self, pts, fill, outline=None, ow=0):
        p = [(round(x * SS), round(y * SS)) for x, y in pts]
        self.d.polygon(p, fill=rgba(fill))
        if outline:
            self.d.line(p + [p[0]], fill=rgba(outline), width=round(ow * SS), joint='curve')

    def ell(self, x0, y0, x1, y1, fill, outline=None, ow=0):
        self.d.ellipse(self.s(x0, y0, x1, y1), fill=rgba(fill), outline=rgba(outline) if outline else None,
                       width=round(ow * SS))

    def line(self, pts, fill, wd):
        self.d.line([(round(x * SS), round(y * SS)) for x, y in pts], fill=rgba(fill), width=max(1, round(wd * SS)))

    # cel-shaded acéllap: körvonal, megvilágított bal/felső sáv, árnyékos jobb/alsó sáv, csillanó él
    def plate(self, x0, y0, x1, y1, base=STEEL, ow=4, lit=0.16, shade=0.2, hi=True):
        w, h = x1 - x0, y1 - y0
        self.rect(x0, y0, x1, y1, K)
        self.rect(x0 + ow, y0 + ow, x1 - ow, y1 - ow, base)
        self.rect(x0 + ow, y0 + ow, x0 + ow + max(2, w * lit), y1 - ow, STEEL_L if base == STEEL else lighten(base, 1.35))
        self.rect(x1 - ow - max(2, w * shade), y0 + ow, x1 - ow, y1 - ow, STEEL_D if base == STEEL else lighten(base, 0.65))
        if hi:
            self.rect(x0 + ow, y0 + ow, x0 + ow + max(1.5, ow * 0.45), y1 - ow, STEEL_H)
            self.rect(x0 + ow, y0 + ow, x1 - ow, y0 + ow + max(1.5, ow * 0.4), lighten(STEEL_H, 0.9))

    def rivet(self, x, y, r):
        self.ell(x - r, y - r, x + r, y + r, K)
        self.ell(x - r * 0.62, y - r * 0.62, x + r * 0.62, y + r * 0.62, STEEL_L)
        self.ell(x - r * 0.5, y - r * 0.5, x - r * 0.05, y - r * 0.05, STEEL_H)

    def hazard(self, x0, y0, x1, y1, step, ow=3, flip=False):
        self.rect(x0, y0, x1, y1, K)
        ix0, iy0, ix1, iy1 = x0 + ow, y0 + ow, x1 - ow, y1 - ow
        band = Image.new('RGBA', self.img.size, (0, 0, 0, 0))
        bd = ImageDraw.Draw(band)
        hh = iy1 - iy0
        k = ix0 - hh
        while k < ix1 + hh:
            pts = [(k, iy1), (k + step / 2, iy1), (k + step / 2 + hh, iy0), (k + hh, iy0)] if not flip else \
                [(k, iy0), (k + step / 2, iy0), (k + step / 2 + hh, iy1), (k + hh, iy1)]
            bd.polygon([(round(x * SS), round(y * SS)) for x, y in pts], fill=rgba(YEL))
            k += step
        mask = Image.new('L', self.img.size, 0)
        ImageDraw.Draw(mask).rectangle(self.s(ix0, iy0, ix1 - 1, iy1 - 1), fill=255)
        dark = Image.new('RGBA', self.img.size, rgba((22, 22, 20)))
        self.img.paste(dark, (0, 0), mask)
        self.img.alpha_composite(Image.composite(band, Image.new('RGBA', self.img.size, (0, 0, 0, 0)), mask))
        self.rect(ix0, iy0, ix1, iy0 + max(1, hh * 0.12), (255, 226, 120))  # felső csillanás

    def finish(self, seed, grime=0.22, wear=True, vgrad=0.18):
        """Kosz + kopás (zajmaszk), a végén kicsinyítés élsimítva."""
        im = self.img
        W, H = im.size
        a = np.asarray(im, np.float32)
        n = noise(W, H, seed)
        n2 = noise(W, H, seed + 7, cells=(40, 90), amps=(0.6, 0.4))
        rgb = a[..., :3]
        lum = 1.0 - grime * (n - 0.5) * 1.2 - grime * 0.6 * np.clip(n2 - 0.62, 0, 1) * 2.5
        # alul sötétebb (kosz, víz felcsapódása), enyhe zöldes árnyalat
        yy = np.linspace(0, 1, H, dtype=np.float32)[:, None]
        lum = lum * (1 - vgrad * yy ** 2)
        rgb = rgb * lum[..., None]
        if wear:  # rozsdafoltok a kopott helyeken (a körvonalat nem érintik)
            m = (np.clip(n2 - 0.7, 0, 1) * 3.2)[..., None] * (a[..., :3].sum(-1, keepdims=True) > 90)
            rgb = rgb * (1 - m * 0.55) + np.array(RUST, np.float32) * m * 0.55
        rgb[..., 1] *= 1.02
        out = np.concatenate([np.clip(rgb, 0, 255), a[..., 3:]], -1).astype(np.uint8)
        im = Image.fromarray(out, 'RGBA').resize((self.w, self.h), Image.LANCZOS)
        return im


def lighten(c, k):
    return tuple(int(max(0, min(255, v * k))) for v in c[:3])


# ----------------------------------------------------------------------------- darabok
def pillar(w=128, h=900, seed=11):
    c = Canvas(w, h, seed)
    c.plate(0, 0, w, h, ow=7)
    c.rect(w * 0.26, 34, w * 0.74, h - 34, K)               # mély horony középen
    c.rect(w * 0.26 + 5, 39, w * 0.74 - 5, h - 39, STEEL_DD)
    c.rect(w * 0.26 + 5, 39, w * 0.26 + 11, h - 39, STEEL_D)
    for y in range(70, h - 60, 120):                        # merevítő bilincsek
        c.plate(w * 0.18, y, w * 0.82, y + 26, ow=4, lit=0.2, shade=0.25)
    for y in range(36, h - 20, 64):
        c.rivet(w * 0.13, y, 6.5)
        c.rivet(w * 0.87, y, 6.5)
    c.hazard(5, h - 74, w - 5, h - 40, 30)
    return c.finish(seed)


def header(w=600, h=200, seed=23):
    c = Canvas(w, h, seed)
    b = 34
    c.poly([(b, 0), (w - b, 0), (w, b), (w, h), (0, h), (0, b)], K)
    c.poly([(b + 3, 7), (w - b - 3, 7), (w - 7, b + 3), (w - 7, h - 7), (7, h - 7), (7, b + 3)], STEEL)
    c.poly([(b + 3, 7), (w - b - 3, 7), (w - b - 10, 20), (b + 10, 20)], STEEL_H)          # ferde tető csillanása
    c.poly([(7, b + 3), (b + 3, 7), (b + 10, 20), (20, b + 10), (20, h - 7), (7, h - 7)], STEEL_L)
    c.poly([(w - 7, b + 3), (w - 7, h - 7), (w - 22, h - 7), (w - 22, b + 10)], STEEL_D)
    c.rect(w * 0.3, 32, w * 0.7, 92, K)                      # számtábla-mélyedés (a számot a kód írja)
    c.rect(w * 0.3 + 5, 37, w * 0.7 - 5, 87, (14, 18, 17))
    for lx in (w * 0.12, w * 0.88):                          # lámpafoglalatok
        c.rect(lx - 34, 36, lx + 34, 82, K)
        c.rect(lx - 28, 42, lx + 28, 76, (20, 24, 26))
        c.rect(lx - 28, 42, lx + 28, 46, STEEL_L)
    for x in range(40, w - 30, 62):
        c.rivet(x, 112, 6)
    c.hazard(14, h - 66, w - 14, h - 20, 40)
    c.rect(7, h - 14, w - 7, h - 7, STEEL_D)
    return c.finish(seed)


def sill(w=600, h=150, seed=31):
    c = Canvas(w, h, seed)
    c.plate(0, 0, w, h, ow=7, lit=0.04, shade=0.04)
    c.hazard(10, 10, w - 10, 52, 40, flip=True)
    c.rect(7, 60, w - 7, 68, STEEL_D)
    for x in range(30, w - 20, 54):
        c.rivet(x, 92, 6)
    c.rect(7, h - 30, w - 7, h - 7, STEEL_DD)
    return c.finish(seed)


def wing(top=True, w=190, h=480, seed=41):
    c = Canvas(w, h, seed)
    c.plate(0, 0, w, h, ow=6, lit=0.12, shade=0.22)
    # vízszintes lemezvarratok + középső merevítő borda
    for k, y in enumerate(range(54, h - 70, 78)):
        yy = y if top else h - y
        c.rect(10, yy - 3, w - 10, yy + 3, K)
        c.rect(10, yy + 3, w - 10, yy + 6, STEEL_L)
    c.plate(w * 0.36, 12, w * 0.64, h - 12, ow=4, lit=0.25, shade=0.3)
    for y in range(40, h - 40, 52):
        c.rivet(w * 0.5, y, 6)
        c.rivet(20, y + 20, 5)
        c.rivet(w - 20, y + 20, 5)
    # a találkozó él: vastag veszélycsík + gumitömítés
    if top:
        c.hazard(6, h - 70, w - 6, h - 16, 34)
        c.rect(0, h - 16, w, h, K)
        c.rect(4, h - 12, w - 4, h - 4, (34, 30, 28))
    else:
        c.hazard(6, 16, w - 6, 70, 34, flip=True)
        c.rect(0, 0, w, 16, K)
        c.rect(4, 4, w - 4, 12, (34, 30, 28))
    return c.finish(seed)


def cylinder(w=52, h=380, seed=53):
    c = Canvas(w, h, seed)
    c.plate(4, 0, w - 4, 40, ow=5)                           # rögzítő fül
    c.rect(w * 0.22, 36, w * 0.78, h - 30, K)                # henger
    c.rect(w * 0.22 + 5, 40, w * 0.78 - 5, h - 34, (92, 104, 112))
    c.rect(w * 0.22 + 5, 40, w * 0.22 + 11, h - 34, STEEL_H)
    c.rect(w * 0.78 - 12, 40, w * 0.78 - 5, h - 34, STEEL_D)
    for y in (90, h * 0.5, h - 90):
        c.rect(w * 0.14, y - 8, w * 0.86, y + 8, K)
        c.rect(w * 0.14 + 4, y - 4, w * 0.86 - 4, y + 4, STEEL_L)
    c.plate(4, h - 34, w - 4, h, ow=5)
    return c.finish(seed, grime=0.15, wear=False)


def lever_base(w=150, h=200, seed=61):
    c = Canvas(w, h, seed)
    c.poly([(18, 0), (w - 18, 0), (w, 30), (w, h), (0, h), (0, 30)], K)
    c.poly([(22, 6), (w - 22, 6), (w - 6, 32), (w - 6, h - 6), (6, h - 6), (6, 32)], STEEL)
    c.poly([(6, 32), (22, 6), (30, 14), (16, 36), (16, h - 6), (6, h - 6)], STEEL_L)
    c.rect(w - 24, 32, w - 6, h - 6, STEEL_D)
    c.hazard(14, 40, w - 14, 72, 26)
    c.rect(w * 0.3, 92, w * 0.7, 124, K)                     # kijelző-mélyedés (a fényt a kód adja)
    c.rect(w * 0.3 + 4, 96, w * 0.7 - 4, 120, (16, 20, 19))
    for x in (24, w - 24):
        c.rivet(x, 150, 6)
        c.rivet(x, h - 24, 6)
    c.ell(w / 2 - 22, -10, w / 2 + 22, 22, K)                # forgócsukló a tetején
    c.ell(w / 2 - 16, -4, w / 2 + 16, 16, STEEL_L)
    return c.finish(seed)


def lever_rod(w=64, h=230, seed=71):
    c = Canvas(w, h, seed)
    cx = w / 2
    c.rect(cx - 9, 44, cx + 9, h, K)
    c.rect(cx - 5, 48, cx + 5, h - 4, (150, 162, 168))
    c.rect(cx - 5, 48, cx - 1, h - 4, (214, 222, 226))
    c.ell(cx - 30, 2, cx + 30, 62, K)                        # piros gomb
    c.ell(cx - 24, 8, cx + 24, 56, (196, 28, 28))
    c.ell(cx - 24, 8, cx + 12, 40, (232, 64, 54))
    c.ell(cx - 15, 14, cx - 3, 26, (255, 196, 180))
    return c.finish(seed, grime=0.1, wear=False)


def ibeam_v(c, x0, x1, h):
    """Függőleges I-gerenda (oldalnézet): két csillanó perem, sötétebb gerinc, szegecsek."""
    w = x1 - x0
    c.rect(x0, 0, x1, h, K)
    c.rect(x0 + 4, -2, x0 + w * 0.28, h + 2, STEEL_L)
    c.rect(x0 + 4, -2, x0 + 9, h + 2, STEEL_H)
    c.rect(x0 + w * 0.28, -2, x1 - w * 0.28, h + 2, STEEL_D)
    c.rect(x1 - w * 0.28, -2, x1 - 4, h + 2, STEEL)
    c.rect(x0 + w * 0.28 - 2, -2, x0 + w * 0.28 + 2, h + 2, K)
    c.rect(x1 - w * 0.28 - 2, -2, x1 - w * 0.28 + 2, h + 2, K)
    for y in range(24, h, 64):
        c.rivet(x0 + w * 0.15, y, 5)
        c.rivet(x1 - w * 0.15, y, 5)


def shaft(w=520, h=320, seed=81):
    """Függőlegesen ismételhető tartóakna-szakasz: két I-oszlop, X-merevítés, vízszintes heveder, csőköteg."""
    c = Canvas(w, h, seed)
    cw = 74
    # X-merevítés (vastag laposvas körvonallal) – a két oszlop között
    for (xa, ya, xb, yb) in ((cw, 30, w - cw, h - 4), (w - cw, 30, cw, h - 4)):
        c.line([(xa, ya), (xb, yb)], K, 26)
        c.line([(xa, ya), (xb, yb)], STEEL_D, 16)
        c.line([(xa, ya - 4), (xb, yb - 4)], STEEL, 6)
    c.ell(w / 2 - 22, (h + 26) / 2 - 22, w / 2 + 22, (h + 26) / 2 + 22, K)        # csomólemez a kereszteződésben
    c.ell(w / 2 - 16, (h + 26) / 2 - 16, w / 2 + 16, (h + 26) / 2 + 16, STEEL_L)
    c.rivet(w / 2, (h + 26) / 2, 6)
    # hidraulikus csőköteg középen (a fejrész hengereihez fut le)
    for px, col in ((w / 2 - 34, (58, 66, 72)), (w / 2 + 34, (58, 66, 72))):
        c.rect(px - 11, 0, px + 11, h, K)
        c.rect(px - 7, 0, px + 7, h, col)
        c.rect(px - 7, 0, px - 3, h, STEEL_H)
    for y in (h * 0.25, h * 0.75):
        c.plate(w / 2 - 56, y - 9, w / 2 + 56, y + 9, ow=4, lit=0.2, shade=0.25)
    # vízszintes heveder a szakasz tetején
    c.plate(cw - 6, 0, w - cw + 6, 30, ow=5, lit=0.06, shade=0.06)
    for x in range(cw + 20, w - cw - 10, 46):
        c.rivet(x, 15, 5)
    ibeam_v(c, 0, cw, h)
    ibeam_v(c, w - cw, w, h)
    return c.finish(seed, grime=0.2, vgrad=0)  # ismételhető: nincs függőleges sötétedés


def ceiling(w=1100, h=130, seed=91):
    """Mennyezeti fő tartógerenda (vízszintes I-gerenda) könnyítő furatokkal."""
    c = Canvas(w, h, seed)
    c.rect(0, 0, w, h, K)
    c.rect(0, 0, w, 26, STEEL)                              # felső perem
    c.rect(0, 22, w, 26, STEEL_D)
    c.rect(0, 30, w, h - 34, STEEL_D)                       # gerinc
    c.rect(0, 30, w, 36, STEEL)
    c.rect(0, h - 30, w, h - 4, STEEL_L)                    # alsó perem (alulról megvilágítva)
    c.rect(0, h - 30, w, h - 25, STEEL_H)
    for x in range(70, w - 40, 140):                        # könnyítő furatok + merevítő bordák
        c.ell(x - 26, 44, x + 26, h - 44, K)
        c.ell(x - 20, 50, x + 20, h - 50, (12, 15, 16))
        c.rect(x + 66, 30, x + 74, h - 30, K)
        c.rect(x + 68, 30, x + 72, h - 30, STEEL)
    for x in range(20, w, 40):
        c.rivet(x, 13, 4.5)
        c.rivet(x + 20, h - 16, 4.5)
    return c.finish(seed, grime=0.2)


def mount_base(w=600, h=70, seed=97):
    """Talpperem: az akna csavarozott csatlakozása a kapu fejrészéhez."""
    c = Canvas(w, h, seed)
    c.poly([(40, 0), (w - 40, 0), (w, h), (0, h)], K)
    c.poly([(46, 6), (w - 46, 6), (w - 8, h - 6), (8, h - 6)], STEEL)
    c.poly([(46, 6), (w - 46, 6), (w - 52, 16), (52, 16)], STEEL_H)
    c.rect(8, h - 18, w - 8, h - 6, STEEL_D)
    for x in range(70, w - 60, 52):
        c.ell(x - 8, 26, x + 8, 42, K)                      # hatlapfejű csavarok
        c.ell(x - 5, 29, x + 5, 39, STEEL_L)
    return c.finish(seed, grime=0.18)


PARTS = {
    'gate_shaft.png': shaft,
    'gate_ceiling.png': ceiling,
    'gate_mount_base.png': mount_base,
    'gate_pillar.png': pillar,
    'gate_header.png': header,
    'gate_sill.png': sill,
    'gate_wing_top.png': lambda: wing(True, seed=41),
    'gate_wing_bot.png': lambda: wing(False, seed=43),
    'gate_cylinder.png': cylinder,
    'gate_lever_base.png': lever_base,
    'gate_lever_rod.png': lever_rod,
}


def main():
    for fn, f in PARTS.items():
        im = f()
        im.save(os.path.join(OUT, fn), optimize=True)
        print(fn, im.size)


if __name__ == '__main__':
    main()
