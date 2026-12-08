#!/usr/bin/env python3
"""v20: a játék betűkészletei (Audiowide + Oxanium, SIL OFL 1.1) beágyazása az index.html-be.

A forrás az assets/fonts/ mappa (változatlan woff2 fájlok a @fontsource csomagokból, licenc mellettük).
A kimenet a /*FONTS-BEGIN*/ ... /*FONTS-END*/ jelölők közötti @font-face blokk, base64 data URL-ekkel,
így a játék offline, külső forrás nélkül is a saját betűivel fut. Determinisztikus: ugyanabból a
fájlból ugyanaz a kimenet.

Használat: python3 tools/embed_fonts.py
"""
import base64
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONTS = ROOT / 'assets' / 'fonts'
INDEX = ROOT / 'index.html'

LATIN = ('U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,'
         'U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD')
LATIN_EXT = ('U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,'
             'U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF')

# (családnév, fájlnév-előtag, súly)
FACES = [('Audiowide', 'audiowide', 400)] + [('Oxanium', 'oxanium', w) for w in (500, 600, 700)]


def build_css():
    out = []
    for family, stem, weight in FACES:
        for subset, rng in (('latin', LATIN), ('latin-ext', LATIN_EXT)):
            data = (FONTS / f'{stem}-{subset}-{weight}-normal.woff2').read_bytes()
            b64 = base64.b64encode(data).decode('ascii')
            out.append(f"@font-face{{font-family:'{family}';font-style:normal;font-weight:{weight};font-display:swap;"
                       f"src:url(data:font/woff2;base64,{b64}) format('woff2');unicode-range:{rng}}}")
    return '\n'.join(out)


def main():
    html = INDEX.read_text(encoding='utf-8')
    block = '/*FONTS-BEGIN*/\n' + build_css() + '\n/*FONTS-END*/'
    pat = re.compile(r'/\*FONTS-BEGIN\*/.*?/\*FONTS-END\*/', re.S)
    if pat.search(html):
        html = pat.sub(lambda _m: block, html, count=1)
    else:  # első futás: saját <style> a </head> elé
        html = html.replace('</head>', '<style id="v20-fonts">\n' + block + '\n</style>\n</head>', 1)
    INDEX.write_text(html, encoding='utf-8')
    print(f'beágyazva: {len(FACES) * 2} @font-face, {len(block) // 1024} KB')


if __name__ == '__main__':
    main()
