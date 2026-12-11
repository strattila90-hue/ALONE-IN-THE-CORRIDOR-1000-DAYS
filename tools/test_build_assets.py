"""A képfeldolgozó lánc egységtesztjei: cd tools && python3 -m pytest -q"""
import os
import re
import shutil

import numpy as np
import pytest
from PIL import Image, ImageDraw

import asset_config
import build_assets as ba

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, 'index.html')


def alpha(img):
    return np.asarray(img.getchannel('A'))


def test_remove_background_black():
    img = Image.new('RGB', (200, 100), (0, 0, 0))
    ImageDraw.Draw(img).rectangle([75, 25, 124, 74], fill=(220, 30, 30))
    out = ba.remove_background(img)
    assert out.mode == 'RGBA'
    a = alpha(out)
    for x, y in [(0, 0), (199, 0), (0, 99), (199, 99), (30, 50)]:
        assert a[y, x] == 0
    assert a[50, 100] == 255


def test_remove_background_checker():
    img = Image.new('RGB', (256, 256))
    d = ImageDraw.Draw(img)
    for y in range(0, 256, 16):
        for x in range(0, 256, 16):
            c = (200, 200, 200) if (x // 16 + y // 16) % 2 else (240, 240, 240)
            d.rectangle([x, y, x + 15, y + 15], fill=c)
    d.ellipse([78, 78, 178, 178], fill=(30, 160, 40))
    a = alpha(ba.remove_background(img))
    assert a[128, 128] == 255
    assert a[100, 128] == 255
    # mindkét sakktábla-szín eltűnik, a kör környékén is
    for x, y in [(4, 4), (20, 4), (40, 40), (250, 250), (60, 128), (200, 128), (128, 30)]:
        assert a[y, x] == 0, (x, y)


def test_remove_background_keeps_dark_outline_inside():
    img = Image.new('RGB', (200, 200), (0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([50, 50, 150, 150], fill=(8, 8, 8))           # 2 px fekete körvonal
    d.ellipse([52, 52, 148, 148], fill=(255, 255, 255))     # fehér kör
    a = alpha(ba.remove_background(img))
    assert a[100, 100] == 255
    assert a[100, 52] == 255 and a[100, 147] == 255         # a fehér széle
    assert a[100, 51] == 255 and a[100, 148] == 255         # a körvonal belső sora
    assert a[100, 10] == 0 and a[100, 190] == 0 and a[10, 100] == 0


def test_strip_labels():
    img = Image.new('RGBA', (100, 60), (10, 200, 10, 255))
    out = ba.strip_labels(img, [(10, 10, 30, 20)])
    a = alpha(out)
    assert (a[10:20, 10:30] == 0).all()
    before = np.asarray(img)
    after = np.asarray(out)
    keep = np.ones((60, 100), bool)
    keep[10:20, 10:30] = False
    assert (before[keep] == after[keep]).all()


def test_strip_labels_fill():
    img = Image.new('RGBA', (100, 60), (10, 200, 10, 255))
    out = ba.strip_labels(img, [(40, 20, 50, 30)], fill=True)
    a = alpha(out)
    assert (a[20:30, 40:50] == 255).all()
    px = np.asarray(out)[25, 45]
    assert abs(int(px[1]) - 200) < 10


def test_split_sheet_counts():
    img = Image.new('RGBA', (400, 120), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([10, 20, 80, 100], fill=(255, 0, 0, 255))
    d.rectangle([150, 20, 230, 100], fill=(0, 255, 0, 255))
    d.rectangle([300, 20, 380, 100], fill=(0, 0, 255, 255))
    d.rectangle([235, 50, 240, 55], fill=(255, 255, 0, 255))   # 4 px-re a középsőtől
    frames = ba.split_sheet(img)
    assert len(frames) == 3
    mid = np.asarray(frames[1])
    assert frames[1].size[0] >= 230 - 150 + 1 + 4 + 6
    yellow = (mid[..., 0] == 255) & (mid[..., 1] == 255) & (mid[..., 3] == 255)
    assert yellow.sum() == 36
    assert frames[0].size == (71, 81) and frames[2].size == (81, 81)


def test_normalize_common_foot():
    frames = []
    for h in (50, 80, 65):
        im = Image.new('RGBA', (40, h + 10), (0, 0, 0, 0))
        ImageDraw.Draw(im).rectangle([5, 3, 30, 3 + h - 1], fill=(200, 100, 50, 255))
        frames.append(im)
    out = ba.normalize(frames, 120)
    assert len({f.size for f in out}) == 1
    bottoms = []
    for f in out:
        rows = np.nonzero(alpha(f).max(axis=1) > 0)[0]
        bottoms.append(rows[-1])
    assert len(set(bottoms)) == 1
    assert bottoms[0] == out[0].size[1] - 1


def _index_keys():
    src = open(INDEX, encoding='utf-8').read()
    m = re.search(r'const ENEMY_TYPES = \{(.*?)\n      \};', src, re.S)
    enemies = re.findall(r'^\s*([a-z_]+): \{ name:', m.group(1), re.M)
    w = re.search(r'const WEAPONS = \[(.*?)\n      \];', src, re.S)
    weapons = re.findall(r"\{\s*id: '([a-z0-9_]+)'", w.group(1))
    return enemies, weapons


@pytest.fixture(scope='module')
def built(tmp_path_factory):
    out = tmp_path_factory.mktemp('game')
    manifest = ba.build_all(asset_config.CONFIG, out_dir=str(out))
    return manifest, ba.read_atlases(str(out), manifest)


def _rect_ok(r, manifest):
    return (isinstance(r, list) and len(r) >= 5 and 0 <= r[0] < len(manifest['atlases'])
            and r[3] > 0 and r[4] > 0)


def test_build_all_covers_game(built):
    manifest, atlases = built
    enemies, weapons = _index_keys()
    # v27: a láncfűrész képét a játék kódból rajzolja (sawStrip), a csomag nem tartalmazza
    weapons = [w for w in weapons if w != 'chainsaw']
    assert len(enemies) == 19 and len(weapons) == 26
    for k in enemies:
        mon = manifest['monsters'][k]
        assert mon['frames']['walk'], k
        assert all(_rect_ok(r, manifest) for fr in mon['frames'].values() for r in fr), k
        assert {'puppet', 'w', 'h', 'foot'} <= set(mon), k
    for wid in weapons:
        wp = manifest['weapons'][wid]
        assert _rect_ok(wp['frames']['main'][0], manifest)
        assert len(wp['grip']) == 2 and len(wp['muzzle']) == 2
    assert sorted(manifest['hero']) == ['t%d' % i for i in range(8)]
    for t in ('t0', 't1'):
        fr = manifest['hero'][t]['frames']
        assert [len(fr[a]) for a in ('idle', 'walk', 'fire', 'grenade', 'adren', 'hit', 'death', 'fear')] == [3, 4, 2, 3, 2, 1, 3, 1]
        assert len(manifest['hero'][t]['fireMeta']) == 2
    for i in range(2, 8):
        assert manifest['hero']['t%d' % i]['puppet'] is True
        assert len(manifest['hero']['t%d' % i]['shoulder']) == 2
    assert sorted(manifest['turrets']) == ['flame', 'laser', 'mg', 'tesla']
    assert sorted(manifest['traps']) == ['acid', 'fence', 'mine', 'spike']
    assert _rect_ok(manifest['wreck']['intact']['frames']['main'][0], manifest)
    assert sorted(manifest['bg']) == ['far_machines', 'full_concept', 'ground', 'intro_boss', 'intro_corridor',
                                      'intro_kraken', 'intro_screamer', 'midground', 'shelter_dark', 'shelter_lit', 'water']
    assert len(manifest['decor']) == sum(d['expect'] for d in asset_config.DECOR.values()) == 36
    assert len(atlases) == len(manifest['atlases'])


def test_embed_size_limit(built, tmp_path):
    manifest, atlases = built
    idx = tmp_path / 'index.html'
    shutil.copy(INDEX, idx)
    ba.embed(str(idx), manifest, atlases)
    src = idx.read_text(encoding='utf-8')
    m = re.search(r'/\*HD-ASSETS-BEGIN\*/(.*?)/\*HD-ASSETS-END\*/', src, re.S)
    assert m and m.group(1).startswith('const HD_DATA={m:')
    assert m.group(1).count('data:image/webp;base64,') == len(atlases)
    assert len(m.group(1).encode('utf-8')) <= 6_000_000


# ---- v29.8: hős – körvonal, lámpa, a lábak nincsenek levágva
def test_outline_option_adds_dark_ring():
    img = Image.new('RGB', (120, 120), (0, 0, 0))
    ImageDraw.Draw(img).ellipse([40, 40, 80, 80], fill=(200, 60, 60))
    out, _ = ba.cut(img, {'outline': (3, (18, 12, 10)), 'keep': 'largest'})
    a = np.asarray(out)
    o = 3                                                   # a körvonal miatt a kép r px-szel bővül
    assert a[60 + o, 60 + o, 3] == 255 and tuple(a[60 + o, 60 + o, :3]) != (18, 12, 10)
    # 2 px-re a régi széltől: átlátszatlan, sötét gyűrű
    assert a[60 + o, 38 + o, 3] == 255 and max(a[60 + o, 38 + o, :3]) < 40
    assert a[60 + o, 30 + o, 3] == 0


def test_hero_tiers_lamp_and_feet(built):
    manifest, atlases = built
    t3 = manifest['hero']['t3']
    assert len(t3.get('lamp', ())) == 2
    for t in ('t2', 't3'):
        r = t3['frames']['main'][0] if t == 't3' else manifest['hero'][t]['frames']['main'][0]
        import io
        at = atlases[r[0]]
        at = Image.open(io.BytesIO(at)) if isinstance(at, (bytes, bytearray)) else at
        im = at.convert('RGBA').crop((r[1], r[2], r[1] + r[3], r[2] + r[4]))
        arr = np.asarray(im).astype(int)
        a = arr[..., 3] > 200
        rows = np.where(a.any(axis=1))[0]
        bottom = arr[rows[-1]][a[rows[-1]]]
        # nincs levágva: a talpat a sötét körvonal zárja le, nem a páncél belseje
        assert bottom[:, :3].mean() < 45, (t, bottom[:, :3].mean())
