#!/usr/bin/env python3
"""v20 ikon-generátor: a játék saját koncepcióképeiből (hero_t5 sisak + Leviathan koponya).

Használat:  python3 tools/build_icon.py
Kimenet:    icon-512.png, icon-192.png, icon-180.png, icon-maskable-512.png, icon.svg,
            android-wrapper/res/mipmap-*/ic_launcher.png
Függőség:   Pillow, fontTools (+brotli) – csak fejlesztési időben.
Determinisztikus: nincs véletlen, a kimenet csak a forrásképektől függ.
"""
import base64, io, os, tempfile
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = os.path.join(ROOT, 'assets', 'concept')
FONT_WOFF2 = os.path.join(ROOT, 'assets', 'fonts', 'audiowide-latin-400-normal.woff2')
N = 1024  # munkaméret


def load_font(size):
    from fontTools.ttLib import TTFont
    f = TTFont(FONT_WOFF2)
    f.flavor = None
    tmp = os.path.join(tempfile.gettempdir(), 'c1k_audiowide.ttf')
    f.save(tmp)
    return ImageFont.truetype(tmp, size)


def radial(size, cx, cy, r, color, alpha):
    m = Image.new('L', (size, size), 0)
    d = ImageDraw.Draw(m)
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=alpha)
    m = m.filter(ImageFilter.GaussianBlur(r * 0.45))
    layer = Image.new('RGBA', (size, size), color + (0,))
    layer.putalpha(m)
    return layer


def compose(inset=1.0):
    """inset<1: a tartalom kisebb (maskable biztonsági zóna)."""
    bg = Image.new('RGBA', (N, N), (5, 7, 11, 255))
    # háttér: zöldes-fekete gradiens
    grad = Image.linear_gradient('L').resize((N, N))
    tint = Image.new('RGBA', (N, N), (10, 30, 18, 255))
    bg = Image.composite(tint, bg, grad.point(lambda v: int(v * 0.55)))

    content = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    # Leviathan koponya jobb fent, sötétítve, a vörös szemmel
    boss = Image.open(os.path.join(C, 'monster_boss.jpg')).convert('RGB')
    skull = boss.crop((100, 230, 560, 760))  # fej + állkapocs
    skull = skull.resize((int(N * 0.66), int(N * 0.66 * 530 / 460)), Image.LANCZOS)
    sk = ImageOps.autocontrast(skull.convert('L'), cutoff=1)
    alpha = sk.point(lambda v: 0 if v < 28 else min(255, int((v - 28) * 1.6)))
    skull = Image.eval(skull, lambda v: int(v * 0.42)).convert('RGBA')
    skull.putalpha(alpha)
    content.alpha_composite(skull, (int(N * 0.38), int(N * 0.02)))
    # vörös szem izzás (a koncepcióban kb. (275,380) az eredetiben)
    ex = int(N * 0.38 + (275 - 100) * skull.width / 460)
    ey = int(N * 0.02 + (382 - 230) * skull.height / 530)
    content.alpha_composite(radial(N, ex, ey, 70, (255, 40, 20), 230))
    content.alpha_composite(radial(N, ex, ey, 22, (255, 200, 120), 255))

    # zöld köd alul
    for i, (y, r, a) in enumerate([(1.00, 300, 95), (1.08, 420, 110), (0.95, 220, 60)]):
        content.alpha_composite(radial(N, int(N * (0.25 + i * 0.28)), int(N * y), r, (30, 170, 70), a))

    # sisak (hero_t5) bal oldalt, nagyban
    hero = Image.open(os.path.join(C, 'hero_t5.jpg')).convert('RGB')
    helm = hero.crop((820, 20, 1060, 260)).resize((int(N * 0.80), int(N * 0.80)), Image.LANCZOS)
    hl = helm.convert('L')
    ha = hl.point(lambda v: 0 if v < 20 else min(255, (v - 20) * 5))
    ha = ha.filter(ImageFilter.GaussianBlur(2))
    # alul lágyan elhalványul a ködbe
    fade = Image.linear_gradient('L').resize(helm.size).point(lambda v: 255 if v < 150 else max(0, 255 - (v - 150) * 3))
    ha = ImageChops.multiply(ha, fade)
    helm = helm.convert('RGBA')
    helm.putalpha(ha)
    hx, hy = int(N * -0.06), int(N * 0.07)
    # zöld peremfény a sisak körül
    rim = Image.new('RGBA', helm.size, (90, 255, 120, 0))
    rim.putalpha(ha.filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * 0.55)))
    content.alpha_composite(rim, (hx, hy))
    content.alpha_composite(helm, (hx, hy))
    # vizor izzás
    vx, vy = hx + int(helm.width * 0.60), hy + int(helm.height * 0.30)
    content.alpha_composite(radial(N, vx, vy, 120, (80, 255, 90), 120))

    # felirat
    d = ImageDraw.Draw(content)
    font = load_font(int(N * 0.205))
    txt = '1000D'
    tb = d.textbbox((0, 0), txt, font=font)
    tw, th = tb[2] - tb[0], tb[3] - tb[1]
    tx, ty = (N - tw) // 2 - tb[0], int(N * 0.74) - tb[1]
    glow = Image.new('L', (N, N), 0)
    ImageDraw.Draw(glow).text((tx, ty), txt, font=font, fill=255, stroke_width=18, stroke_fill=255)
    glow = glow.filter(ImageFilter.GaussianBlur(16))
    gl = Image.new('RGBA', (N, N), (40, 255, 90, 0)); gl.putalpha(glow.point(lambda v: int(v * 0.8)))
    content.alpha_composite(gl)
    d.text((tx, ty), txt, font=font, fill=(235, 255, 225, 255), stroke_width=10, stroke_fill=(6, 18, 10, 255))
    # vékony rozsdás csík a felirat fölött (hazard)
    yb = ty + tb[1] - int(N * 0.035)
    for k in range(0, N, 56):
        d.polygon([(k, yb), (k + 28, yb), (k + 16, yb + 14), (k - 12, yb + 14)], fill=(214, 150, 30, 200))

    if inset != 1.0:
        s = int(N * inset)
        content = content.resize((s, s), Image.LANCZOS)
        c2 = Image.new('RGBA', (N, N), (0, 0, 0, 0))
        c2.alpha_composite(content, ((N - s) // 2, (N - s) // 2))
        content = c2
    bg.alpha_composite(content)
    # vignetta
    vig = Image.new('L', (N, N), 0)
    ImageDraw.Draw(vig).ellipse((-N * 0.25, -N * 0.25, N * 1.25, N * 1.25), fill=255)
    vig = vig.filter(ImageFilter.GaussianBlur(N * 0.12))
    black = Image.new('RGBA', (N, N), (0, 0, 0, 255))
    bg = Image.composite(bg, black, vig)
    return bg.convert('RGB')


def rounded(img, rad_frac=0.2):
    s = img.size[0]
    m = Image.new('L', (s * 4, s * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, s * 4 - 1, s * 4 - 1), radius=int(s * 4 * rad_frac), fill=255)
    m = m.resize((s, s), Image.LANCZOS)
    out = img.convert('RGBA'); out.putalpha(m)
    return out


def main():
    full = compose(1.0)
    # maskable: a teljes kép 80%-ra kicsinyítve, a szélek a kép elmosott nagyításával kitöltve
    mask = full.resize((N, N)).filter(ImageFilter.GaussianBlur(40))
    mask = Image.eval(mask, lambda v: int(v * 0.6))
    s80 = int(N * 0.80)
    mask.paste(full.resize((s80, s80), Image.LANCZOS), ((N - s80) // 2, (N - s80) // 2))
    def sz(im, s): return im.resize((s, s), Image.LANCZOS)
    sz(full, 512).save(os.path.join(ROOT, 'icon-512.png'), optimize=True)
    sz(full, 192).save(os.path.join(ROOT, 'icon-192.png'), optimize=True)
    sz(full, 180).save(os.path.join(ROOT, 'icon-180.png'), optimize=True)
    sz(mask, 512).save(os.path.join(ROOT, 'icon-maskable-512.png'), optimize=True)
    for d, s in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
        p = os.path.join(ROOT, 'android-wrapper', 'res', 'mipmap-' + d, 'ic_launcher.png')
        rounded(sz(full, s), 0.18).save(p, optimize=True)
    # SVG: lekerekített keret + beágyazott 256-os WebP-kép (offline, egy fájl)
    buf = io.BytesIO(); sz(full, 256).save(buf, 'WEBP', quality=82)
    b64 = base64.b64encode(buf.getvalue()).decode()
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
           'viewBox="0 0 512 512"><defs><clipPath id="r"><rect width="512" height="512" rx="96"/></clipPath></defs>'
           '<g clip-path="url(#r)"><rect width="512" height="512" fill="#05070b"/>'
           '<image width="512" height="512" href="data:image/webp;base64,' + b64 + '"/></g>'
           '<rect x="6" y="6" width="500" height="500" rx="90" fill="none" stroke="#3aff7a" stroke-opacity=".35" stroke-width="6"/></svg>\n')
    with open(os.path.join(ROOT, 'icon.svg'), 'w') as f:
        f.write(svg)
    print('ikonok kész')


if __name__ == '__main__':
    main()
