#!/usr/bin/env python3
"""Képfeldolgozó lánc: a koncepcióképekből (assets/concept) WebP-atlaszok és manifest
(assets/game), majd beágyazás az index.html HD-ASSETS jelölői közé.

Futtatás: python3 tools/build_assets.py
Minden kézi beállítás (vágás, törlés, pontok, célmagasság) a tools/asset_config.py-ban van.
"""
import base64
import io
import json
import os
import re
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DIR = os.path.join(ROOT, 'assets', 'concept')
OUT_DIR = os.path.join(ROOT, 'assets', 'game')
INDEX = os.path.join(ROOT, 'index.html')
SIZE_LIMIT = 6_000_000
MARK_BEGIN = '/*HD-ASSETS-BEGIN*/'
MARK_END = '/*HD-ASSETS-END*/'

# ----------------------------------------------------------------------------- alapműveletek


def label(mask, conn=8):
    """Összefüggő komponensek címkézése (sorfutamos union-find, scipy nélkül).
    Visszaad: (címketömb int32, 0 = háttér; komponensszám)."""
    mask = np.asarray(mask, bool)
    H, W = mask.shape
    pad = np.zeros((H, W + 2), np.int8)
    pad[:, 1:-1] = mask
    d = np.diff(pad, axis=1)
    ys, S = np.nonzero(d == 1)
    _, E = np.nonzero(d == -1)          # kizáró vég; sorfolytonos, így párban áll
    n = len(S)
    lab = np.zeros((H, W), np.int32)
    if n == 0:
        return lab, 0
    parent = list(range(n))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    rs = np.searchsorted(ys, np.arange(H + 1)).tolist()
    Sl, El = S.tolist(), E.tolist()
    ext = 1 if conn == 8 else 0
    for y in range(1, H):
        i, a1 = rs[y - 1], rs[y]
        j, b1 = rs[y], rs[y + 1]
        while i < a1 and j < b1:
            if Sl[j] < El[i] + ext and Sl[i] < El[j] + ext:
                ri, rj = find(i), find(j)
                if ri != rj:
                    parent[max(ri, rj)] = min(ri, rj)
            if El[i] < El[j]:
                i += 1
            else:
                j += 1
    roots = np.array([find(i) for i in range(n)])
    uniq, ids = np.unique(roots, return_inverse=True)
    ids = ids.astype(np.int32) + 1
    L = E - S
    run = np.repeat(np.arange(n), L)
    offs = np.arange(L.sum()) - np.repeat(np.cumsum(L) - L, L)
    flat = (ys * W + S)[run] + offs
    lab.ravel()[flat] = ids[run]
    return lab, len(uniq)


def dilate(mask, r):
    """Négyzetes (Csebisev) dilatáció r px-szel."""
    m = np.asarray(mask, bool)
    if r <= 0:
        return m.copy()
    out = m.copy()
    for _ in range(r):
        n = out.copy()
        n[1:, :] |= out[:-1, :]
        n[:-1, :] |= out[1:, :]
        n[:, 1:] |= out[:, :-1]
        n[:, :-1] |= out[:, 1:]
        n[1:, 1:] |= out[:-1, :-1]
        n[1:, :-1] |= out[:-1, 1:]
        n[:-1, 1:] |= out[1:, :-1]
        n[:-1, :-1] |= out[1:, 1:]
        out = n
    return out


def _box3(a):
    """3×3 átlag (a szélen ismételt pixelekkel)."""
    p = np.pad(a.astype(np.float32), 1, mode='edge')
    s = sum(p[dy:dy + a.shape[0], dx:dx + a.shape[1]] for dy in range(3) for dx in range(3))
    return s / 9.0


def bg_colors(rgb, tol=38):
    """A háttérszín(ek): a 4 sarok mediánja; sakktáblánál a szegély másik uralkodó színe is."""
    H, W, _ = rgb.shape
    k = max(2, min(H, W) // 64)
    corners = [rgb[:k, :k], rgb[:k, -k:], rgb[-k:, :k], rgb[-k:, -k:]]
    c1 = np.median(np.array([np.median(c.reshape(-1, 3), axis=0) for c in corners]), axis=0)
    border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]]).astype(np.int16)
    far = np.abs(border - c1).max(axis=1) > tol * 0.4
    cols = [c1]
    if 0.15 < far.mean() < 0.85:
        c2 = np.median(border[far], axis=0)
        spread = np.abs(border[far] - c2).max(axis=1)
        if np.median(spread) < tol * 0.6 and np.abs(c2 - c1).max() < 90:
            cols.append(c2)
    return [np.asarray(c, np.int16) for c in cols]


def fit_background(rgb, band=24):
    """A szegélysáv pixeleire illesztett másodfokú (x, y) felület, csatornánként."""
    H, W, _ = rgb.shape
    m = np.zeros((H, W), bool)
    m[:band] = m[-band:] = True
    m[:, :band] = m[:, -band:] = True
    ys, xs = np.nonzero(m)
    xn, yn = xs / W, ys / H

    def basis(x, y):
        return np.stack([np.ones_like(x), x, y, x * x, y * y, x * y, x ** 3, y ** 3, x * x * y, x * y * y], 1)
    A = basis(xn, yn)
    gy, gx = np.mgrid[0:H, 0:W]
    B = basis(gx.ravel() / W, gy.ravel() / H)
    out = np.zeros((H, W, 3), np.float32)
    for c in range(3):
        coef, *_ = np.linalg.lstsq(A, rgb[ys, xs, c].astype(np.float64), rcond=None)
        out[..., c] = (B @ coef).reshape(H, W)
    return np.clip(out, 0, 255).astype(np.int16)


def remove_background(img, tol=38, regrow=None, colors=None, soften=True, holes=600, hole_tol=0.6,
                      matte=None, close_r=5, ow=3, dark_zones=None, dark_thr=12):
    """Élről indított flood-fill a háttérszínre (a 4 sarok mediánja; sakktáblánál két szín),
    `tol` tűréssel (csatornánkénti max. eltérés), 1 px alfa-puhítással.
    Sötét háttéren a kitöltés a rajz sötét körvonalát is elvinné, ezért a rajzot
    `regrow` px-szel (alapból 2) visszanöveli; világos háttéren a szegélysáv
    színét a háttérszín levonásával tisztítja (fehér udvar nélkül). A legalább `holes`
    px-es zárt háttérzsebeket (tol*hole_tol tűréssel) is kiveszi."""
    rgb = np.asarray(img.convert('RGB')).astype(np.int16)
    H, W, _ = rgb.shape
    if isinstance(colors, str) and colors == 'fit':
        # színátmenetes (vignettás) háttér: a szegélysávra illesztett másodfokú felület
        model = fit_background(rgb)
        dist = np.abs(rgb - model).max(axis=2)
        cols = [np.median(model.reshape(-1, 3), axis=0).astype(np.int16)]
    else:
        cols = colors if colors is not None else bg_colors(rgb, tol)
        cols = [np.asarray(c, np.int16) for c in cols]
        dist = np.min([np.abs(rgb - c).max(axis=2) for c in cols], axis=0)
    if dark_zones:
        # v28.4: a háttérnél is sötétebb, szinte fekete padlóárnyék (ellipszis a lábak alatt) a megadott
        # sávokban háttérnek számít; a lábfej fekete körvonalát a visszanövesztés (ow) adja vissza
        dz = erase_mask((W, H), dark_zones)
        dist = np.where(dz & (rgb.max(axis=2) <= dark_thr), 0, dist)
    like = dist <= tol
    lab, _ = label(like, conn=4)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    edge = edge[edge > 0]
    bg = np.isin(lab, edge)
    if holes:
        # zárt háttérzsebek (lábak, szárnyak között): szigorúbb tűréssel, nagy területtel
        hl, hn = label((dist <= tol * hole_tol) & ~bg, conn=4)
        if hn:
            ar = np.bincount(hl.ravel(), minlength=hn + 1)
            ar[0] = 0
            bg |= np.isin(hl, np.nonzero(ar >= holes)[0])
    fg = ~bg
    lum = float(np.mean([c.mean() for c in cols]))
    out = rgb.astype(np.float32)
    if matte == 'close' and lum < 110:
        # v25: zárt sziluett sötét háttéren. A biztosan rajz pixeleit (dist > tol) close_r px-es
        # lezárással egybefogja, a körbezárt üregeket kitölti (a test sötét repedései, árnyékai így
        # nem lyukadnak ki és nem foszlanak szét), majd csak a nagy, tisztán háttérszínű zsebeket
        # (lábak, szárnyak közt) nyitja meg újra, végül ow px-szel visszanöveli a fekete körvonalat.
        sure = dist > tol
        cl = ~dilate(~dilate(sure, close_r), close_r)
        lab2, _ = label(~cl, conn=4)
        e2 = np.unique(np.concatenate([lab2[0], lab2[-1], lab2[:, 0], lab2[:, -1]]))
        sil = cl | ((lab2 > 0) & ~np.isin(lab2, e2[e2 > 0]))
        if holes:
            pocket = (dist <= tol * hole_tol) & sil
            hl, hn = label(pocket, conn=4)
            if hn:
                ar = np.bincount(hl.ravel(), minlength=hn + 1)
                ar[0] = 0
                big = np.isin(hl, np.nonzero(ar >= holes)[0])
                sil &= ~(~dilate(~big, ow))
        fg = dilate(sil, ow) & ~(bg & ~dilate(sil, ow))
        a = fg.astype(np.float32)
    elif lum < 110:
        r = 2 if regrow is None else regrow
        if r:
            fg = dilate(fg, r)
        a = fg.astype(np.float32)
    else:
        a = fg.astype(np.float32)
        band = fg & dilate(bg, 2)
        if band.any():
            c = np.mean(cols, axis=0).astype(np.float32)
            est = np.clip(dist.astype(np.float32) / (tol * 2.5), 0.0, 1.0)
            a = np.where(band, est, a)
            safe = np.maximum(a, 0.05)[..., None]
            unmix = (out - (1 - a[..., None]) * c) / safe
            out = np.where(band[..., None], np.clip(unmix, 0, 255), out)
    if soften:
        a = np.minimum(a, _box3(a))
    A = np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8)
    res = np.dstack([np.clip(out, 0, 255).astype(np.uint8), A])
    return Image.fromarray(res, 'RGBA')


def strip_labels(img, boxes, fill=False):
    """A dobozok (x0, y0, x1, y1; kizáró jobb/alsó él) átlátszóvá tétele. fill=True esetén a
    lyukat a szomszédos pixelekből tölti ki (ismételt MedianFilter(9) a lyukon)."""
    img = img.convert('RGBA')
    arr = np.array(img)
    hole = np.zeros(arr.shape[:2], bool)
    for b in boxes:
        x0, y0, x1, y1 = [int(v) for v in b[:4]]
        hole[max(0, y0):max(0, y1), max(0, x0):max(0, x1)] = True
    if fill:
        return Image.fromarray(_fill_holes(arr, hole), 'RGBA')
    arr[hole] = 0
    return Image.fromarray(arr, 'RGBA')


def erase_mask(size, shapes):
    """Törlőmaszk téglalapokból [x0,y0,x1,y1] és sokszögekből {'poly': [[x,y],...]}."""
    m = Image.new('L', size, 0)
    d = ImageDraw.Draw(m)
    for s in shapes:
        if isinstance(s, dict):
            d.polygon([tuple(p) for p in s['poly']], fill=255)
        else:
            x0, y0, x1, y1 = s
            d.rectangle([x0, y0, x1 - 1, y1 - 1], fill=255)
    return np.asarray(m) > 0


def apply_erase(img, shapes, fill=False):
    """Mint a strip_labels, de sokszöget ({'poly': [[x, y], ...]}) is elfogad."""
    if not shapes:
        return img
    arr = np.array(img.convert('RGBA'))
    hole = erase_mask(img.size, shapes)
    if fill:
        return Image.fromarray(_fill_holes(arr, hole), 'RGBA')
    arr[hole] = 0
    return Image.fromarray(arr, 'RGBA')


def _fill_holes(arr, hole, k=9):
    """Lyukkitöltés kívülről befelé: minden körben a lyuk szélső pixelei a k×k ablak
    ismert pixeleinek mediánját kapják (a MedianFilter(k) csak ismert pixelekre)."""
    arr = arr.copy()
    known = ~hole
    arr[hole] = 0
    H, W = known.shape
    r = k // 2
    pa = np.pad(arr.astype(np.float32), ((r, r), (r, r), (0, 0)))
    for _ in range(max(H, W)):
        grow = dilate(known, 1) & ~known
        if not grow.any():
            break
        ys, xs = np.nonzero(grow)
        pk = np.pad(known, r)
        vals = np.full((k * k, len(ys), 4), np.nan, np.float32)
        n = 0
        for dy in range(k):
            for dx in range(k):
                ok = pk[ys + dy, xs + dx]
                v = pa[ys + dy, xs + dx]
                v[~ok] = np.nan
                vals[n] = v
                n += 1
        med = np.nanmedian(vals, axis=0)
        arr[ys, xs] = np.clip(med + 0.5, 0, 255).astype(np.uint8)
        pa[ys + r, xs + r] = arr[ys, xs]
        known[ys, xs] = True
    return arr


def _grow_labels(lab, r):
    """A nem nulla címkéket r lépésben a szomszédos nullákra terjeszti (Csebisev)."""
    g = lab.copy()
    for _ in range(r):
        p = np.pad(g, 1)
        best = g.copy()
        for dy in range(3):
            for dx in range(3):
                nb = p[dy:dy + g.shape[0], dx:dx + g.shape[1]]
                best = np.where(best == 0, nb, best)
        g = best
    return g


def components(img, min_area=2500, merge_dist=6, alpha_min=1):
    """split_sheet magja: [(bbox, mask)] csoportok sorrendben."""
    a = np.asarray(img.getchannel('A')) >= alpha_min
    lab, n = label(a, conn=8)
    if n == 0:
        return []
    area = np.bincount(lab.ravel(), minlength=n + 1)
    big = np.nonzero(area >= min_area)[0]
    big = big[big > 0]
    if len(big) == 0:
        return []
    bigmap = np.where(np.isin(lab, big), lab, 0)
    grown = _grow_labels(bigmap, merge_dist)
    owner = {int(b): int(b) for b in big}
    for s in range(1, n + 1):
        if s in owner:
            continue
        hits = grown[lab == s]
        hits = hits[hits > 0]
        if len(hits):
            owner[s] = int(np.bincount(hits).argmax())
    group = np.zeros(n + 1, np.int32)
    for s, b in owner.items():
        group[s] = b
    gmap = group[lab]
    res = []
    for b in big:
        m = gmap == b
        ys, xs = np.nonzero(m)
        res.append(((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1), m))
    # sorok szerint, majd balról jobbra
    res.sort(key=lambda r: (r[0][1] + r[0][3]) / 2)
    rows = []
    for r in res:
        cy = (r[0][1] + r[0][3]) / 2
        if rows and rows[-1]['top'] <= cy <= rows[-1]['bot']:
            rows[-1]['items'].append(r)
            rows[-1]['bot'] = max(rows[-1]['bot'], r[0][3])
        else:
            rows.append({'top': r[0][1], 'bot': r[0][3], 'items': [r]})
    out = []
    for row in rows:
        out.extend(sorted(row['items'], key=lambda r: r[0][0]))
    return out


def split_sheet(img, min_area=2500, merge_dist=6):
    """Összefüggő komponensek balról jobbra, sorok szerint rendezve; a közeli
    (< merge_dist px) kis darabokat a nagyhoz vonja. Kockánként kivágott RGBA képek."""
    img = img.convert('RGBA')
    arr = np.asarray(img)
    frames = []
    for (x0, y0, x1, y1), m in components(img, min_area, merge_dist):
        sub = arr[y0:y1, x0:x1].copy()
        sub[~m[y0:y1, x0:x1]] = 0
        frames.append(Image.fromarray(sub, 'RGBA'))
    return frames


def trim(img):
    """Átlátszó szél levágása; visszaadja (kép, (x0, y0))."""
    bb = img.getchannel('A').getbbox()
    if not bb:
        return img, (0, 0)
    return img.crop(bb), (bb[0], bb[1])


def _resize(img, w, h):
    w, h = max(1, int(round(w))), max(1, int(round(h)))
    return img.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')


def _anchor_x(img):
    """A talp vízszintes helye: a legalsó 22% átlátszatlan pixeleinek súlypontja."""
    a = np.asarray(img.getchannel('A')).astype(np.float32)
    h = a.shape[0]
    part = a[int(h * 0.78):]
    if part.sum() < 1:
        part = a
    xs = np.arange(a.shape[1], dtype=np.float32)
    return float((part.sum(axis=0) * xs).sum() / part.sum())


def normalize_ex(frames, height, anchors=None, ref='median'):
    """normalize + transzformációk: (képek, info). Az info a közös méretet, a talppontot
    és kockánként a forrás→kimenet leképezést (x0, y0, s, dx, dy) adja:
    kimenet = (forrás - (x0, y0)) * s + (dx, dy), ahol (x0, y0) a trimmelt kép bal felső sarka
    a bemeneti kocka koordinátáiban."""
    tr = [trim(f.convert('RGBA')) for f in frames]
    hs = [t.size[1] for t, _ in tr]
    base = float(np.median(hs)) if ref == 'median' else float(max(hs))
    s = height / base
    axs = []
    for i, (t, off) in enumerate(tr):
        if anchors and anchors[i] is not None:
            axs.append(anchors[i] - off[0])
        else:
            axs.append(_anchor_x(t))
    left = max(ax * s for ax in axs)
    right = max((t.size[0] - ax) * s for (t, _), ax in zip(tr, axs))
    W = int(np.ceil(left + right)) + 2
    H = int(np.ceil(max(h * s for h in hs)))
    L = int(np.ceil(left)) + 1
    out, info = [], []
    for (t, off), ax in zip(tr, axs):
        tw, th = t.size[0] * s, t.size[1] * s
        r = _resize(t, tw, th)
        dx = int(round(L - ax * s))
        dy = H - r.size[1]
        c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        c.alpha_composite(r, (dx, dy))
        out.append(c)
        info.append({'x0': off[0], 'y0': off[1], 's': r.size[0] / t.size[0], 'sy': r.size[1] / t.size[1], 'dx': dx, 'dy': dy})
    return out, {'w': W, 'h': H, 'foot': [L, H], 'frames': info}


def _frame_anchor(im, fs):
    """v29.10: a kocka igazító pontja (x a kivágás koordinátáiban). `anchor`: kézi forrás-x; 'bone' = a legbaloldalibb
    világos, telítetlen (csont-páncél) oszlop, vagyis a koponya eleje (+ `anchor_off`, hogy a talppont a test közepe táján legyen) – így a kúszó kockák nem ugrálnak egymáshoz képest."""
    a = fs.get('anchor')
    if a is None:
        return None
    z = fs.get('zoom', 1)
    if a != 'bone':
        return (a - fs['region'][0]) * z + fs.get('anchor_off', 0)
    arr = np.asarray(im).astype(np.float32)
    c = arr[..., :3]
    mx, mn = c.max(axis=2), c.min(axis=2)
    bone = (arr[..., 3] > 200) & (mx > 120) & ((mx - mn) / np.maximum(mx, 1) < 0.25)
    cols = np.nonzero(bone.sum(axis=0) >= max(4, im.size[1] * 0.04))[0]
    return float(cols[0]) + fs.get('anchor_off', 0) if len(cols) else None


def normalize(frames, height):
    """Közös talppontra és a megadott magasságra (a kockák mediánmagassága lesz `height`)
    igazított, azonos méretű kockák."""
    return normalize_ex(frames, height)[0]


def map_point(p, fi):
    return [round((p[0] - fi['x0']) * fi['s'] + fi['dx'], 1), round((p[1] - fi['y0']) * fi['sy'] + fi['dy'], 1)]


# ----------------------------------------------------------------------------- forrásfeldolgozás


def load_src(name, src_dir=SRC_DIR):
    return Image.open(os.path.join(src_dir, name)).convert('RGB')


def cut(src_img, spec):
    """Egy kivágás: régió → háttér le → törlés → (opcionálisan) csak a fő komponens.
    Visszaad: (RGBA kép a régió koordinátáiban, régió bal felső sarka)."""
    region = spec.get('region') or (0, 0) + src_img.size
    x0, y0 = region[0], region[1]
    im = src_img.crop(tuple(region))
    pre = spec.get('pre_erase')
    if pre:
        # a háttérszínnel festjük ki a háttérmentesítés előtt (pl. címke a háttérben)
        rgb = np.array(im)
        m = erase_mask(im.size, _shift(pre, -x0, -y0))
        c = np.median(np.concatenate([rgb[:3].reshape(-1, 3), rgb[-3:].reshape(-1, 3)]), axis=0)
        rgb[m] = c.astype(np.uint8)
        im = Image.fromarray(rgb)
    if spec.get('opaque'):
        rgba = im.convert('RGBA')
    else:
        rgba = remove_background(im, tol=spec.get('tol', 38), regrow=spec.get('regrow'),
                                 colors=spec.get('bg'), holes=spec.get('holes', 600),
                                 hole_tol=spec.get('hole_tol', 0.6), matte=spec.get('matte'),
                                 close_r=spec.get('close_r', 5), ow=spec.get('ow', 3),
                                 dark_zones=_shift(spec['dark_zones'], -x0, -y0) if spec.get('dark_zones') else None,
                                 dark_thr=spec.get('dark_thr', 12))
    if spec.get('erase'):
        rgba = apply_erase(rgba, _shift(spec['erase'], -x0, -y0))
    if spec.get('fill'):
        rgba = apply_erase(rgba, _shift(spec['fill'], -x0, -y0), fill=True)
    if spec.get('decolor'):
        # világos, szürkés-bézs törmelék (kövek) törlése a megadott sávokban
        arr = np.array(rgba)
        c = arr[..., :3].astype(np.float32)
        mx, mn = c.max(axis=2), c.min(axis=2)
        stone = (mx > spec.get('decolor_lum', 95)) & ((mx - mn) / np.maximum(mx, 1) < spec.get('decolor_sat', 0.26))
        zone = erase_mask(rgba.size, _shift(spec['decolor'], -x0, -y0))
        arr[stone & zone] = 0
        rgba = Image.fromarray(arr, 'RGBA')
    if spec.get('unshadow'):
        # v25: világos hátterű rajz alatti padlóárnyék törlése: semleges szürke (alacsony telítettség,
        # közepes fényesség) pixelek a megadott sávban; utána a fő komponens marad
        arr = np.array(rgba)
        c = arr[..., :3].astype(np.float32)
        mx, mn = c.max(axis=2), c.min(axis=2)
        grey = (mx > spec.get('shadow_lo', 95)) & (mx < spec.get('shadow_hi', 236)) & ((mx - mn) / np.maximum(mx, 1) < spec.get('shadow_sat', 0.075))
        zone = erase_mask(rgba.size, _shift(spec['unshadow'], -x0, -y0))
        cand = grey & zone
        if spec.get('shadow_touch'):
            # v28.4: csak a háttérrel érintkező szürke foltok árnyékok; a fekete körvonallal körbezárt
            # (ugyanolyan szürke) csont/karom megmarad. Lépésenként kifelé-befelé haladva bontjuk le.
            gone = arr[..., 3] == 0
            lab, n = label(cand, conn=4)
            for _ in range(3):
                touch = np.unique(lab[dilate(gone, 1) & cand])
                touch = touch[touch > 0]
                if not len(touch):
                    break
                m = np.isin(lab, touch)
                gone |= m
                cand &= ~m
                lab[m] = 0
            arr[gone & zone & grey] = 0
        else:
            arr[cand] = 0
        rgba = Image.fromarray(arr, 'RGBA')
    if spec.get('erase_fire'):
        # tűz/robbanás (narancs-sárga, telített) pixelek törlése a megadott sávokban, a környező
        # sötét füsttel/kővel együtt (2 px)
        arr = np.array(rgba)
        c = arr[..., :3].astype(np.int16)
        hot = (c[..., 0] > 140) & (c[..., 0] - c[..., 2] > 80) & (c[..., 1] > 50)
        zone = erase_mask(rgba.size, _shift(spec['erase_fire'], -x0, -y0))
        arr[dilate(hot & zone, 3) & zone] = 0
        rgba = Image.fromarray(arr, 'RGBA')
    if spec.get('clip'):
        # kézi körvonal: ami kívül esik, átlátszó (1 px puhítással)
        arr = np.array(rgba)
        m = erase_mask(rgba.size, _shift([{'poly': spec['clip']}], -x0, -y0))
        a = arr[..., 3].astype(np.float32) * m
        a = np.minimum(a, _box3(a))
        arr[..., 3] = a.astype(np.uint8)
        rgba = Image.fromarray(arr, 'RGBA')
    if spec.get('thin_zone'):
        # a megadott sávban a vékony (2r px-nél keskenyebb) darabok törlése, pl. gallyak a láb körül
        r = spec.get('thin_r', 2)
        arr = np.array(rgba)
        mask = arr[..., 3] > 0
        opened = dilate(~dilate(~mask, r), r + 1) & mask
        zone = erase_mask(rgba.size, _shift(spec['thin_zone'], -x0, -y0))
        arr[zone & ~opened] = 0
        rgba = Image.fromarray(arr, 'RGBA')
    if spec.get('open'):
        # vékony nyúlványok (címkék vezetővonalai, villámszálak) leválasztása: erózió → fő
        # komponens → visszanövesztés az eredeti alakon belül
        r = spec['open']
        arr = np.array(rgba)
        mask = arr[..., 3] > 0
        er = ~dilate(~mask, r)
        comps = components(Image.fromarray(np.dstack([arr[..., :3], er.astype(np.uint8) * 255]), 'RGBA'),
                           spec.get('min_area', 400), 2)
        if comps:
            keep = np.zeros_like(mask)
            for _, cm in comps:
                keep |= cm
            keep = dilate(keep, r + 1) & mask
            arr[~keep] = 0
            rgba = Image.fromarray(arr, 'RGBA')
    if spec.get('keep') in ('largest', 'all'):
        comps = components(rgba, spec.get('min_area', 400), spec.get('merge', 6))
        if comps:
            arr = np.array(rgba)
            if spec['keep'] == 'largest':
                m = max(comps, key=lambda c: c[1].sum())[1]
            else:
                m = np.zeros(arr.shape[:2], bool)
                for _, cm in comps:
                    m |= cm
            arr[~m] = 0
            rgba = Image.fromarray(arr, 'RGBA')
    if spec.get('dark_floor'):
        # v29.8: a talpak alatti fekete padlóárnyék (a háttérnél sötétebb sáv) törlése a megadott sávokban;
        # a talp fekete körvonalát az `outline` visszarajzolja
        # csak a kívülről (átlátszó részből) elérhető sötét foltokat: a lábak közti rés is kiürül, az árnyékolt páncél nem
        arr = np.array(rgba)
        dark = arr[..., :3].max(axis=2) < spec.get('dark_floor_thr', 14)
        zone = erase_mask(rgba.size, _shift(spec['dark_floor'], -x0, -y0))
        cand = dark & zone & (arr[..., 3] > 0)
        lab, n = label(cand, conn=4)
        for _ in range(4):
            touch = np.unique(lab[dilate(arr[..., 3] == 0, 1) & cand])
            touch = touch[touch > 0]
            if not len(touch):
                break
            m = np.isin(lab, touch)
            arr[m, 3] = 0
            cand &= ~m
            lab[m] = 0
        rgba = Image.fromarray(arr, 'RGBA')
        if spec.get('keep') in ('largest', 'all'):
            comps = components(rgba, spec.get('min_area', 400), spec.get('merge', 6))
            if comps:
                m = max(comps, key=lambda c: c[1].sum())[1]
                arr[~m] = 0
                rgba = Image.fromarray(arr, 'RGBA')
    if spec.get('defringe'):
        # v29.8: a világos háttérből maradt krémszínű szegély (a sziluett szélén n px-en belül a világos pixelek) le
        n = spec['defringe']
        arr = np.array(rgba)
        m = arr[..., 3] > 0
        band = dilate(~m, n) & m
        c = arr[..., :3]
        light = (c.min(axis=2) > spec.get('defringe_lum', 120)) & (c.max(axis=2) > 200)
        arr[band & light, 3] = 0
        rgba = Image.fromarray(arr, 'RGBA')
    if spec.get('outline'):
        # v29.8: vastag, sötét körvonal a sziluett köré (a sötét hátterű rajzok széle beleolvadt a háttérbe)
        r, col = spec['outline']
        arr = np.pad(np.array(rgba), ((r, r), (r, r), (0, 0)))
        m = arr[..., 3] >= 250                              # az élsimított szél is a körvonal része lesz
        ring = dilate(m, r) & ~m
        arr[ring, 0], arr[ring, 1], arr[ring, 2] = col
        arr[ring, 3] = 255
        edge = ring & ~dilate(m, r - 1)                     # a legkülső sor félig áttetsző (élsimítás)
        arr[edge, 3] = 150
        rgba = Image.fromarray(arr, 'RGBA')
        x0, y0 = x0 - r, y0 - r
    if spec.get('unflip'):
        # feliratok, amelyek a tükrözés után is olvashatók maradjanak: előre tükrözzük őket
        for b in _shift(spec['unflip'], -x0, -y0):
            box = tuple(int(v) for v in b)
            rgba.paste(rgba.crop(box).transpose(Image.FLIP_LEFT_RIGHT), box[:2])
    if spec.get('flip'):
        # tükrözés (pl. balra néző torony); pontot ilyen elemhez nem adunk meg
        rgba = rgba.transpose(Image.FLIP_LEFT_RIGHT)
    if spec.get('zoom'):
        z = spec['zoom']          # kockánkénti méretarány (pontot ilyen kockához nem adunk meg)
        rgba = _resize(rgba, rgba.size[0] * z, rgba.size[1] * z)
    return rgba, (x0, y0)


def _shift(shapes, dx, dy):
    out = []
    for s in shapes:
        if isinstance(s, dict):
            out.append({'poly': [[p[0] + dx, p[1] + dy] for p in s['poly']]})
        else:
            out.append((s[0] + dx, s[1] + dy, s[2] + dx, s[3] + dy))
    return out


def sheet_frames(src_img, spec):
    """Animációs lap kockái: [(kép, (ox, oy))], ahol (ox, oy) a kocka bal felső sarka a forrásban.
    Alapból split_sheet szerint; `cells` megadásakor minden (min_area feletti) komponens ahhoz a
    durva cellához kerül, amelyben a súlypontja van (a cellák átfedhetnek, az első nyer)."""
    rgba, (x0, y0) = cut(src_img, dict(spec, keep=None, flip=False))
    arr = np.asarray(rgba)
    if spec.get('clips'):
        # összeérő kockák: kemény vágás téglalappal vagy sokszöggel, majd a fő komponens(csoport)
        res = []
        for k, shape in enumerate(spec['clips']):
            m = erase_mask(rgba.size, _shift([shape], -x0, -y0))
            sub = arr.copy()
            sub[~m] = 0
            comps = components(Image.fromarray(sub, 'RGBA'), spec.get('min_area', 3000), spec.get('merge', 6))
            if not comps:
                raise ValueError('%s: üres vágás %d' % (spec.get('src'), k))
            (bx0, by0, bx1, by1), cm = max(comps, key=lambda c: c[1].sum())
            piece = sub[by0:by1, bx0:bx1].copy()
            piece[~cm[by0:by1, bx0:bx1]] = 0
            res.append((Image.fromarray(piece, 'RGBA'), (x0 + bx0, y0 + by0)))
        return res
    if spec.get('cells'):
        a = arr[..., 3] > 0
        lab, n = label(a, conn=8)
        area = np.bincount(lab.ravel(), minlength=n + 1)
        ys, xs = np.nonzero(lab)
        ll = lab[ys, xs]
        cx = np.bincount(ll, xs, n + 1) / np.maximum(area, 1)
        cy = np.bincount(ll, ys, n + 1) / np.maximum(area, 1)
        owner = np.zeros(n + 1, np.int32)
        for c in range(1, n + 1):
            if area[c] < spec.get('min_area', 150):
                continue
            for k, (a0, b0, a1, b1) in enumerate(spec['cells']):
                if a0 - x0 <= cx[c] < a1 - x0 and b0 - y0 <= cy[c] < b1 - y0:
                    owner[c] = k + 1
                    break
        own = owner[lab]
        # v28.4: két szomszédos kocka összeér (pl. köpéscseppek, porfelhő) → egyetlen folt lenne, amely
        # a súlypontja szerint az egyik cellába kerül, a másik üres marad. Ha egy folt legalább két cellán
        # jelentős (≥ split_share) arányban osztozik, pixelenként a celláik szerint kettévágjuk.
        share = spec.get('split_share', 0.2)
        cellm = np.zeros(a.shape, np.int32)
        for k in range(len(spec['cells']) - 1, -1, -1):
            a0, b0, a1, b1 = spec['cells'][k]
            cellm[max(0, b0 - y0):max(0, b1 - y0), max(0, a0 - x0):max(0, a1 - x0)] = k + 1
        big = np.nonzero(area >= 4000)[0]
        for c in big:
            if c == 0:
                continue
            pix = lab == c
            cnt = np.bincount(cellm[pix], minlength=len(spec['cells']) + 1)[1:]
            if (cnt >= share * area[c]).sum() >= 2:
                own = np.where(pix, cellm, own)
        res = []
        for k in range(len(spec['cells'])):
            m = own == k + 1
            if not m.any():
                raise ValueError('%s: üres cella %d' % (spec.get('src'), k))
            yy, xx = np.nonzero(m)
            bx0, by0, bx1, by1 = xx.min(), yy.min(), xx.max() + 1, yy.max() + 1
            sub = arr[by0:by1, bx0:bx1].copy()
            sub[~m[by0:by1, bx0:bx1]] = 0
            res.append((Image.fromarray(sub, 'RGBA'), (x0 + int(bx0), y0 + int(by0))))
        return res
    res = []
    for (bx0, by0, bx1, by1), m in components(rgba, spec.get('min_area', 2500), spec.get('merge', 6)):
        sub = arr[by0:by1, bx0:bx1].copy()
        sub[~m[by0:by1, bx0:bx1]] = 0
        res.append((Image.fromarray(sub, 'RGBA'), (x0 + bx0, y0 + by0)))
    return res


# ----------------------------------------------------------------------------- atlasz


class Packer:
    """Egyszerű polcos csomagoló, több atlaszlappal."""

    def __init__(self, size=2048, pad=2):
        self.size, self.pad = size, pad
        self.items = []

    def add(self, img):
        self.items.append(img)
        return len(self.items) - 1

    def pack(self):
        order = sorted(range(len(self.items)), key=lambda i: -self.items[i].size[1])
        pages, rects = [], [None] * len(self.items)
        cur = None
        for i in order:
            w, h = self.items[i].size
            w2, h2 = w + self.pad * 2, h + self.pad * 2
            if w2 > self.size or h2 > self.size:
                raise ValueError('túl nagy kép az atlaszhoz: %dx%d' % (w, h))
            if cur is None or (cur['x'] + w2 > self.size and cur['y'] + cur['rowh'] + h2 > self.size) or \
                    (cur['x'] + w2 <= self.size and cur['y'] + h2 > self.size):
                cur = {'x': 0, 'y': 0, 'rowh': 0, 'place': []}
                pages.append(cur)
            if cur['x'] + w2 > self.size:
                cur['y'] += cur['rowh']
                cur['x'], cur['rowh'] = 0, 0
            cur['place'].append((i, cur['x'] + self.pad, cur['y'] + self.pad))
            rects[i] = (len(pages) - 1, cur['x'] + self.pad, cur['y'] + self.pad, w, h)
            cur['x'] += w2
            cur['rowh'] = max(cur['rowh'], h2)
        imgs = []
        for p in pages:
            W = self.size
            H = max(y + self.items[i].size[1] + self.pad for i, x, y in p['place'])
            H = (H + 3) // 4 * 4
            atl = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            for i, x, y in p['place']:
                atl.paste(self.items[i], (x, y))
            imgs.append(atl)
        return imgs, rects


def encode_webp(img, quality, alpha=True):
    buf = io.BytesIO()
    if alpha:
        img.save(buf, 'WEBP', quality=quality, method=6, alpha_quality=100)
    else:
        img.convert('RGB').save(buf, 'WEBP', quality=quality, method=6)
    return buf.getvalue()


# ----------------------------------------------------------------------------- build


def _sizes_from_index(index_path=INDEX):
    src = open(index_path, encoding='utf-8').read()
    m = re.search(r'const ENEMY_RADIUS = \{([^}]*)\}', src)
    return {k: int(v) for k, v in re.findall(r'(\w+): (\d+)', m.group(1))}


def build_all(cfg, out_dir=OUT_DIR, src_dir=SRC_DIR, preview=True, log=print):
    """Elkészíti az atlaszokat (out_dir/atlas_<i>.webp), a manifestet (out_dir/manifest.json)
    és a kontaktlapot (out_dir/_preview.png). Visszaadja a manifestet."""
    os.makedirs(out_dir, exist_ok=True)
    scale = cfg.get('scale', 1.0)
    q = cfg.get('quality', 80)
    packer = Packer(cfg.get('atlas_size', 2048))
    pending = []          # (manifest-hely beállító, packer index)
    previews = []         # (cím, [képek], pontok)
    cache = {}

    def src(name):
        if name not in cache:
            cache[name] = load_src(name, src_dir)
        return cache[name]

    def put(img):
        idx = packer.add(img)
        ref = [idx]
        pending.append(ref)
        return ref

    manifest = {'monsters': {}, 'hero': {}, 'weapons': {}, 'turrets': {}, 'traps': {},
                'wreck': {}, 'bg': {}, 'decor': [], 'gate': {}}
    radius = cfg.get('radius') or _sizes_from_index()

    # --- szörnyek
    for key, spec in cfg['monsters'].items():
        h = radius[key] * cfg.get('monster_mult', 7) * scale
        if spec['kind'] == 'sheet':
            fr = sheet_frames(src(spec['src']), spec)
            if spec.get('expect') and len(fr) != spec['expect']:
                raise ValueError('%s: %d kocka, várt %d' % (key, len(fr), spec['expect']))
            if spec.get('flip'):      # minden szörny balra (a roncs felé) néz
                fr = [(im.transpose(Image.FLIP_LEFT_RIGHT), off) for im, off in fr]
            order = [i for a in spec['anims'].values() for i in a]
            imgs, info = normalize_ex([fr[i][0] for i in order], h, ref=spec.get('ref', 'median'))
            refs = [put(im) for im in imgs]
            frames, k = {}, 0
            for anim, idxs in spec['anims'].items():
                frames[anim] = refs[k:k + len(idxs)]
                k += len(idxs)
            manifest['monsters'][key] = {'frames': frames, 'puppet': False, 'w': info['w'], 'h': info['h'],
                                         'foot': info['foot']}
            previews.append(('monster ' + key, imgs, [info['foot']]))
        elif spec['kind'] == 'frames':
            # v29.10: kockánként külön kivágás (több lapról, eltérő rajzmérettel: `zoom`), a `common` közös beállításokkal
            flat, anc = [], []
            for anim, items in spec['anims'].items():
                for it in items:
                    fs = dict(spec.get('common', {}), **it)
                    fs.setdefault('keep', 'largest')
                    flat.append(cut(src(fs['src']), fs)[0])
                    anc.append(_frame_anchor(flat[-1], fs))
            imgs, info = normalize_ex(flat, h, anchors=anc, ref=spec.get('ref', 'median'))
            refs = [put(im) for im in imgs]
            frames, k = {}, 0
            for anim, items in spec['anims'].items():
                frames[anim] = refs[k:k + len(items)]
                k += len(items)
            # hk: a doboz magassága a középső kocka magasságához képest (a magas ágaskodó kocka miatt nagyobb doboz);
            # a játék ennyivel nagyobbra rajzolja, így a kúszó test mérete a szokásos marad
            manifest['monsters'][key] = {'frames': frames, 'puppet': False, 'w': info['w'], 'h': info['h'],
                                         'foot': info['foot'], 'hk': round(info['h'] / h, 4)}
            previews.append(('monster ' + key, imgs, [info['foot']]))
        else:
            im, _ = cut(src(spec['src']), dict(spec, keep=spec.get('keep', 'largest')))
            imgs, info = normalize_ex([im], h)
            r = put(imgs[0])
            manifest['monsters'][key] = {'frames': {'walk': [r]}, 'puppet': True, 'w': info['w'],
                                         'h': info['h'], 'foot': info['foot']}
            previews.append(('monster ' + key + ' (báb)', imgs, [info['foot']]))
        log('szörny: %s' % key)

    # --- főhős
    hc = cfg['hero']
    sheet = hc['sheet']
    hs = src(sheet['src'])
    flat, names = [], []
    for anim, boxes in sheet['frames'].items():
        for i, b in enumerate(boxes):
            spec = dict(sheet.get('common', {}), **(b if isinstance(b, dict) else {'region': b}))
            spec.setdefault('keep', 'largest')
            im, off = cut(hs, spec)
            flat.append((im, off))
            names.append((anim, i))
    h = hc.get('height', 220) * scale
    imgs, info = normalize_ex([f[0] for f in flat], h, ref=sheet.get('ref', 'median'))
    refs = [put(im) for im in imgs]
    frames = {}
    for (anim, i), r in zip(names, refs):
        frames.setdefault(anim, []).append(r)
    fire_meta, pts = [], []
    for k, (anim, i) in enumerate(names):
        if anim != 'fire':
            continue
        meta = sheet['fire_meta'][i]
        fi = info['frames'][k]
        fi = dict(fi, x0=fi['x0'] + flat[k][1][0], y0=fi['y0'] + flat[k][1][1])
        fire_meta.append({'gunMask': [map_point(p, fi) for p in meta['gun']],
                          'shoulder': map_point(meta['shoulder'], fi)})
    shoulder = None
    if 'shoulder' in sheet:
        k = names.index(sheet['shoulder'][0])
        fi = info['frames'][k]
        fi = dict(fi, x0=fi['x0'] + flat[k][1][0], y0=fi['y0'] + flat[k][1][1])
        shoulder = map_point(sheet['shoulder'][1], fi)
    entry = {'frames': frames, 'puppet': False, 'w': info['w'], 'h': info['h'], 'foot': info['foot'],
             'fireMeta': fire_meta}
    if shoulder:
        entry['shoulder'] = shoulder
    for t in hc['sheet_tiers']:
        manifest['hero'][t] = entry
    previews.append(('hero sheet', imgs, [info['foot']] + [m['shoulder'] for m in fire_meta],
                     {'polys': [(names.index(('fire', j)), m['gunMask']) for j, m in enumerate(fire_meta)]}))
    for t, spec in hc['tiers'].items():
        spec = dict(spec)
        spec.setdefault('keep', 'largest')
        im, off = cut(src(spec['src']), spec)
        imgs1, info1 = normalize_ex([im], hc.get('height', 220) * scale)
        fi = dict(info1['frames'][0])
        fi['x0'] += off[0]
        fi['y0'] += off[1]
        r = put(imgs1[0])
        sh = map_point(spec['shoulder'], fi)
        manifest['hero'][t] = {'frames': {'idle': [r], 'main': [r]}, 'puppet': True, 'w': info1['w'],
                               'h': info1['h'], 'foot': info1['foot'], 'shoulder': sh}
        if spec.get('lamp'):
            manifest['hero'][t]['lamp'] = map_point(spec['lamp'], fi)   # v29.8: a sisaklámpa lencséje
        previews.append(('hero ' + t, imgs1, [info1['foot'], sh]))
    log('főhős kész')

    # --- egyképes csoportok (fegyver, torony, csapda, roncs)
    def singles(group, items, height, points=()):
        for key, spec in items.items():
            spec = dict(spec)
            spec.setdefault('keep', 'largest')
            im, off = cut(src(spec['src']), spec)
            hh = spec.get('height', height) * scale
            imgs1, info1 = normalize_ex([im], hh)
            fi = dict(info1['frames'][0])
            fi['x0'] += off[0]
            fi['y0'] += off[1]
            r = put(imgs1[0])
            e = {'frames': {'main': [r]}, 'w': info1['w'], 'h': info1['h'], 'foot': info1['foot']}
            pp = [info1['foot']]
            for p in points:
                e[p] = map_point(spec[p], fi)
                pp.append(e[p])
            manifest[group][key] = e
            previews.append(('%s %s' % (group, key), imgs1, pp))
        log('%s kész' % group)

    singles('weapons', cfg['weapons'], cfg.get('weapon_height', 90), ('grip', 'muzzle'))
    singles('turrets', cfg['turrets'], cfg.get('turret_height', 200))
    singles('traps', cfg['traps'], cfg.get('trap_height', 140))
    singles('wreck', cfg['wreck'], cfg.get('wreck_height', 560))
    manifest['trophy'] = {}
    singles('trophy', cfg.get('trophy', {}), cfg.get('trophy_height', 300))   # v29.10: Leviathan-fej trófeatáblán

    # --- dekor
    for dset, spec in cfg['decor'].items():
        fr = sheet_frames(src(spec['src']), spec)
        if spec.get('expect') and len(fr) != spec['expect']:
            raise ValueError('%s: %d elem, várt %d' % (dset, len(fr), spec['expect']))
        ds = spec.get('scale', 0.6) * scale
        imgs = []
        for i, (im, off) in enumerate(fr):
            t, _ = trim(im)
            t = _resize(t, t.size[0] * ds, t.size[1] * ds)
            imgs.append(t)
            r = put(t)
            manifest['decor'].append({'set': dset, 'i': i, 'r': r, 'w': t.size[0], 'h': t.size[1]})
        previews.append(('decor ' + dset, imgs, []))
    log('dekor kész')

    # --- v22.3: kapu-darabok, v22.5: biom-kellékek (saját RGBA rajzok, csak méretezés)
    for grp in ('gate', 'props'):
        manifest.setdefault(grp, {})
        for key, spec in cfg.get(grp, {}).items():
            im = Image.open(os.path.join(src_dir, spec['src'])).convert('RGBA')
            hh = spec.get('height', im.size[1]) * scale
            im = _resize(im, im.size[0] * hh / im.size[1], hh)
            r = put(im)
            manifest[grp][key] = {'frames': {'main': [r]}, 'w': im.size[0], 'h': im.size[1]}
            previews.append(('%s %s' % (grp, key), [im], []))
        log('%s kész' % grp)

    # --- atlaszok
    atl_imgs, rects = packer.pack()
    for ref in pending:
        idx = ref[0]
        ref[:] = list(rects[idx])
    atlases = []
    names_out = []
    for i, a in enumerate(atl_imgs):
        data = encode_webp(a, q)
        fn = 'atlas_%d.webp' % i
        with open(os.path.join(out_dir, fn), 'wb') as f:
            f.write(data)
        atlases.append(data)
        names_out.append(fn)
    # --- háttér: külön, átlátszóság nélküli lapok
    bgimgs = []
    for key, spec in cfg['bg'].items():
        im = src(spec['src'])
        if spec.get('region'):
            im = im.crop(tuple(spec['region']))
        w = spec.get('width', cfg.get('bg_width', 1280))
        im = im.resize((w, int(round(im.size[1] * w / im.size[0]))), Image.LANCZOS)
        data = encode_webp(im, spec.get('quality', cfg.get('bg_quality', q)), alpha=False)
        fn = 'bg_%s.webp' % key
        with open(os.path.join(out_dir, fn), 'wb') as f:
            f.write(data)
        idx = len(names_out)
        names_out.append(fn)
        atlases.append(data)
        manifest['bg'][key] = {'frames': {'main': [[idx, 0, 0, im.size[0], im.size[1]]]}, 'w': im.size[0],
                               'h': im.size[1]}
        bgimgs.append(im)
    previews.append(('bg', bgimgs, []))
    manifest['atlases'] = names_out
    with open(os.path.join(out_dir, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, separators=(',', ':'))
    if preview:
        write_preview(previews, os.path.join(out_dir, '_preview.png'))
    log('atlaszok: %d, %d bájt' % (len(atlases), sum(len(a) for a in atlases)))
    return manifest


def read_atlases(out_dir, manifest):
    res = []
    for fn in manifest['atlases']:
        with open(os.path.join(out_dir, fn), 'rb') as f:
            res.append(f.read())
    return res


# ----------------------------------------------------------------------------- kontaktlap


def _checker(w, h, s=12):
    yy, xx = np.mgrid[0:h, 0:w]
    m = ((xx // s + yy // s) % 2).astype(bool)
    a = np.zeros((h, w, 3), np.uint8)
    a[m] = (92, 104, 128)
    a[~m] = (62, 72, 92)
    return Image.fromarray(a, 'RGB')


def write_preview(previews, path, width=2400):
    """Kontaktlap: minden kimenet szürke-kék sakktáblán, a pontok (talp, váll, fogás,
    torkolat) piros kereszttel, a fegyvermaszk sárga sokszöggel."""
    # az egyképes elemek (báb, fegyver, torony, ...) csoportonként egy sorba
    merged = []
    for item in previews:
        title, imgs, pts = item[0], item[1], item[2]
        extra = dict(item[3]) if len(item) > 3 else {}
        if len(imgs) == 1 and not title.startswith('bg'):
            grp = title.split(' ')[0] + (' (báb)' if 'báb' in title else '')
            if merged and merged[-1][0] == grp and 'tile_pts' in merged[-1][3]:
                merged[-1][1].append(imgs[0])
                merged[-1][3]['tile_pts'].append(pts)
                continue
            merged.append((grp, [imgs[0]], [], {'tile_pts': [pts]}))
        else:
            merged.append((title, list(imgs), pts, extra))
    rows = []
    for title, imgs, pts, extra in merged:
        maxh = 300 if not title.startswith('bg') else 220
        tiles = []
        for k, im in enumerate(imgs):
            s = min(1.0, maxh / im.size[1]) if title.startswith('bg') or im.size[1] > maxh else 1.0
            t = _checker(int(im.size[0] * s) + 1, int(im.size[1] * s) + 1)
            r = im.convert('RGBA').resize((max(1, int(im.size[0] * s)), max(1, int(im.size[1] * s))))
            t.paste(r, (0, 0), r)
            d = ImageDraw.Draw(t)
            tp = extra['tile_pts'][k] if 'tile_pts' in extra else pts
            if 'tile_pts' in extra or title.startswith('monster') or title.startswith('hero'):
                for p in tp:
                    x, y = p[0] * s, p[1] * s
                    d.line([x - 6, y, x + 6, y], fill=(255, 40, 40), width=2)
                    d.line([x, y - 6, x, y + 6], fill=(255, 40, 40), width=2)
            for fi, poly in extra.get('polys', []):
                if fi == k:
                    d.polygon([(p[0] * s, p[1] * s) for p in poly], outline=(255, 230, 0))
            tiles.append(t)
        rows.append((title, tiles))
    font = ImageFont.load_default()
    # sorokba tördelés
    lines, y = [], 0
    for title, tiles in rows:
        x, lh = 0, 0
        line = []
        for t in tiles:
            if x + t.size[0] > width and line:
                lines.append((title, line, lh))
                title, line, x, lh = '', [], 0, 0
            line.append((x, t))
            x += t.size[0] + 6
            lh = max(lh, t.size[1])
        lines.append((title, line, lh))
    H = sum(lh + 16 for _, _, lh in lines) + 10
    sheet = Image.new('RGB', (width, H), (24, 26, 30))
    d = ImageDraw.Draw(sheet)
    y = 4
    for title, line, lh in lines:
        if title:
            d.text((4, y), title, fill=(255, 255, 160), font=font)
        y += 14
        for x, t in line:
            sheet.paste(t, (x, y))
        y += lh + 2
    # a repóba kerül: fele méret (ellenőrzéshez elég)
    sheet = sheet.resize((sheet.size[0] // 2, sheet.size[1] // 2), Image.LANCZOS)
    sheet.save(path, optimize=True)


# ----------------------------------------------------------------------------- beágyazás


def embed(index_path, manifest, atlases, limit=SIZE_LIMIT):
    """A jelölők közé: const HD_DATA={m:<manifest json>,a:["data:image/webp;base64,..."]};"""
    m = {k: v for k, v in manifest.items() if k != 'atlases'}
    uris = ['data:image/webp;base64,' + base64.b64encode(a).decode('ascii') for a in atlases]
    payload = 'const HD_DATA={m:%s,a:%s};' % (json.dumps(m, ensure_ascii=False, separators=(',', ':')),
                                               json.dumps(uris, separators=(',', ':')))
    size = len(payload.encode('utf-8'))
    if size > limit:
        raise ValueError('a beágyazott adat túl nagy: %d > %d bájt' % (size, limit))
    src = open(index_path, encoding='utf-8').read()
    pat = re.compile(re.escape(MARK_BEGIN) + r'.*?' + re.escape(MARK_END), re.S)
    if not pat.search(src):
        raise ValueError('hiányzó HD-ASSETS jelölők: ' + index_path)
    src = pat.sub(lambda _: MARK_BEGIN + payload + MARK_END, src, count=1)
    with open(index_path, 'w', encoding='utf-8') as f:
        f.write(src)
    return size


def main():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import asset_config
    manifest = build_all(asset_config.CONFIG)
    atlases = read_atlases(OUT_DIR, manifest)
    size = embed(INDEX, manifest, atlases)
    print('beágyazva: %d bájt (keret: %d), skála: %s, minőség: %s' % (
        size, SIZE_LIMIT, asset_config.CONFIG.get('scale', 1.0), asset_config.CONFIG.get('quality')))


if __name__ == '__main__':
    main()
