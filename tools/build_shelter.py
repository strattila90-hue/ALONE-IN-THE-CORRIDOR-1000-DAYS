"""v29.1: a menedék belseje – a tulajdonos képeiből (sötét = áll az aggregátor, világos = megy).

Az angol feliratokat a tábla saját árnyalatával kitöltjük (normalizált elmosás a betűk alól),
és a helyükre a játék saját HollowMary betűjével magyar szöveg kerül. A kimenet determinisztikus.

    python3 tools/build_shelter.py      → assets/concept/shelter_dark.jpg, shelter_lit.jpg
    (utána: python3 tools/build_assets.py, a BG csoport 'shelter_dark' / 'shelter_lit' elemei)
"""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SRC = os.path.join(ROOT, 'assets', 'concept')
FONT = os.path.join(ROOT, 'assets', 'fonts', 'hollowmary-display.ttf')

# A forrásképek közös kivágása (a terem kerete + az alsó táblák), forráspixelben
CROP = (90, 230, 2630, 1370)

# (szöveg-téglalap a forrásképen, magyar szöveg sorokra bontva, szövegszín: 'dark' a narancs táblákon, 'light' a ládákon)
LABELS = [
    ((282, 1066, 538, 1142), ['HÚS-', 'GENERÁTOR'], 'dark'),
    ((1350, 1078, 1652, 1156), ['DÍZEL', 'AGGREGÁTOR'], 'dark'),
    ((1736, 1276, 1990, 1358), ['CSAPÓAJTÓ', 'LÉTRA LE'], 'dark'),
    ((2172, 1228, 2398, 1272), ['MUNKAPAD'], 'dark'),
    ((958, 600, 1098, 676), ['BIO-', 'ISZAP'], 'dark'),
    ((1164, 616, 1302, 692), ['METÁN'], 'dark'),
    ((792, 778, 902, 852), ['DARÁ-', 'LÓ'], 'dark'),
    ((1828, 690, 1962, 770), ['VÍZ'], 'dark'),
    ((2302, 606, 2386, 692), ['ÉLJ', 'TÚL'], 'dark'),
    ((2226, 1166, 2318, 1212), ['ALKATR.'], 'light'),
    ((2390, 1166, 2516, 1212), ['KÉSZLET'], 'light'),
]


def scrub(arr, box, mode):
    """A betűpixeleket a környező tábla elmosott színével pótolja (normalizált konvolúció)."""
    x0, y0, x1, y1 = box
    pad = 14
    X0, Y0, X1, Y1 = max(0, x0 - pad), max(0, y0 - pad), min(arr.shape[1], x1 + pad), min(arr.shape[0], y1 + pad)
    reg = arr[Y0:Y1, X0:X1].astype(np.float32)
    lum = reg.mean(axis=2)
    inner = np.zeros(lum.shape, bool)
    inner[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0] = True
    base = np.median(lum[inner])
    text = inner & ((lum < base * 0.72) if mode == 'dark' else (lum > base * 1.25))
    # 2 px-es tágítás: a betűk szélének elmosódott pixelei is menjenek
    t = Image.fromarray((text * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))
    text = np.array(t) > 0
    keep = (~text).astype(np.float32)
    num = np.zeros_like(reg)
    # háromszoros dobozátlag (≈ Gauss-elmosás) numpy-ban
    def blur(a, r=9, n=3):
        for _ in range(n):
            a = np.cumsum(np.pad(a, ((r + 1, r), (0, 0)), mode='edge'), axis=0)
            a = (a[2 * r + 1:] - a[:-2 * r - 1]) / (2 * r + 1)
            a = np.cumsum(np.pad(a, ((0, 0), (r + 1, r)), mode='edge'), axis=1)
            a = (a[:, 2 * r + 1:] - a[:, :-2 * r - 1]) / (2 * r + 1)
        return a
    wsum = blur(keep)
    for c in range(3):
        num[..., c] = blur(reg[..., c] * keep)
    fill = num / np.maximum(wsum, 1e-3)[..., None]
    out = np.where(text[..., None], fill, reg)
    # a régi szöveg színe (a felirathoz): a betűpixelek sötét / világos tizede
    tc = reg[text].reshape(-1, 3)
    if len(tc):
        tl = tc.mean(axis=1)
        sel = tc[tl <= np.percentile(tl, 25)] if mode == 'dark' else tc[tl >= np.percentile(tl, 75)]
        ink = tuple(int(v) for v in sel.mean(axis=0))
    else:
        ink = (30, 20, 12) if mode == 'dark' else (150, 150, 140)
    arr[Y0:Y1, X0:X1] = np.clip(out, 0, 255).astype(np.uint8)
    return ink


def write(img, box, lines, ink):
    x0, y0, x1, y1 = box
    d = ImageDraw.Draw(img)
    bw, bh = x1 - x0, y1 - y0
    size = int(bh / len(lines) * 0.86)
    while size > 8:
        f = ImageFont.truetype(FONT, size)
        ws = [d.textbbox((0, 0), ln, font=f) for ln in lines]
        lh = max(b[3] - b[1] for b in ws)
        tot = lh * len(lines) + (len(lines) - 1) * size * 0.18
        if max(b[2] - b[0] for b in ws) <= bw * 0.96 and tot <= bh * 0.98:
            break
        size -= 1
    y = y0 + (bh - tot) / 2
    for ln, b in zip(lines, ws):
        x = x0 + (bw - (b[2] - b[0])) / 2 - b[0]
        d.text((x, y - b[1]), ln, font=f, fill=ink)
        y += lh + size * 0.18


def build(src_name, out_name):
    img = Image.open(os.path.join(SRC, src_name)).convert('RGB')
    arr = np.array(img)
    inks = [scrub(arr, box, mode) for box, _, mode in LABELS]
    img = Image.fromarray(arr)
    for (box, lines, _), ink in zip(LABELS, inks):
        write(img, box, lines, ink)
    img = img.crop(CROP)
    img.save(os.path.join(SRC, out_name), quality=92, subsampling=0)
    return img.size


def main():
    for s, o in (('shelter_src_dark.jpg', 'shelter_dark.jpg'), ('shelter_src_lit.jpg', 'shelter_lit.jpg')):
        print(o, build(s, o))


if __name__ == '__main__':
    main()
