#!/usr/bin/env python3
"""v23: a játék SAJÁT betűkészlete – „HollowMary” (cím/szám, stencil) és „HollowMary Text” (szöveg).

Nem külső betű: minden jel itt, kódban van megrajzolva egy 116,7 egységes rácson (sapkamagasság = 6 rácsegység),
vonalvázakból (polyline) vastag, letört sarkú (nyolcszög-végű) vonásokkal. A cím-változat stencil: ahol egy vonás
vége egy másik vonásba fut, ott rés marad (mint a raktér-ládák festett feliratain). A kisbetűk kiskapitálisok.

A betűkészletben vannak a játék saját piktogramjai is (koponya, veszélyjel, biológiai veszély, villám, csillag …)
a Unicode magánterületén (U+E000-tól), így a szövegekben nincs rendszer-emoji – minden eszközön ugyanúgy néz ki.
Az ICONS tábla a kódhelyeket és a régi emojit is tartalmazza (tools/apply_font.py ez alapján cseréli a forrásban).

Kimenet: assets/fonts/hollowmary-display.ttf, assets/fonts/hollowmary-text.ttf (determinisztikus).
Használat: python3 tools/build_font.py && python3 tools/embed_fonts.py
"""
import math
import pathlib

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets' / 'fonts'

UPM = 1000
CAP = 700
U = CAP / 6.0  # rácsegység

# ----------------------------------------------------------------------------------------------------------
# Vázak. Egy jel: {'w': szélesség rácsban, 's': [vonalak], 'f': [kitöltött sokszögek], 'h': [lyukak], 'd': [pöttyök]}
# Vonal = pontlista (x, y) rácsban, y felfelé, 0 = alapvonal, 6 = sapkamagasság.
# ----------------------------------------------------------------------------------------------------------
def G(w, *strokes, f=(), h=(), d=()):
    return {'w': w, 's': [list(s) for s in strokes], 'f': [list(p) for p in f], 'h': [list(p) for p in h], 'd': list(d)}


def rect(x0, y0, x1, y1):
    return [(x0, y0), (x0, y1), (x1, y1), (x1, y0), (x0, y0)]


O_RING = [(1, 0), (0, 1), (0, 5), (1, 6), (3, 6), (4, 5), (4, 1), (3, 0), (1, 0)]
LET = {
    'A': G(4, [(0, 0), (0, 5), (1, 6), (3, 6), (4, 5), (4, 0)], [(0, 2.8), (4, 2.8)]),
    'B': G(4, [(0, 0), (0, 6), (3, 6), (4, 5), (4, 4), (3, 3.1), (0, 3.1)], [(3, 3.1), (4, 2.1), (4, 1), (3, 0), (0, 0)]),
    'C': G(4, [(4, 6), (1, 6), (0, 5), (0, 1), (1, 0), (4, 0)]),
    'D': G(4, [(0, 0), (0, 6), (2.6, 6), (4, 4.6), (4, 1.4), (2.6, 0), (0, 0)]),
    'E': G(4, [(4, 6), (0, 6), (0, 0), (4, 0)], [(0, 3.1), (3, 3.1)]),
    'F': G(4, [(4, 6), (0, 6), (0, 0)], [(0, 3.1), (3, 3.1)]),
    'G': G(4, [(4, 6), (1, 6), (0, 5), (0, 1), (1, 0), (4, 0), (4, 3), (2.2, 3)]),
    'H': G(4, [(0, 0), (0, 6)], [(4, 0), (4, 6)], [(0, 3.1), (4, 3.1)]),
    'I': G(2, [(1, 0), (1, 6)], [(0, 6), (2, 6)], [(0, 0), (2, 0)]),
    'J': G(4, [(1.6, 6), (4, 6), (4, 1), (3, 0), (1, 0), (0, 1)]),
    'K': G(4, [(0, 0), (0, 6)], [(0, 3), (1.4, 3), (4, 6)], [(1.4, 3), (4, 0)]),
    'L': G(4, [(0, 6), (0, 0), (4, 0)]),
    'M': G(5, [(0, 0), (0, 6), (2.5, 3.2), (5, 6), (5, 0)]),
    'N': G(4, [(0, 0), (0, 6), (4, 0), (4, 6)]),
    'O': G(4, O_RING),
    'P': G(4, [(0, 0), (0, 6), (3, 6), (4, 5), (4, 3.9), (3, 2.9), (0, 2.9)]),
    'Q': G(4, O_RING, [(2.4, 1.6), (4.3, -0.6)]),
    'R': G(4, [(0, 0), (0, 6), (3, 6), (4, 5), (4, 3.9), (3, 2.9), (0, 2.9)], [(2, 2.9), (4, 0)]),
    'S': G(4, [(4, 6), (1, 6), (0, 5), (0, 4.1), (1, 3.1), (3, 3.1), (4, 2.1), (4, 1), (3, 0), (0, 0)]),
    'T': G(4, [(0, 6), (4, 6)], [(2, 6), (2, 0)]),
    'U': G(4, [(0, 6), (0, 1), (1, 0), (3, 0), (4, 1), (4, 6)]),
    'V': G(4, [(0, 6), (0, 3.2), (2, 0), (4, 3.2), (4, 6)]),
    'W': G(5, [(0, 6), (0, 0), (2.5, 2.8), (5, 0), (5, 6)]),
    'X': G(4, [(0, 6), (4, 0)], [(0, 0), (4, 6)]),
    'Y': G(4, [(0, 6), (0, 4.4), (2, 3), (2, 0)], [(4, 6), (4, 4.4), (2, 3)]),
    'Z': G(4, [(0, 6), (4, 6), (0, 0), (4, 0)]),
    '0': G(4, O_RING, [(1, 1.6), (3, 4.4)]),
    '1': G(4, [(0.8, 4.8), (2.2, 6), (2.2, 0)], [(0.8, 0), (3.6, 0)]),
    '2': G(4, [(0, 5), (1, 6), (3, 6), (4, 5), (4, 3.9), (0, 0.6), (0, 0), (4, 0)]),
    '3': G(4, [(0, 6), (3, 6), (4, 5), (4, 4.1), (3, 3.1), (1.2, 3.1)], [(3, 3.1), (4, 2.1), (4, 1), (3, 0), (0, 0)]),
    '4': G(4, [(3, 0), (3, 6), (0, 2.2), (0, 1.8), (4, 1.8)]),
    '5': G(4, [(4, 6), (0, 6), (0, 3.4), (3, 3.4), (4, 2.4), (4, 1), (3, 0), (0, 0)]),
    '6': G(4, [(4, 6), (1, 6), (0, 5), (0, 1), (1, 0), (3, 0), (4, 1), (4, 2.4), (3, 3.4), (0, 3.4)]),
    '7': G(4, [(0, 6), (4, 6), (4, 5), (1.6, 0)]),
    '8': G(4, [(1, 3.1), (0, 4.1), (0, 5), (1, 6), (3, 6), (4, 5), (4, 4.1), (3, 3.1), (1, 3.1), (0, 2.1), (0, 1), (1, 0), (3, 0), (4, 1), (4, 2.1), (3, 3.1)]),
    '9': G(4, [(0, 0), (3, 0), (4, 1), (4, 5), (3, 6), (1, 6), (0, 5), (0, 3.6), (1, 2.6), (4, 2.6)]),
}

PUNCT = {
    ' ': G(2.2),
    '.': G(0.6, d=[(0.3, 0)]),
    ',': G(0.8, [(0.5, 0.25), (0.5, 0), (0, -1.1)]),
    ':': G(0.6, d=[(0.3, 0), (0.3, 3.6)]),
    ';': G(0.8, [(0.5, 0.25), (0.5, 0), (0, -1.1)], d=[(0.5, 3.6)]),
    '!': G(0.6, [(0.3, 6), (0.3, 1.8)], d=[(0.3, 0)]),
    '\u203c': G(1.8, [(0.3, 6), (0.3, 1.8)], [(1.5, 6), (1.5, 1.8)], d=[(0.3, 0), (1.5, 0)]),
    '?': G(4, [(0, 5), (1, 6), (3, 6), (4, 5), (4, 4), (2, 2.6), (2, 1.8)], d=[(2, 0)]),
    '-': G(2.6, [(0, 2.9), (2.6, 2.9)]),
    '‐': G(2.6, [(0, 2.9), (2.6, 2.9)]),
    '–': G(4, [(0, 2.9), (4, 2.9)]),
    '—': G(6, [(0, 2.9), (6, 2.9)]),
    '−': G(4, [(0, 2.9), (4, 2.9)]),
    '_': G(4, [(0, -0.9), (4, -0.9)]),
    '(': G(1.4, [(1.4, 6.6), (0.3, 5.2), (0.3, 0.8), (1.4, -0.6)]),
    ')': G(1.4, [(0, 6.6), (1.1, 5.2), (1.1, 0.8), (0, -0.6)]),
    '[': G(1.4, [(1.4, 6.6), (0.2, 6.6), (0.2, -0.6), (1.4, -0.6)]),
    ']': G(1.4, [(0, 6.6), (1.2, 6.6), (1.2, -0.6), (0, -0.6)]),
    '{': G(1.8, [(1.8, 6.6), (0.9, 6.6), (0.9, 3.4), (0, 3)], [(0, 3), (0.9, 2.6), (0.9, -0.6), (1.8, -0.6)]),
    '}': G(1.8, [(0, 6.6), (0.9, 6.6), (0.9, 3.4), (1.8, 3)], [(1.8, 3), (0.9, 2.6), (0.9, -0.6), (0, -0.6)]),
    '/': G(3, [(0, -0.6), (3, 6.6)]),
    '\\': G(3, [(0, 6.6), (3, -0.6)]),
    '|': G(0.6, [(0.3, -1), (0.3, 7)]),
    '+': G(4, [(0, 2.9), (4, 2.9)], [(2, 0.9), (2, 4.9)]),
    '=': G(4, [(0, 1.9), (4, 1.9)], [(0, 3.9), (4, 3.9)]),
    '*': G(3, [(1.5, 6), (1.5, 3)], [(0.1, 5.2), (2.9, 3.8)], [(0.1, 3.8), (2.9, 5.2)]),
    "'": G(0.6, [(0.3, 6.4), (0.3, 4.6)]),
    '"': G(1.8, [(0.3, 6.4), (0.3, 4.6)], [(1.5, 6.4), (1.5, 4.6)]),
    '`': G(1.4, [(0, 7), (1.2, 6)]),
    '%': G(4, [(0, 0), (4, 6)], rect(0, 4.4, 1.3, 6), rect(2.7, 0, 4, 1.6)),
    '#': G(4, [(1.2, 0), (1.6, 6)], [(2.8, 0), (3.2, 6)], [(0, 2), (4, 2)], [(0, 4), (4, 4)]),
    '&': G(4, [(4, 0), (1, 4.2), (1, 5.2), (1.8, 6), (2.6, 6), (3.2, 5.2), (3.2, 4.6), (0, 2.2), (0, 1), (1, 0), (2.4, 0), (4, 2)]),
    '@': G(5, [(3.4, 2), (3.4, 4), (1.8, 4), (1.8, 2), (4.2, 2), (5, 3), (5, 5), (4, 6), (1, 6), (0, 5), (0, 1), (1, 0), (4, 0)]),
    '<': G(3.4, [(3.4, 5.2), (0, 2.9), (3.4, 0.6)]),
    '>': G(3.4, [(0, 5.2), (3.4, 2.9), (0, 0.6)]),
    '^': G(3, [(0, 4.4), (1.5, 6), (3, 4.4)]),
    '~': G(4, [(0, 2.6), (1, 3.4), (3, 2.4), (4, 3.2)]),
    '$': G(4, [(4, 5.2), (1, 5.2), (0, 4.4), (0, 3.6), (1, 2.9), (3, 2.9), (4, 2.2), (4, 1.4), (3, 0.6), (0, 0.6)], [(2, 6.6), (2, -0.6)]),
    '°': G(2, [(0.4, 5.9), (1.6, 5.9), (1.6, 4.7), (0.4, 4.7), (0.4, 5.9)]),
    '±': G(4, [(0, 3.4), (4, 3.4)], [(2, 1.4), (2, 5.4)], [(0, 0), (4, 0)]),
    '×': G(3.4, [(0, 1.2), (3.4, 4.6)], [(0, 4.6), (3.4, 1.2)]),
    '·': G(0.6, d=[(0.3, 2.9)]),
    '•': G(1.4, f=[[(0.7, 1.9), (1.4, 2.6), (1.4, 3.2), (0.7, 3.9), (0, 3.2), (0, 2.6)]]),
    '…': G(3.2, d=[(0.3, 0), (1.6, 0), (2.9, 0)]),
    '„': G(1.8, [(0.5, 0.25), (0.5, 0), (0, -1.1)], [(1.7, 0.25), (1.7, 0), (1.2, -1.1)]),
    '”': G(1.8, [(0.5, 6.4), (0.5, 6.1), (0, 5)], [(1.7, 6.4), (1.7, 6.1), (1.2, 5)]),
    '“': G(1.8, [(0, 5), (0, 5.3), (0.5, 6.4)], [(1.2, 5), (1.2, 5.3), (1.7, 6.4)]),
    '’': G(0.8, [(0.5, 6.4), (0.5, 6.1), (0, 5)]),
    '‘': G(0.8, [(0, 5), (0, 5.3), (0.5, 6.4)]),
    '«': G(3.4, [(1.6, 4.6), (0, 2.9), (1.6, 1.2)], [(3.4, 4.6), (1.8, 2.9), (3.4, 1.2)]),
    '»': G(3.4, [(0, 4.6), (1.6, 2.9), (0, 1.2)], [(1.8, 4.6), (3.4, 2.9), (1.8, 1.2)]),
    '→': G(5, [(0, 2.9), (4.6, 2.9)], [(3, 4.6), (4.8, 2.9), (3, 1.2)]),
    '←': G(5, [(5, 2.9), (0.4, 2.9)], [(2, 4.6), (0.2, 2.9), (2, 1.2)]),
    '↑': G(3.6, [(1.8, 0), (1.8, 5.6)], [(0, 4), (1.8, 5.8), (3.6, 4)]),
    '↓': G(3.6, [(1.8, 6), (1.8, 0.4)], [(0, 2), (1.8, 0.2), (3.6, 2)]),
    '⇧': G(4, [(1.2, 0), (1.2, 3), (0, 3), (2, 6), (4, 3), (2.8, 3), (2.8, 0), (1.2, 0)]),
    '⇩': G(4, [(1.2, 6), (1.2, 3), (0, 3), (2, 0), (4, 3), (2.8, 3), (2.8, 6), (1.2, 6)]),
    '▶': G(4, f=[[(0, 0.4), (0, 5.4), (4, 2.9)]]),
    '◀': G(4, f=[[(4, 0.4), (4, 5.4), (0, 2.9)]]),
    '➤': G(4.4, f=[[(0, 0.4), (1.4, 2.9), (0, 5.4), (4.4, 2.9)]]),
    '≈': G(4, [(0, 2), (1, 2.8), (3, 1.8), (4, 2.6)], [(0, 3.6), (1, 4.4), (3, 3.4), (4, 4.2)]),
    '∞': G(5, [(2.5, 2.9), (1.4, 4), (0.6, 4), (0, 3.4), (0, 2.4), (0.6, 1.8), (1.4, 1.8), (3.6, 4), (4.4, 4), (5, 3.4), (5, 2.4), (4.4, 1.8), (3.6, 1.8), (2.5, 2.9)]),
    '€': G(4, [(4, 6), (1.6, 6), (0.6, 5), (0.6, 1), (1.6, 0), (4, 0)], [(0, 3.6), (3, 3.6)], [(0, 2.4), (3, 2.4)]),
}

# Ékezetek: a betű fölé (nagybetűnél a sapkamagasság fölé) – x a jel közepéhez képest
ACC = {
    'acute': lambda cx, top: G(0, [(cx - 0.5, top + 0.4), (cx + 0.7, top + 1.5)]),
    'dacute': lambda cx, top: G(0, [(cx - 1.3, top + 0.4), (cx - 0.3, top + 1.5)], [(cx + 0.3, top + 0.4), (cx + 1.3, top + 1.5)]),
    'uml': lambda cx, top: G(0, d=[(cx - 0.9, top + 0.75), (cx + 0.9, top + 0.75)]),
}
ACCENTED = {
    'Á': ('A', 'acute'), 'É': ('E', 'acute'), 'Í': ('I', 'acute'), 'Ó': ('O', 'acute'),
    'Ö': ('O', 'uml'), 'Ő': ('O', 'dacute'), 'Ú': ('U', 'acute'), 'Ü': ('U', 'uml'), 'Ű': ('U', 'dacute'),
    'Ä': ('A', 'uml'), 'À': ('A', 'acute'), 'È': ('E', 'acute'), 'Ô': ('O', 'acute'), 'Õ': ('O', 'dacute'),
}

# ----------------------------------------------------------------------------------------------------------
# Saját piktogramok (6 rácsegység széles). Kódhely a magánterületen + a régi emoji(k), amiket kiváltanak.
# ----------------------------------------------------------------------------------------------------------
def circ(cx, cy, r, n=16, a0=0.0):
    return [(cx + r * math.cos(a0 + 2 * math.pi * i / n), cy + r * math.sin(a0 + 2 * math.pi * i / n)) for i in range(n)]


def ring(cx, cy, r, n=16, a0=0.0, a1=2 * math.pi):
    k = max(2, int(n * (a1 - a0) / (2 * math.pi)))
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / k), cy + r * math.sin(a0 + (a1 - a0) * i / k)) for i in range(k + 1)]


def star(cx, cy, r1, r2, n=5, a0=math.pi / 2):
    pts = []
    for i in range(n * 2):
        r = r1 if i % 2 == 0 else r2
        a = a0 + math.pi * i / n
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def wedge(cx, cy, r0, r1, a0, a1, n=6):
    out = [(cx + r1 * math.cos(a0 + (a1 - a0) * i / n), cy + r1 * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
    inn = [(cx + r0 * math.cos(a1 - (a1 - a0) * i / n), cy + r0 * math.sin(a1 - (a1 - a0) * i / n)) for i in range(n + 1)]
    return out + inn


D2R = math.pi / 180
ICONS = [
    # (kódhely, név, [régi jelek], rajz)
    (0xE000, 'skull', ['☠'], G(6, f=[[(1, 2.2), (0, 3.2), (0, 5), (1, 6), (5, 6), (6, 5), (6, 3.2), (5, 2.2)], [(1.4, 2.4), (1.4, 0.4), (4.6, 0.4), (4.6, 2.4)]],
                                       h=[[(0.9, 3.2), (0.9, 4.6), (2.6, 4.6), (2.6, 3.2)], [(3.4, 3.2), (3.4, 4.6), (5.1, 4.6), (5.1, 3.2)], [(2.6, 2.6), (3, 3.2), (3.4, 2.6)],
                                          [(2.2, 0.4), (2.2, 1.6), (2.6, 1.6), (2.6, 0.4)], [(3.4, 0.4), (3.4, 1.6), (3.8, 1.6), (3.8, 0.4)]])),
    (0xE001, 'warn', ['⚠'], G(6, [(0, 0.2), (3, 5.9), (6, 0.2), (0, 0.2)], [(3, 4.1), (3, 2.2)], d=[(3, 1.2)])),
    (0xE002, 'bio', ['☣'], G(6, ring(3, 4.4, 1.35), ring(1.75, 2.2, 1.35), ring(4.25, 2.2, 1.35), f=[circ(3, 2.9, 0.62, 8)])),
    (0xE003, 'check', ['✔', '✓'], G(6, [(0, 3.1), (2.1, 0.8), (6, 5.6)])),
    (0xE004, 'star', ['⭐', '★'], G(6, f=[star(3, 2.8, 3.2, 1.3)])),
    (0xE005, 'bolt', ['⚡'], G(5, f=[[(3.4, 6.2), (0.4, 2.6), (2.4, 2.6), (1.4, -0.4), (4.8, 3.6), (2.8, 3.6), (4.6, 6.2)]])),
    (0xE006, 'snow', ['❄'], G(6, [(3, 0), (3, 6)], [(0.4, 1.5), (5.6, 4.5)], [(0.4, 4.5), (5.6, 1.5)], [(2, 5.6), (3, 4.8), (4, 5.6)], [(2, 0.4), (3, 1.2), (4, 0.4)])),
    (0xE007, 'heart', ['❤'], G(6, f=[[(3, 0.2), (0, 3.2), (0, 4.9), (1.1, 6), (2.1, 6), (3, 5.1), (3.9, 6), (4.9, 6), (6, 4.9), (6, 3.2)]])),
    (0xE008, 'rad', ['☢'], G(6, f=[circ(3, 2.9, 0.6, 8), wedge(3, 2.9, 1.05, 3.0, 60 * D2R, 120 * D2R), wedge(3, 2.9, 1.05, 3.0, 180 * D2R, 240 * D2R), wedge(3, 2.9, 1.05, 3.0, 300 * D2R, 360 * D2R)])),
    (0xE009, 'gem', ['♦'], G(5, f=[[(2.5, -0.2), (0, 2.9), (2.5, 6), (5, 2.9)]])),
    (0xE00A, 'dot', ['●'], G(5, f=[circ(2.5, 2.9, 2.3, 12, math.pi / 12)])),
    (0xE00B, 'circle', ['○'], G(5, ring(2.5, 2.9, 2.2, 12))),
    (0xE00C, 'close', ['✕', '✖'], G(5, [(0.2, 0.6), (4.8, 5.2)], [(0.2, 5.2), (4.8, 0.6)])),
    (0xE00D, 'cycle', ['⟳', '♻'], G(6, ring(3, 2.9, 2.5, 16, 40 * D2R, 330 * D2R), f=[[(4.9, 4.9), (6.2, 2.9), (3.6, 3.4)]])),
    (0xE00E, 'menu', ['☰'], G(6, [(0, 5.4), (6, 5.4)], [(0, 2.9), (6, 2.9)], [(0, 0.4), (6, 0.4)])),
    (0xE00F, 'chain', ['⛓'], G(6, rect(0.2, 0.2, 3.6, 2.8), rect(2.4, 3.2, 5.8, 5.8), [(2.2, 2.2), (3.8, 3.8)])),
    (0xE010, 'save', ['⛁'], G(6, [(0, 0), (0, 6), (4.8, 6), (6, 4.8), (6, 0), (0, 0)], rect(1.6, 6, 4.2, 4.2), f=[rect(1.2, 0.6, 4.8, 2.8)])),
    (0xE011, 'up', ['⬆'], G(5, f=[[(2.5, 6.2), (0, 3.4), (1.6, 3.4), (1.6, 0), (3.4, 0), (3.4, 3.4), (5, 3.4)]])),
    (0xE012, 'keys', ['⌨'], G(7, rect(0, 0.4, 7, 5.4), [(1.6, 1.6), (5.4, 1.6)], d=[(1.2, 4.2), (2.6, 4.2), (4, 4.2), (5.4, 4.2), (1.8, 2.9), (3.2, 2.9), (4.6, 2.9)])),
    (0xE013, 'timer', ['⏱'], G(6, ring(3, 2.6, 2.6, 16), [(3, 2.6), (4.2, 3.8)], [(2.2, 6.1), (3.8, 6.1)])),
    (0xE014, 'hand', ['✋'], G(6, [(1.2, 2.2), (1.2, 5)], [(2.6, 2.6), (2.6, 6)], [(4, 2.6), (4, 5.8)], [(5.3, 2.4), (5.3, 4.8)], [(1.2, 2.2), (0, 3.4)],
                                    f=[[(1, 0), (0.9, 2.8), (5.5, 2.8), (5.2, 1), (4, 0)]])),
    (0xE015, 'wrench', ['\U0001f6e0', '\U0001f527'], G(6, [(0.6, 0.6), (3.6, 3.6)], [(3.2, 4.6), (3.2, 5.4), (4, 6.2), (5, 6.2), (4.2, 5), (4.8, 4.2), (6, 5), (6, 4), (5.2, 3.2), (4.4, 3.2)])),
    (0xE016, 'clip', ['\U0001f4cb'], G(5, [(1.2, 5.6), (0, 5.6), (0, 0), (5, 0), (5, 5.6), (3.8, 5.6)], [(1.2, 3.6), (3.8, 3.6)], [(1.2, 2.2), (3.8, 2.2)], f=[rect(1.4, 4.8, 3.6, 6.4)])),
    (0xE017, 'eye', ['\U0001f441'], G(7, [(0, 2.9), (1.6, 4.6), (5.4, 4.6), (7, 2.9), (5.4, 1.2), (1.6, 1.2), (0, 2.9)], f=[circ(3.5, 2.9, 1.15, 10)])),
    (0xE018, 'drop', ['\U0001fa78'], G(5, f=[[(2.5, 6.4), (0.2, 2.8), (0.2, 1.4), (1.2, 0.1), (3.8, 0.1), (4.8, 1.4), (4.8, 2.8)]], h=[[(3.4, 1.2), (3.9, 1.2), (3.9, 2.6), (3.4, 2.6)]])),
    (0xE019, 'phone', ['\U0001f4f1'], G(4, [(0.4, 0), (0.4, 6), (3.6, 6), (3.6, 0), (0.4, 0)], [(1.4, 5.1), (2.6, 5.1)], d=[(2, 0.9)])),
    (0xE01A, 'pad', ['\U0001f3ae'], G(7, [(1.4, 0.4), (0, 2), (0.6, 4.6), (6.4, 4.6), (7, 2), (5.6, 0.4), (4.4, 1.6), (2.6, 1.6), (1.4, 0.4)], [(1.2, 3.1), (2.8, 3.1)], [(2, 2.3), (2, 3.9)],
                                      d=[(4.8, 3.6), (5.6, 2.8)])),
    (0xE01B, 'burst', ['\U0001f4a5'], G(6, f=[star(3, 2.9, 3.2, 1.4, 8, 0.2)])),
    (0xE01C, 'target', ['\U0001f3af'], G(6, ring(3, 2.9, 2.8, 16), ring(3, 2.9, 1.5, 12), f=[circ(3, 2.9, 0.5, 8)])),
    (0xE01D, 'cup', ['\U0001f3c6'], G(6, [(1.2, 5.2), (0.2, 5.2), (0.2, 4), (1.4, 2.8)], [(4.8, 5.2), (5.8, 5.2), (5.8, 4), (4.6, 2.8)], [(3, 2), (3, 0.8)],
                                      f=[[(1, 6), (5, 6), (4.6, 3), (3.6, 2), (2.4, 2), (1.4, 3)], rect(1.4, -0.1, 4.6, 0.9)])),
    (0xE01E, 'film', ['\U0001f3ac'], G(6, rect(0, 0, 6, 3.8), [(0, 4.4), (6, 5.6)], [(1.8, 3.9), (2.8, 5.1)], [(3.8, 4.3), (4.8, 5.5)])),
    (0xE01F, 'shield', ['\U0001f6e1'], G(6, [(3, -0.1), (0.4, 1.6), (0.4, 5.4), (3, 6.1), (5.6, 5.4), (5.6, 1.6), (3, -0.1)], f=[[(3, 1.2), (1.6, 2.2), (1.6, 4.6), (3, 5)]])),
    (0xE020, 'run', ['\U0001f3c3'], G(6, [(3.2, 4.6), (2.4, 2.6), (3.8, 1.4), (4, 0)], [(2.4, 2.6), (1.2, 1.2), (0, 1)], [(0.6, 3), (1.8, 4.2), (3.2, 4.6), (4.2, 3.6), (5.4, 3.8)],
                                    f=[circ(4.1, 5.6, 0.7, 8)])),
    (0xE021, 'trash', ['\U0001f5d1'], G(6, [(0, 5), (6, 5)], [(2, 5), (2.4, 6), (3.6, 6), (4, 5)], [(0.8, 4.2), (1.3, 0), (4.7, 0), (5.2, 4.2)], [(2.3, 3.4), (2.3, 1)], [(3.7, 3.4), (3.7, 1)])),
    (0xE022, 'brick', ['\U0001f9f1'], G(6, rect(0, 0, 6, 6), [(0, 2), (6, 2)], [(0, 4), (6, 4)], [(3, 0), (3, 2)], [(1.5, 2), (1.5, 4)], [(4.5, 2), (4.5, 4)], [(3, 4), (3, 6)])),
    (0xE023, 'battery', ['\U0001f50b'], G(6, [(0, 0.8), (0, 5), (5.2, 5), (5.2, 0.8), (0, 0.8)], [(5.9, 2.2), (5.9, 3.6)], f=[rect(0.9, 1.7, 2.4, 4.1), rect(2.9, 1.7, 4.3, 4.1)])),
    (0xE024, 'leg', ['\U0001f9bf'], G(5, [(2, 6), (2.6, 3.4), (1.6, 0.6), (4.6, 0.6)], [(1.2, 6), (2.8, 6)], f=[circ(2.6, 3.4, 0.75, 8)])),
    (0xE025, 'flame', ['\U0001f525'], G(5, f=[[(2.2, 6.4), (3, 4.4), (3.8, 5), (4.8, 2.6), (4.6, 1), (3.6, 0), (1.4, 0), (0.2, 1), (0, 2.6), (0.8, 4)]], h=[[(2.4, 0.6), (1.6, 1.4), (1.8, 2.6), (2.6, 3.4), (3, 2.2), (3.4, 2.8), (3.6, 1.4), (3, 0.6)]])),
    (0xE026, 'cart', ['\U0001f6d2'], G(7, [(0, 6), (1.2, 6), (2.2, 2), (6, 2), (6.8, 4.8), (1.6, 4.8)], d=[(2.6, 0.4), (5.6, 0.4)])),
    (0xE027, 'barrier', ['\U0001f6a7'], G(7, rect(0, 2.4, 7, 5.4), [(1.2, 2.4), (2.6, 5.4)], [(3.4, 2.4), (4.8, 5.4)], [(5.6, 2.4), (6.8, 4.8)], [(1, 2.4), (1, 0)], [(6, 2.4), (6, 0)])),
    (0xE028, 'magnet', ['\U0001f9f2'], G(6, [(1, 6), (1, 2.6), (2, 1), (4, 1), (5, 2.6), (5, 6)], f=[rect(0.3, 4.8, 1.7, 6.3), rect(4.3, 4.8, 5.7, 6.3)])),
    (0xE029, 'sound', ['\U0001f50a'], G(7, ring(2.6, 2.9, 2.6, 16, -50 * D2R, 50 * D2R), ring(2.6, 2.9, 4.0, 16, -45 * D2R, 45 * D2R),
                                         f=[[(0, 1.8), (0, 4), (1.3, 4), (3.2, 5.6), (3.2, 0.2), (1.3, 1.8)]])),
    (0xE02A, 'vibrate', ['\U0001f4f3'], G(7, [(2, 0), (2, 6), (5, 6), (5, 0), (2, 0)], [(0.8, 5), (0, 4), (0.8, 3), (0, 2), (0.8, 1)], [(6.2, 5), (7, 4), (6.2, 3), (7, 2), (6.2, 1)])),
    (0xE02B, 'screen', ['\U0001f5a5'], G(7, rect(0, 1.8, 7, 6), [(3.5, 1.8), (3.5, 0)], [(1.6, 0), (5.4, 0)])),
]
ICON_BY_CP = {cp: g for cp, _n, _old, g in ICONS}


# ----------------------------------------------------------------------------------------------------------
# Vonás → sokszög
# ----------------------------------------------------------------------------------------------------------
def seg_poly(p, q, T, cham, e0, e1):
    (px, py), (qx, qy) = p, q
    dx, dy = qx - px, qy - py
    L = math.hypot(dx, dy)
    if L < 1e-6:
        dx, dy, L = 1.0, 0.0, 1.0
    dx, dy = dx / L, dy / L
    nx, ny = -dy, dx
    h = T / 2
    P0 = (px - dx * e0, py - dy * e0)
    Q0 = (qx + dx * e1, qy + dy * e1)
    c0 = min(cham, h * 0.9) if e0 > 0 else 0
    c1 = min(cham, h * 0.9) if e1 > 0 else 0

    def at(B, a, b):
        return (B[0] + dx * a + nx * b, B[1] + dy * a + ny * b)
    pts = [at(P0, 0, h - c0), at(P0, c0, h), at(Q0, -c1, h), at(Q0, 0, h - c1), at(Q0, 0, -(h - c1)), at(Q0, -c1, -h), at(P0, c0, -h), at(P0, 0, -(h - c0))]
    out = []
    for pt in pts:
        if not out or abs(out[-1][0] - pt[0]) > 0.5 or abs(out[-1][1] - pt[1]) > 0.5:
            out.append(pt)
    return out


def area(poly):
    return sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly))) / 2


def on_segment(pt, a, b, eps=0.02):
    (x, y), (ax, ay), (bx, by) = pt, a, b
    vx, vy = bx - ax, by - ay
    L2 = vx * vx + vy * vy
    if L2 < 1e-9:
        return math.hypot(x - ax, y - ay) < eps
    t = ((x - ax) * vx + (y - ay) * vy) / L2
    if t < -1e-6 or t > 1 + 1e-6:
        return False
    return math.hypot(ax + vx * t - x, ay + vy * t - y) < eps


class Style:
    def __init__(self, name, T, cham, stencil, xs, side):
        self.name, self.T, self.cham, self.stencil, self.xs, self.side = name, T, cham, stencil, xs, side


def contours_for(g, st, sx=1.0, sy=1.0, ox=0.0):
    """A jel kontúrjai betűegységben. sx/sy: kiskapitális/ékezet skála, ox: eltolás."""
    T = st.T
    k = U * st.xs * sx
    m = U * sy

    def P(pt):
        return (ox + st.side + T / 2 + pt[0] * k, pt[1] * m)
    polys, holes = [], []
    strokes = g['s']
    for i, s in enumerate(strokes):
        pts = [P(p) for p in s]
        closed = len(s) > 2 and abs(s[0][0] - s[-1][0]) < 1e-6 and abs(s[0][1] - s[-1][1]) < 1e-6
        for j in range(len(pts) - 1):
            e0 = e1 = T / 2
            if st.stencil and not closed:
                gap = T * 0.42
                for end, idx in ((0, 0), (1, len(s) - 1)):
                    if (end == 0 and j != 0) or (end == 1 and j != len(pts) - 2):
                        continue
                    pt = s[idx]
                    hit = any(on_segment(pt, o[a], o[a + 1]) for oi, o in enumerate(strokes) if oi != i for a in range(len(o) - 1))
                    if hit:
                        if end == 0:
                            e0 = -(T / 2 + gap)
                        else:
                            e1 = -(T / 2 + gap)
            polys.append(seg_poly(pts[j], pts[j + 1], T, st.cham, e0, e1))
    for d in g['d']:
        c = P(d)
        h = T * 0.62
        polys.append([(c[0] - h, c[1] + h * 0.45), (c[0] - h * 0.45, c[1] + h), (c[0] + h * 0.45, c[1] + h), (c[0] + h, c[1] + h * 0.45),
                      (c[0] + h, c[1] - h * 0.45), (c[0] + h * 0.45, c[1] - h), (c[0] - h * 0.45, c[1] - h), (c[0] - h, c[1] - h * 0.45)])
    for f in g['f']:
        polys.append([P(p) for p in (f[:-1] if f[0] == f[-1] else f)])
    for hh in g['h']:
        holes.append([P(p) for p in (hh[:-1] if hh[0] == hh[-1] else hh)])
    # TrueType: külső kontúr óramutató irányú (negatív terület y-felfelé), lyuk ellentétes
    out = [p if area(p) < 0 else p[::-1] for p in polys if len(p) >= 3]
    out += [p if area(p) > 0 else p[::-1] for p in holes if len(p) >= 3]
    return out


def advance(g, st, sx=1.0):
    return int(round(st.side * 2 + st.T + g['w'] * U * st.xs * sx))


def draw(pen, contours):
    for c in contours:
        pts = [(int(round(x)), int(round(y))) for x, y in c]
        pen.moveTo(pts[0])
        for p in pts[1:]:
            pen.lineTo(p)
        pen.closePath()


def build(st, family, out_path):
    glyphs, metrics, cmap = {}, {}, {}
    order = ['.notdef']

    def add(name, cp, contours, adv):
        pen = TTGlyphPen(None)
        draw(pen, contours)
        gl = pen.glyph()
        if contours:
            gl.flags[0] |= 0x40  # OVERLAP_SIMPLE: a vonások átfedhetik egymást
        glyphs[name] = gl
        metrics[name] = (adv, min((int(round(x)) for c in contours for x, _ in c), default=0))
        if cp is not None:
            cmap[cp] = name
        order.append(name)

    # .notdef: üres keret
    pen = TTGlyphPen(None)
    draw(pen, [rect(60, 0, 440, 700)[:-1][::-1], rect(120, 60, 380, 640)[:-1]])
    glyphs['.notdef'] = pen.glyph()
    metrics['.notdef'] = (500, 60)

    base = dict(LET)
    base.update(PUNCT)
    for ch, g in sorted(base.items()):
        add('u%04X' % ord(ch), ord(ch), contours_for(g, st), advance(g, st))
    # kisbetűk: kiskapitálisok
    SC_X, SC_Y = 0.9, 0.76
    for ch, g in sorted(LET.items()):
        if ch.isalpha():
            lc = ch.lower()
            add('u%04X' % ord(lc), ord(lc), contours_for(g, st, SC_X, SC_Y), advance(g, st, SC_X))
    # ékezetes betűk (nagy + kicsi)
    for ch, (b, acc) in sorted(ACCENTED.items()):
        for small in (False, True):
            g = LET[b]
            sx, sy = (SC_X, SC_Y) if small else (1.0, 1.0)
            cx = g['w'] / 2
            top = 6 * sy + (0.05 if small else 0.15)
            a = ACC[acc](cx, top)
            cont = contours_for(g, st, sx, sy) + contours_for(a, st, sx, 1.0)
            cc = ch.lower() if small else ch
            add('u%04X' % ord(cc), ord(cc), cont, advance(g, st, sx))
    # pontatlan i (ı) és ß helyett nincs; nem törő szóköz = szóköz
    sp = base[' ']
    add('u00A0', 0xA0, [], advance(sp, st))
    add('u202F', 0x202F, [], advance(sp, st) // 2)
    add('u2009', 0x2009, [], advance(sp, st) // 2)
    # piktogramok: ugyanaz a vonásvastagság, de sosem stencil (olvashatóság)
    ist = Style(st.name, st.T * 0.92, st.cham, False, 1.0, st.side)
    for cp, name, _old, g in ICONS:
        add('i_' + name, cp, contours_for(g, ist), advance(g, ist))

    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=960, descent=-260)
    fb.setupNameTable({'familyName': family, 'styleName': 'Regular', 'uniqueFontIdentifier': family + ' v23',
                       'fullName': family, 'psName': family.replace(' ', '') + '-Regular', 'version': 'Version 23.0',
                       'copyright': 'ALONE IN THE CORRIDOR: 1000 DAYS – a játék saját betűkészlete',
                       'licenseDescription': 'A játék része; a játékkal együtt szabadon terjeszthető.'})
    fb.setupOS2(sTypoAscender=960, sTypoDescender=-260, sTypoLineGap=0, usWinAscent=1000, usWinDescent=300,
                sxHeight=int(CAP * 0.76), sCapHeight=CAP, usWeightClass=700 if st.stencil else 600, achVendID='C1KD', fsType=0)
    fb.setupPost()
    fb.setupHead(unitsPerEm=UPM, created=0, modified=0)  # determinisztikus
    fb.font['head'].created = fb.font['head'].modified = 3786825600  # 2020-01-01, rögzített
    out_path.parent.mkdir(parents=True, exist_ok=True)
    fb.save(str(out_path))
    return len(order)


STYLES = [
    (Style('display', T=128, cham=46, stencil=True, xs=1.0, side=58), 'HollowMary', 'hollowmary-display.ttf'),
    (Style('text', T=90, cham=28, stencil=False, xs=0.86, side=48), 'HollowMary Text', 'hollowmary-text.ttf'),
]


def main():
    for st, fam, fn in STYLES:
        n = build(st, fam, OUT / fn)
        print(f'{fn}: {n} jel, {(OUT / fn).stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
