#!/usr/bin/env python3
"""v23: a játék SAJÁT betűkészletének beágyazása az index.html-be.

Forrás: assets/fonts/hollowmary-display.ttf és hollowmary-text.ttf – ezeket a tools/build_font.py rajzolja kódból
(nincs külső betű). A kimenet a /*FONTS-BEGIN*/ ... /*FONTS-END*/ jelölők közötti @font-face blokk, base64 data
URL-ekkel, így a játék offline is a saját betűivel és piktogramjaival fut. Egy fájl fedi az összes vastagságot
(font-weight tartomány), ezért a böngésző nem vastagít mesterségesen. Determinisztikus.

Használat: python3 tools/build_font.py && python3 tools/embed_fonts.py
"""
import base64
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONTS = ROOT / 'assets' / 'fonts'
INDEX = ROOT / 'index.html'

# (családnév, fájl)
FACES = [('HollowMary', 'hollowmary-display.ttf'), ('HollowMary Text', 'hollowmary-text.ttf')]


def build_css():
    out = []
    for family, fn in FACES:
        b64 = base64.b64encode((FONTS / fn).read_bytes()).decode('ascii')
        out.append(f"@font-face{{font-family:'{family}';font-style:normal;font-weight:100 900;font-display:block;"
                   f"src:url(data:font/ttf;base64,{b64}) format('truetype')}}")
    return '\n'.join(out)


def main():
    html = INDEX.read_text(encoding='utf-8')
    block = '/*FONTS-BEGIN*/\n' + build_css() + '\n/*FONTS-END*/'
    pat = re.compile(r'/\*FONTS-BEGIN\*/.*?/\*FONTS-END\*/', re.S)
    if pat.search(html):
        html = pat.sub(lambda _m: block, html, count=1)
    else:
        html = html.replace('</head>', '<style id="v20-fonts">\n' + block + '\n</style>\n</head>', 1)
    INDEX.write_text(html, encoding='utf-8')
    print(f'beágyazva: {len(FACES)} @font-face, {len(block) // 1024} KB')


if __name__ == '__main__':
    main()
