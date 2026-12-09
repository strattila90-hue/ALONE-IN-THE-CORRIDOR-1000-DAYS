#!/usr/bin/env python3
"""v20 ikon-generátor: pajzs R. Voss sisakjával (hero_t5 koncepciókép), karmolással és a játék nevével.

Használat:  python3 tools/build_icon.py
Kimenet:    icon-512.png, icon-192.png, icon-180.png, icon-maskable-512.png, icon.svg,
            android-wrapper/res/mipmap-*/ic_launcher.png
Függőség:   Pillow, fontTools (+brotli) – csak fejlesztési időben.
Determinisztikus: nincs véletlen, a kimenet csak a forrásképektől függ.
"""
import base64, io, math, os, tempfile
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


def bez(p0, p1, p2, p3, n=40):
    return [((1-t)**3*p0[0]+3*(1-t)**2*t*p1[0]+3*(1-t)*t*t*p2[0]+t**3*p3[0],
             (1-t)**3*p0[1]+3*(1-t)**2*t*p1[1]+3*(1-t)*t*t*p2[1]+t**3*p3[1]) for t in [i/n for i in range(n+1)]]


def shield_pts(cx, top, w, h):
    # ugyanaz a forma, mint a játék pajzsgombjai (SHB tall): 0..100 egység
    def P(x, y): return (cx + (x-50)/100*w, top + y/100*h)
    pts = [P(50, 2), P(96, 12), P(96, 50)]
    pts += [P(*q) for q in bez((96, 50), (96, 74), (77, 89), (50, 98))[1:]]
    pts += [P(*q) for q in bez((50, 98), (23, 89), (4, 74), (4, 50))[1:]]
    pts += [P(4, 12)]
    return pts


def mask_of(pts, blur=0):
    m = Image.new('L', (N*2, N*2), 0)
    ImageDraw.Draw(m).polygon([(x*2, y*2) for x, y in pts], fill=255)
    m = m.resize((N, N), Image.LANCZOS)
    return m.filter(ImageFilter.GaussianBlur(blur)) if blur else m


def radial(cx, cy, r, color, alpha):
    m = Image.new('L', (N, N), 0)
    ImageDraw.Draw(m).ellipse((cx-r, cy-r, cx+r, cy+r), fill=alpha)
    m = m.filter(ImageFilter.GaussianBlur(r*0.45))
    l = Image.new('RGBA', (N, N), color+(0,)); l.putalpha(m); return l


def vgrad(c1, c2):
    g = Image.linear_gradient('L').resize((N, N))
    return Image.composite(Image.new('RGBA', (N, N), c2+(255,)), Image.new('RGBA', (N, N), c1+(255,)), g)


def diag_grad(stops):
    # jobb-felső -> bal-alsó, mint a g-frame
    im = Image.new('RGBA', (N, N))
    px = im.load()
    for y in range(0, N):
        for x in range(0, N, 1):
            t = ((N-x) + y) / (2*N)
            for i in range(len(stops)-1):
                a, b = stops[i], stops[i+1]
                if t <= b[0]:
                    k = (t-a[0])/(b[0]-a[0]); c = tuple(int(a[1][j]+(b[1][j]-a[1][j])*k) for j in range(3)); break
            else: c = stops[-1][1]
            px[x, y] = c + (255,)
    return im


FRAME = diag_grad([(0, (252, 211, 77)), (0.45, (249, 115, 22)), (1, (190, 18, 60))])


def background():
    bg = vgrad((14, 8, 7), (4, 3, 3))
    bg.alpha_composite(radial(N//2, int(N*0.95), 520, (40, 190, 80), 120))
    bg.alpha_composite(radial(int(N*0.15), int(N*0.1), 380, (120, 20, 15), 90))
    # rozsdás rovátkák
    ov = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    for i in range(0, N + 400, 90):
        d.line([(i, 0), (i-400, N)], fill=(249, 115, 22, 14), width=26)
    bg.alpha_composite(ov)
    return bg


def frame_layer(pts, width):
    outer = mask_of(pts)
    # belső kontúr: kisebb pajzs
    cx = N/2; top = min(p[1] for p in pts); bot = max(p[1] for p in pts); w = max(p[0] for p in pts)-min(p[0] for p in pts)
    inner = mask_of(shield_pts(cx, top+width, w-2*width, (bot-top)-2.2*width))
    ring = ImageChops.subtract(outer, inner)
    lay = FRAME.copy(); lay.putalpha(ring)
    return lay, inner, outer


def drop_shadow(alpha, off=18, blur=22, a=200):
    s = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    m = alpha.point(lambda v: v*a//255).filter(ImageFilter.GaussianBlur(blur))
    s.putalpha(ImageChops.offset(m, 0, off)); return s


def claw(img, mask, x0, y0, n=3, col=(150, 10, 14)):
    lay = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for i in range(n):
        ox = i*70
        pts = []
        for t in [k/30 for k in range(31)]:
            x = x0+ox + t*230; y = y0 + t*330 + math.sin(t*3.1)*18
            wdt = 22*math.sin(math.pi*t)**0.8 + 2
            pts.append((x, y, wdt))
        left = [(x-w, y+w*0.3) for x, y, w in pts]; right = [(x+w, y-w*0.3) for x, y, w in pts][::-1]
        d.polygon(left+right, fill=col+(235,))
        d.line([(x+w*0.3, y) for x, y, w in pts], fill=(255, 90, 80, 120), width=3)
    lay.putalpha(ImageChops.multiply(lay.getchannel('A'), mask))
    img.alpha_composite(lay)


def spaced(d, xy, text, font, sp, **kw):
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=font, **kw)
        b = d.textbbox((0, 0), ch, font=font); x += (b[2]-b[0]) + sp + (font.size*0.28 if ch == ' ' else 0)


def spaced_w(d, text, font, sp):
    w = 0
    for ch in text:
        b = d.textbbox((0, 0), ch, font=font); w += (b[2]-b[0]) + sp + (font.size*0.28 if ch == ' ' else 0)
    return w - sp


def title_block(img, y):
    d = ImageDraw.Draw(img); cx = N//2
    f1, f2, f3 = load_font(int(N*0.062)), load_font(int(N*0.128)), load_font(int(N*0.070))
    ol = (18, 10, 8, 255)
    # fő plakett
    w2 = spaced_w(d, 'CORRIDOR', f2, 6)
    bw, bh = w2 + 110, int(N*0.255)
    poly = [(cx-bw/2, y), (cx+bw/2, y), (cx+bw/2-30, y+bh/2), (cx+bw/2, y+bh), (cx-bw/2, y+bh), (cx-bw/2+30, y+bh/2)]
    sh = Image.new('L', (N, N), 0); ImageDraw.Draw(sh).polygon(poly, fill=255)
    img.alpha_composite(drop_shadow(sh, 14, 16, 230))
    plate = vgrad((40, 14, 10), (12, 4, 3)); plate.putalpha(sh); img.alpha_composite(plate)
    d.line(poly+[poly[0]], fill=(249, 115, 22, 255), width=9, joint='curve')
    # ALONE IN THE – csontfehér, ritkított, két vékony vonal között
    w1 = spaced_w(d, 'ALONE IN THE', f1, 10); y1 = y + int(N*0.022)
    b1 = d.textbbox((0, 0), 'A', font=f1)
    spaced(d, (cx-w1/2, y1-b1[1]), 'ALONE IN THE', f1, 10, fill=(232, 220, 196, 255), stroke_width=4, stroke_fill=ol)
    ly = y1 + (b1[3]-b1[1])/2
    for sgn in (-1, 1):
        x0 = cx + sgn*(w1/2+18); x1 = cx + sgn*(bw/2-46)
        d.line([(x0, ly), (x1, ly)], fill=(249, 115, 22, 255), width=5)
    # CORRIDOR – nagy, zöld izzással
    b2 = d.textbbox((0, 0), 'C', font=f2); y2 = y1 + (b1[3]-b1[1]) + int(N*0.022)
    glow = Image.new('L', (N, N), 0)
    spaced(ImageDraw.Draw(glow), (cx-w2/2, y2-b2[1]), 'CORRIDOR', f2, 6, fill=255, stroke_width=14, stroke_fill=255)
    gl = Image.new('RGBA', (N, N), (60, 255, 110, 0)); gl.putalpha(glow.filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v*.75)))
    img.alpha_composite(gl)
    spaced(d, (cx-w2/2, y2-b2[1]), 'CORRIDOR', f2, 6, fill=(244, 239, 228, 255), stroke_width=8, stroke_fill=ol)
    # 1000 DAYS – vér-vörös szalag a plakett alatt
    w3 = spaced_w(d, '1000 DAYS', f3, 8); b3 = d.textbbox((0, 0), '1', font=f3)
    ry = y + bh - 8; rh = (b3[3]-b3[1]) + 44; rw = w3 + 90
    rib = [(cx-rw/2, ry), (cx+rw/2, ry), (cx+rw/2-22, ry+rh/2), (cx+rw/2, ry+rh), (cx-rw/2, ry+rh), (cx-rw/2+22, ry+rh/2)]
    rm = Image.new('L', (N, N), 0); ImageDraw.Draw(rm).polygon(rib, fill=255)
    img.alpha_composite(drop_shadow(rm, 10, 12, 220))
    rp = vgrad((200, 20, 30), (90, 6, 12)); rp.putalpha(rm); img.alpha_composite(rp)
    d.line(rib+[rib[0]], fill=(252, 211, 77, 255), width=6, joint='curve')
    spaced(d, (cx-w3/2, ry+rh/2-(b3[3]-b3[1])/2-b3[1]), '1000 DAYS', f3, 8, fill=(255, 240, 200, 255), stroke_width=5, stroke_fill=(40, 4, 6, 255))


def helmet_art(size):
    hero = Image.open(os.path.join(C, 'hero_t5.jpg')).convert('RGB')
    helm = hero.crop((835, 5, 1035, 205)).resize((size, size), Image.LANCZOS)
    hl = ImageOps.autocontrast(helm.convert('L'), cutoff=1)
    ha = hl.point(lambda v: 0 if v < 26 else min(255, (v-26)*4)).filter(ImageFilter.GaussianBlur(1.5))
    from PIL import ImageEnhance
    g = ImageOps.autocontrast(helm.convert('L'), cutoff=1)
    tone = ImageOps.colorize(g, (6, 10, 9), (205, 222, 214), mid=(70, 84, 80))
    gm = helm.split()[1]; rm = helm.split()[0]
    vis = ImageChops.subtract(gm, rm).point(lambda v: min(255, v*3))  # zöld vizor megtartása
    helm = Image.composite(ImageEnhance.Brightness(helm).enhance(1.6), tone, vis).convert('RGBA'); helm.putalpha(ha)
    return helm, ha


def compose(inset=1.0):
    """A v20 ikon: pajzs (a játék pajzsgombjainak formája), benne R. Voss sisakja zöld vizorral és három véres
    karmolással, alatta a játék neve címtáblán. inset<1: a tartalom kisebb (maskable biztonsági zóna)."""
    img = background()
    w, h = N*0.80, N*0.90; top = N*0.035
    pts = shield_pts(N/2, top, w, h)
    ring, inner, outer = frame_layer(pts, 34)
    img.alpha_composite(drop_shadow(outer, 22, 26, 230))
    fill = vgrad((70, 20, 14), (14, 5, 4)); fill.putalpha(inner)
    img.alpha_composite(fill)
    art = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    art.alpha_composite(radial(int(N*0.5), int(N*0.42), 330, (40, 220, 90), 70))
    helm, ha = helmet_art(int(N*0.74))
    hx, hy = int(N*0.12), int(N*0.10)
    rim = Image.new('RGBA', helm.size, (90, 255, 120, 0)); rim.putalpha(ha.filter(ImageFilter.GaussianBlur(10)).point(lambda v: int(v*.6)))
    art.alpha_composite(rim, (hx, hy)); art.alpha_composite(helm, (hx, hy))
    art.alpha_composite(radial(hx+int(helm.width*0.66), hy+int(helm.height*0.42), 110, (90, 255, 100), 150))
    claw(art, inner, int(N*0.40), int(N*0.16), 3)
    art.putalpha(ImageChops.multiply(art.getchannel('A'), inner))
    img.alpha_composite(art)
    il = Image.new('RGBA', (N, N), (93, 255, 143, 0))
    in2 = mask_of(shield_pts(N/2, top+60, w-120, h-130))
    edge = ImageChops.subtract(in2, in2.filter(ImageFilter.MinFilter(7)))
    il.putalpha(edge.point(lambda v: v*90//255)); img.alpha_composite(il)
    gloss = Image.new('RGBA', (N, N), (255, 255, 255, 0))
    gm = Image.linear_gradient('L').resize((N, N)).point(lambda v: max(0, 60-v))
    gloss.putalpha(ImageChops.multiply(gm, inner)); img.alpha_composite(gloss)
    img.alpha_composite(ring)
    title_block(img, int(N*0.575))
    if inset != 1.0:
        s = int(N * inset)
        small = img.resize((s, s), Image.LANCZOS)
        img = background(); img.alpha_composite(small, ((N - s) // 2, (N - s) // 2))
    return img.convert('RGB')


def rounded(img, rad_frac=0.2):
    s = img.size[0]
    m = Image.new('L', (s * 4, s * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, s * 4 - 1, s * 4 - 1), radius=int(s * 4 * rad_frac), fill=255)
    m = m.resize((s, s), Image.LANCZOS)
    out = img.convert('RGBA'); out.putalpha(m)
    return out


def main():
    full = compose(1.0)
    # maskable: a háttér teljes, a pajzs és a felirat 80%-ra kicsinyítve (biztonsági zóna)
    mask = compose(0.8)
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
