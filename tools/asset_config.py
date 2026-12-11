"""Melyik koncepcióképből mi lesz (spec 8.2). Minden koordináta a forráskép (1792×1008)
pixeleiben értendő: téglalap (x0, y0, x1, y1), kizáró jobb/alsó éllel; sokszög {'poly': [...]}.

Kulcsok egy kivágásnál (lásd build_assets.cut):
  region   a forrás vizsgált része (a címfelirat alatta/felette kimarad)
  tol      háttér-tűrés (alap 38); sötét rajznál kisebb
  bg       'fit' = színátmenetes háttér (szegélyre illesztett felület)
  holes    zárt háttérzsebek minimális területe (0 = ki)
  erase    törlendő téglalapok/sokszögek (címke, sorszám, torkolattűz)
  fill     felirat, amely a rajzba lóg: törlés + kitöltés a szomszédos pixelekből
  open     vékony nyúlványok (vezetővonal, villámszál) leválasztása r px-es nyitással
  keep     'largest' (alap) | 'all' | None
  clip     kézi körvonal-sokszög (ami kívül van, átlátszó)
  cells    animációs lapon durva cellák: a komponens a súlypontja szerinti cellába kerül
  clips    összeérő kockák kemény vágósokszögei
"""

QUALITY = 80

# ----------------------------------------------------------------------------- segédek


def right_of(x, y0=0, y1=1008):
    """Torkolattűz / sugár: minden törlése x-től jobbra."""
    return (x, y0, 1792, y1)


def band_clips(bounds, y0, y1, x0=0, x1=1792):
    """Összeérő kockák vágósokszögei. bounds: határvonalak balról jobbra; mindegyik
    [(y_kezdet, x), ...] lépcsős függőleges vonal (y0-tól lefelé)."""
    def line(b):
        pts = []
        for i, (ys, x) in enumerate(b):
            ye = b[i + 1][0] if i + 1 < len(b) else y1
            pts += [(x, max(ys, y0)), (x, ye)]
        return pts
    lines = [[(y0, x0)]] + bounds + [[(y0, x1)]]
    res = []
    for left, right in zip(lines, lines[1:]):
        res.append({'poly': line(right) + line(left)[::-1]})
    return res


# ----------------------------------------------------------------------------- szörnyek
# Minden szörny balra néz (a roncs felé). Célmagasság: ENEMY_RADIUS × 7 (index.html).

MONSTERS = {
    'spitter': dict(kind='sheet', src='anim_spitter.jpg', region=(0, 160, 1792, 640), expect=7,
                    anims={'walk': [0, 1, 2, 3], 'attack': [4, 5], 'ability': [6]}),
    # v28.4: a talp alatti sötétszürke padlóárnyék nélkül
    'lurker': dict(kind='sheet', src='anim_lurker.jpg', region=(0, 190, 1792, 640), expect=7,
                   unshadow=[(0, 604, 1450, 640)], shadow_lo=0, shadow_hi=95, shadow_sat=0.6,
                   anims={'walk': [0, 1, 2, 3], 'attack': [4, 5], 'ability': [6]}),
    'cyborg': dict(kind='sheet', src='anim_cyborg.jpg', region=(0, 0, 1792, 760), tol=20, expect=7, flip=True,
                   anims={'walk': [0, 1, 2, 3], 'attack': [4, 5], 'ability': [6]}),
    # v28.4: zárt sziluett alacsony tűréssel (a sötét, távoli lábak egyben maradnak), a lábak alatti fekete
    # padlóárnyék-ellipszis nélkül (dark_zones), a képesség-kocka előtti tojás-pöttyök nélkül
    'carrier': dict(kind='sheet', src='anim_carrier.jpg', region=(0, 90, 1792, 800), tol=12,
                    matte='close', hole_tol=0.6, holes=300, close_r=5,
                    dark_zones=[(0, 362, 1792, 430), (0, 746, 1792, 800)], erase=[(1100, 618, 1242, 648)],
                    cells=[(140, 90, 500, 420), (520, 90, 880, 420), (900, 90, 1260, 420), (1270, 90, 1620, 420),
                           (100, 500, 470, 800), (470, 500, 900, 800), (1200, 500, 1640, 800)],
                    anims={'walk': [0, 1, 2, 3], 'attack': [4, 5], 'ability': [6]}),
    'snail': dict(kind='sheet', src='anim_snail.jpg', region=(0, 100, 1792, 780),
                  cells=[(0, 100, 380, 420), (380, 100, 736, 420), (736, 100, 1092, 420), (1092, 100, 1460, 420),
                         (690, 470, 1040, 780), (1040, 470, 1460, 780), (1460, 470, 1792, 780)],
                  anims={'walk': [0, 1, 2, 3], 'attack': [4, 5], 'ability': [6]}),
    'screamer': dict(kind='sheet', src='anim_screamer.jpg', matte='close', hole_tol=0.35, holes=1500, region=(0, 212, 1792, 885),
                     erase=[(0, 505, 1792, 535)],
                     cells=[(40, 212, 460, 505), (460, 212, 900, 505), (900, 212, 1320, 505), (1320, 212, 1760, 505),
                            (0, 595, 436, 885), (436, 595, 920, 885), (920, 595, 1760, 885)],
                     anims={'walk': [0, 1, 2, 3], 'attack': [4, 5], 'ability': [6]}),
    'wraith': dict(kind='sheet', src='anim_wraith.jpg', region=(0, 225, 1792, 850),
                   cells=[(30, 225, 280, 480), (280, 225, 525, 480), (525, 225, 775, 480), (775, 225, 1020, 480),
                          (1020, 225, 1378, 480), (1378, 225, 1780, 480), (1150, 585, 1500, 850)],
                   anims={'walk': [0, 1, 2, 3], 'attack': [4, 5], 'ability': [6]}),
    # v28.4: zárt sziluett – a sötét, távoli lábak nem töredeznek szét; a 3. kocka hátsó lábfeje 959-ig tart
    'hound': dict(kind='sheet', src='anim_hound.jpg', region=(0, 240, 1792, 545),
                  matte='close', hole_tol=0.5, holes=300, close_r=4,
                  clips=band_clips([[(240, 338), (372, 405)],
                                    [(240, 612), (378, 660), (445, 598)],
                                    [(240, 918), (378, 975), (425, 959)],
                                    [(240, 1196), (440, 1160)],
                                    [(240, 1497)]], 240, 545),
                  anims={'walk': [0, 1, 2, 3], 'attack': [4, 5]}),
    # v28.4: a régió feljebb kezdődik (a 3. kocka potroha nem vágódik le), a felső sor sorszámai törölve
    'spider': dict(kind='sheet', src='anim_spider.jpg', region=(0, 22, 1792, 830),
                   erase=[(30, 355, 95, 410), (895, 355, 955, 410), (85, 605, 365, 670),
                          (30, 15, 80, 62), (450, 15, 500, 62), (900, 15, 950, 62), (1355, 15, 1410, 62)],
                   cells=[(0, 40, 450, 345), (450, 40, 770, 345), (880, 40, 1150, 345), (1290, 40, 1792, 345),
                          (300, 360, 880, 590), (880, 360, 1400, 590), (380, 590, 740, 830)],
                   anims={'walk': [0, 1, 2, 3], 'attack': [4, 5], 'ability': [6]}),
    'kraken': dict(kind='sheet', src='anim_kraken.jpg', region=(0, 160, 1792, 630),
                   matte='close', hole_tol=0.5, holes=300, close_r=4,  # v28.4: a sötét láb-rész nem töredezik
                   erase=[(256, 160, 273, 630), (526, 160, 546, 630), (1075, 160, 1098, 630)],
                   cells=[(0, 160, 262, 630), (262, 160, 528, 630), (528, 160, 790, 630),
                          (790, 160, 1090, 630), (1090, 160, 1390, 630), (1390, 160, 1792, 630)],
                   anims={'walk': [0, 1, 2], 'attack': [3, 4], 'ability': [5]}),
    # v29.10 (tulajdonosi rajz, „LEVIATHAN HORROR – részletes mozgási fázisok”): csápos, páncélos ezerlábú-féreg.
    # Két lap (2576×1449): A = 1–6. fázis (kúszás), B = 7–12. fázis + trófeafej; B rajza kisebb, ezért zoom.
    # A régi koponyás Leviathan: anim_boss_skull_old.jpg, monster_boss_skull_old.jpg (nem használt).
    'boss': dict(kind='frames', common=dict(matte='close', hole_tol=0.35, holes=1500, close_r=5, anchor='bone', anchor_off=260),
                 anims={'walk': [dict(src='leviathan_src_a.jpg', region=(70, 120, 840, 590)),      # 1. kiinduló helyzet
                                 dict(src='leviathan_src_a.jpg', region=(880, 120, 1710, 590)),     # 2. csápok rögzítése
                                 dict(src='leviathan_src_a.jpg', region=(1770, 90, 2490, 580)),     # 3. páncél összehúzódás
                                 dict(src='leviathan_src_a.jpg', region=(80, 740, 870, 1170)),      # 4. hajtómű-impulzus
                                 dict(src='leviathan_src_a.jpg', region=(860, 760, 1730, 1170)),    # 5. hullámzó előretörés
                                 dict(src='leviathan_src_a.jpg', region=(1690, 760, 2520, 1170))],  # 6. teljes kiterjedés
                        'attack': [dict(src='leviathan_src_b.jpg', region=(90, 180, 590, 670), zoom=1.4, anchor=240),     # 7. ágaskodás
                                   dict(src='leviathan_src_b.jpg', region=(590, 240, 1170, 650), zoom=1.4)],  # 8. támadó csapás
                        'ability': [dict(src='leviathan_src_a.jpg', region=(80, 740, 870, 1170)),             # 4. izzó hajtómű
                                    dict(src='leviathan_src_b.jpg', region=(590, 740, 1160, 1170), zoom=1.4)],  # 11. földbe fúródás
                        'curl': [dict(src='leviathan_src_b.jpg', region=(95, 765, 525, 1185), zoom=0.95)]}),  # 10. védekező összegömbölyödés (v29.12: páncélgolyó a dühben)
    'tower': dict(kind='sheet', src='anim_tower.jpg', matte='close', hole_tol=0.35, holes=1500, region=(0, 20, 1792, 855),
                  erase=[(40, 365, 95, 430), (470, 365, 525, 430), (915, 365, 972, 430), (1350, 365, 1408, 430),
                         (40, 773, 95, 840), (596, 773, 652, 840), (1120, 773, 1175, 840)],
                  cells=[(60, 20, 450, 440), (450, 20, 880, 440), (880, 20, 1320, 440), (1320, 20, 1792, 440),
                         (0, 450, 560, 855), (560, 450, 1080, 855), (1080, 450, 1792, 855)],
                  anims={'walk': [0, 1, 2, 3], 'attack': [4, 5], 'ability': [6]}),
    # bábok: egyetlen koncepciókép, a mozgást a játék kódból adja
    # v25: matte='close' = zárt sziluett sötét háttéren (nincs lyuk, nem foszlik szét a test)
    'swarmer': dict(kind='single', src='monster_swarmer.jpg', region=(0, 0, 1792, 716), matte='close', hole_tol=0.35, holes=1500, close_r=6),
    'brute': dict(kind='single', src='monster_brute.jpg', region=(0, 0, 1792, 758), matte='close', hole_tol=0.35, holes=1500),
    'larva': dict(kind='single', src='monster_larva.jpg', region=(0, 0, 1792, 660)),
    'bomber': dict(kind='single', src='monster_bomber.jpg', region=(0, 0, 1792, 688), keep='largest', merge=4),  # v25: rajzolt mozgásvonalak nélkül
    'twin': dict(kind='single', src='monster_twin.jpg', region=(0, 0, 1792, 750), matte='close', hole_tol=0.35, holes=1500),
    'bloat': dict(kind='single', src='monster_bloat.jpg', region=(0, 0, 1792, 755)),
    'stalker': dict(kind='single', src='monster_stalker.jpg', region=(0, 0, 1792, 758),
                    unshadow=[(0, 600, 1792, 760)], shadow_hi=248, keep='largest', merge=4,  # v25: padlóárnyék nélkül
                    shadow_lo=40, shadow_sat=0.1, shadow_touch=True),  # v28.4: a sötétebb ecsetvonások is, a karmok maradnak
}

# ----------------------------------------------------------------------------- főhős
# anim_hero.jpg: panelekbe rendezett kockák; minden kocka saját kivágással (a panelkeret és
# a sorszám kimarad). A járás alatti romot kézi körvonal vágja le.

HERO_WALK_CLIP = [
    [(700, 133), (880, 133), (880, 262), (835, 262), (852, 300), (850, 326), (790, 326), (785, 300), (760, 300),
     (752, 326), (712, 326), (712, 300), (700, 262)],
    [(960, 100), (1130, 100), (1130, 262), (1075, 262), (1095, 300), (1088, 312), (1060, 323), (1035, 323),
     (1030, 300), (1010, 300), (1005, 326), (972, 326), (965, 262)],
    [(1215, 100), (1390, 100), (1390, 262), (1330, 262), (1352, 298), (1352, 321), (1295, 321), (1290, 300),
     (1268, 300), (1262, 326), (1222, 326), (1220, 262)],
    [(1465, 100), (1650, 100), (1650, 262), (1585, 262), (1608, 300), (1606, 326), (1550, 326), (1540, 300),
     (1520, 300), (1512, 326), (1476, 326), (1470, 262)],
]


def _walk(i):
    xs = [p[0] for p in HERO_WALK_CLIP[i]]
    return {'region': (min(xs), 100, max(xs), 330), 'clip': HERO_WALK_CLIP[i], 'tol': 18,
            'decolor': [(min(xs), 255, max(xs), 330)], 'decolor_lum': 50, 'decolor_sat': 0.2,
            'thin_zone': [(min(xs), 290, max(xs), 330)], 'thin_r': 3}


# a lövés-kocka beégetett puskája a két kézzel és alkarral (az arc kimarad)
_GUN0 = [(112, 497), (140, 496), (150, 481), (177, 480), (179, 487), (204, 485), (210, 480), (215, 489), (234, 493),
         (234, 505), (212, 507), (200, 514), (180, 519), (179, 529), (163, 529), (150, 523), (128, 529), (112, 523)]

# v29.8: a sisaklámpa fénycsóvája a lencse kerek pereme mentén törölve (nem egyenes vágás)
_T3_BEAM = [(1792, 20), (1037, 20), (1038, 57), (1049, 62), (1054, 67), (1057, 72), (1059, 77), (1061, 82), (1062, 87), (1063, 92), (1063, 97), (1064, 102), (1064, 107), (1064, 112), (1063, 117), (1063, 122), (1062, 127), (1061, 132), (1059, 137), (1057, 142), (1054, 147), (1049, 152), (1038, 157), (1037, 205), (1792, 205)]

HERO = {
    'height': 220,
    'sheet_tiers': ['t0', 't1'],
    'sheet': {
        'src': 'anim_hero.jpg',
        'common': {'tol': 30, 'bg': [(0, 0, 0)]},
        'frames': {
            'idle': [(40, 131, 180, 360), (225, 125, 350, 360), (395, 125, 525, 360)],
            'walk': [_walk(0), _walk(1), _walk(2), _walk(3)],
            'fire': [(40, 452, 245, 644), {'region': (270, 452, 540, 644), 'erase': [(463, 465, 540, 525)]}],
            'grenade': [(575, 452, 745, 644), (770, 452, 940, 644), (960, 452, 1175, 644)],
            'adren': [{'region': (1300, 458, 1480, 643), 'zoom': 0.62},
                      {'region': (1540, 458, 1720, 643), 'zoom': 0.62}],
            'hit': [(60, 735, 290, 882)],
            'death': [(415, 735, 640, 885), (660, 740, 890, 885), (905, 780, 1210, 882)],
            'fear': [(1380, 735, 1560, 892)],
        },
        # a beégetett puska (a későbbi forgó kar ezt takarja ki) és a váll, forráskoordinátában
        'fire_meta': [
            {'gun': _GUN0, 'shoulder': (104, 497)},
            {'gun': [(x + 236, y) for x, y in _GUN0], 'shoulder': (340, 497)},
        ],
        'shoulder': (('fire', 0), (104, 497)),
    },
    'tiers': {
        # v29.8: a lábak nincsenek levágva (a régió a talpak alá ér, a felirat-tábla teteje törölve), vastag sötét körvonal
        't2': dict(src='hero_t2.jpg', region=(0, 0, 1792, 789), erase=[(0, 782, 640, 789), (1090, 782, 1792, 789)],
                   shoulder=(860, 230), defringe=3, outline=(3, (18, 12, 10))),
        't3': dict(src='hero_t3.jpg', region=(0, 0, 1792, 780), tol=12, holes=0, bg='fit',
                   # v28.4/v29.8: a fénycsóva a lencse pereme után (x≥1063) törölve, a lámpa kerek marad; alatta a por és a tábla
                   erase=[{'poly': _T3_BEAM}, (1015, 205, 1792, 740), (1045, 740, 1792, 780), (0, 720, 558, 780)],
                   dark_floor=[(558, 758, 1045, 780), {'poly': [(772, 560), (828, 560), (830, 780), (762, 780)]}], dark_floor_thr=24,
                   keep='largest', merge=4, shoulder=(880, 260),
                   lamp=(1040, 107), outline=(3, (18, 12, 10))),
        't4': dict(src='hero_t4.jpg', region=(0, 0, 1792, 758), shoulder=(900, 250)),
        't5': dict(src='hero_t5.jpg', region=(0, 0, 1792, 800), tol=12, holes=0, bg='fit', shoulder=(890, 200),
                   outline=(3, (18, 12, 10))),
        't6': dict(src='hero_t6.jpg', region=(0, 0, 1792, 760), shoulder=(1100, 300)),
        't7': dict(src='hero_t7.jpg', region=(0, 0, 1792, 740), shoulder=(950, 230),
                   matte='close', hole_tol=0.5, holes=300, close_r=4),  # v28.4: zárt sziluett, nincs átlátszó rés a csontokon
    },
}

# ----------------------------------------------------------------------------- fegyverek
# Mind jobbra néz. grip = a markolat teteje (ahol a kéz fog), muzzle = a cső vége.

_W = dict(tol=16, open=2)


def _wp(name, region_bottom, grip, muzzle, erase=(), fill=(), **kw):
    d = dict(_W, src='weapon_%s.jpg' % name, region=(0, 0, 1792, region_bottom), grip=grip, muzzle=muzzle,
             erase=list(erase), fill=list(fill))
    d.update(kw)
    return d


WEAPONS = {
    'antimatter': _wp('antimatter', 690, (270, 500), (1710, 380)),
    'arc_lance': _wp('arc_lance', 700, (250, 318), (1770, 366),
                     erase=[(165, 440, 320, 590), (1500, 450, 1730, 600)]),
    'auto_shotgun': _wp('auto_shotgun', 700, (240, 450), (1720, 240)),
    'bio_cannon': _wp('bio_cannon', 790, (250, 480), (1300, 510),
                      erase=[(1460, 0, 1792, 800),
                             {'poly': [(1340, 450), (1460, 445), (1460, 800), (1380, 800), (1380, 600), (1340, 570)]},
                             (1340, 150, 1530, 300), (40, 455, 200, 530)]),
    'chain_tesla': _wp('chain_tesla', 700, (370, 490), (1580, 370),
                       erase=[right_of(1592), (60, 555, 285, 640), (1450, 100, 1700, 232)]),
    'cluster_mortar': _wp('cluster_mortar', 700, (230, 470), (1690, 320)),
    'cryo_burst': _wp('cryo_burst', 700, (420, 500), (1400, 340),
                      erase=[right_of(1470), (170, 630, 320, 700), (1300, 580, 1450, 650)]),
    'dragon_breath': _wp('dragon_breath', 705, (230, 440), (1510, 316),
                         erase=[right_of(1515), (285, 630, 440, 705), (1360, 530, 1520, 605)]),
    'flamethrower': _wp('flamethrower', 700, (570, 490), (1510, 350),
                        erase=[right_of(1515), (680, 620, 800, 700), (1310, 570, 1480, 640)]),
    'harpoon': _wp('harpoon', 700, (330, 430), (1270, 276), open=0,
                   erase=[(125, 150, 245, 220), {'poly': [(236, 195), (250, 195), (305, 262), (290, 272)]},
                          (1285, 150, 1440, 220), {'poly': [(1290, 212), (1310, 212), (1285, 255), (1268, 250)]}]),
    'hyper_railgun': _wp('hyper_railgun', 700, (390, 450), (1560, 410),
                         erase=[right_of(1565), (55, 580, 200, 665), (1530, 580, 1700, 660),
                                {'poly': [(160, 445), (186, 445), (152, 600), (126, 600)]},
                                {'poly': [(1495, 525), (1515, 520), (1560, 592), (1538, 598)]}],
                         fill=[(145, 322, 250, 368)]),
    'ion_storm': _wp('ion_storm', 700, (320, 440), (1490, 326),
                     erase=[right_of(1495), (360, 610, 490, 690)]),
    'laser_gatling': _wp('laser_gatling', 700, (270, 440), (1680, 420),
                         erase=[(90, 80, 230, 200), (1400, 100, 1620, 200),
                                {'poly': [(225, 180), (245, 180), (305, 248), (290, 258)]},
                                {'poly': [(1395, 185), (1418, 192), (1360, 272), (1338, 268)]}]),
    'minigun': _wp('minigun', 700, (270, 570), (1600, 446),
                   erase=[(115, 575, 190, 620), (1612, 425, 1765, 470)]),
    'nail_gun': _wp('nail_gun', 702, (430, 470), (1480, 300),
                    erase=[right_of(1485), (1300, 140, 1470, 205)]),
    'napalm_mortar': _wp('napalm_mortar', 700, (200, 410), (1720, 316), tol=10, holes=0, open=0, keep='all',
                         min_area=3000,
                         erase=[(305, 440, 410, 468)], fill=[(345, 350, 415, 392), (1475, 362, 1655, 410)]),
    'pipe_shotgun': _wp('pipe_shotgun', 700, (290, 470), (1410, 320), erase=[right_of(1412)]),
    'plasma_cannon': _wp('plasma_cannon', 670, (300, 420), (1360, 366),
                         erase=[right_of(1365), (1140, 520, 1330, 580), (185, 640, 265, 680)]),
    'pulse_rifle': _wp('pulse_rifle', 700, (480, 440), (1570, 355),
                       erase=[right_of(1580), (1460, 80, 1740, 190), (120, 615, 320, 670),
                              {'poly': [(300, 650), (320, 662), (420, 578), (402, 566)]},
                              {'poly': [(1458, 175), (1482, 186), (1425, 258), (1400, 252)]},
                              (1440, 170, 1540, 238)]),
    'quad_rocket': _wp('quad_rocket', 700, (500, 490), (1450, 376),
                       erase=[(1462, 345, 1700, 425), (215, 585, 350, 650), (338, 605, 438, 640)]),
    'revolver': _wp('revolver', 760, (380, 400), (1580, 280),
                    erase=[(30, 670, 175, 740), (1590, 420, 1770, 545),
                           {'poly': [(1578, 345), (1598, 345), (1628, 470), (1603, 470)]}]),
    'rocket_launcher': _wp('rocket_launcher', 700, (240, 440), (1360, 346),
                           erase=[right_of(1365), (50, 565, 180, 640), (1320, 550, 1510, 625)]),
    'saw_launcher': _wp('saw_launcher', 700, (400, 480), (1170, 330),
                        erase=[right_of(1185), (90, 640, 235, 705)], fill=[(1112, 362, 1185, 388)]),
    'singularity': _wp('singularity', 700, (420, 440), (1400, 316),
                       erase=[right_of(1405), (90, 490, 210, 555)]),
    'smg_9mm': _wp('smg_9mm', 660, (590, 440), (1750, 250),
                   erase=[(1570, 325, 1730, 440), (280, 490, 410, 560), (405, 510, 478, 540)]),
    'sun_lance': _wp('sun_lance', 700, (310, 440), (1280, 346),
                     erase=[right_of(1290), (440, 585, 630, 675), (1180, 585, 1410, 675),
                            {'poly': [(360, 515), (378, 510), (458, 588), (440, 600)]},
                            {'poly': [(1203, 480), (1226, 480), (1252, 592), (1228, 597)]}]),
}

# ----------------------------------------------------------------------------- tornyok, csapdák, roncs

TURRETS = {
    'mg': dict(src='turret_mg.jpg', region=(0, 0, 1792, 690), tol=12, keep='all', min_area=3000),
    'laser': dict(src='turret_laser.jpg', region=(0, 0, 1792, 640), tol=16, erase=[(1300, 0, 1792, 330)]),
    'tesla': dict(src='turret_tesla.jpg', region=(0, 0, 1792, 730), tol=16),
    'flame': dict(src='turret_flame.jpg', region=(0, 0, 1792, 690), tol=16, erase=[(0, 0, 520, 330)], flip=True,
                  unflip=[(1192, 302, 1322, 442)]),
}

TRAPS = {
    'spike': dict(src='trap_spike.jpg', region=(0, 0, 1792, 640), tol=16),
    'fence': dict(src='trap_fence.jpg', region=(0, 0, 1792, 620), tol=16),
    'acid': dict(src='trap_acid.jpg', region=(0, 0, 1792, 690), tol=16, erase=[(675, 0, 1115, 372)]),
    'mine': dict(src='trap_mine.jpg', region=(0, 0, 1792, 665), tol=16,
                 clip=[(0, 0), (870, 0), (870, 298), (940, 330), (990, 350), (1022, 372), (1036, 400), (1040, 470),
                       (1080, 515), (1080, 665), (0, 665)]),
}

WRECK = {
    'intact': dict(src='wreck_intact.jpg', region=(0, 170, 1500, 822), tol=20, bg='fit', holes=0,
                   clip=[(0, 170), (1338, 170), (1338, 330), (1342, 560), (1330, 650), (1300, 690), (1330, 720),
                         (1425, 765), (1490, 822), (0, 822)]),
}


BG = {
    'far_machines': dict(src='bg_far_machines.jpg', region=(0, 0, 1792, 925)),
    'midground': dict(src='bg_midground.jpg', region=(0, 0, 1792, 895)),
    'ground': dict(src='bg_ground.jpg', region=(0, 0, 1792, 905)),
    'water': dict(src='bg_water.jpg', region=(0, 0, 1792, 760)),
    # főmenü háttere: a teljes helyszín-koncepció, a feliratdobozok nélkül (fent és lent levágva)
    'full_concept': dict(src='bg_full_concept.jpg', region=(0, 168, 1792, 828)),
    # v20 bevezető animáció jelenetei (feliratdobozok nélkül, kisebb méretben)
    'intro_corridor': dict(src='bg_corridor_menu.jpg', region=(0, 0, 1792, 770), width=960, quality=72),
    'intro_screamer': dict(src='monster_screamer.jpg', region=(60, 40, 1560, 800), width=960, quality=72),
    'intro_kraken': dict(src='monster_kraken.jpg', region=(180, 30, 1560, 750), width=960, quality=72),
    'intro_boss': dict(src='monster_boss.jpg', region=(0, 0, 1792, 870), width=960, quality=72),  # v29.10: az új, csápos Leviathan (a „LEVIATHAN HORROR – Alternatív” felirat alatta kimarad)
    # v29.1: a menedék belseje (tulajdonosi kép, magyar táblákkal: tools/build_shelter.py); sötét = áll az aggregátor
    'shelter_dark': dict(src='shelter_dark.jpg', width=1600, quality=70),
    'shelter_lit': dict(src='shelter_lit.jpg', width=1600, quality=70),
}

DECOR = {
    'industrial': dict(src='decor_industrial.jpg', region=(0, 0, 1792, 775), tol=22, min_area=9000, expect=16,
                       scale=0.6),
    'horror_swamp': dict(src='decor_horror_swamp.jpg', region=(0, 0, 1792, 765), min_area=10000, expect=20,
                         scale=0.6),
}

# v22.3: a klasszikus űrhajós kapu darabjai – saját rajz (tools/build_gate.py), RGBA, háttér-eltávolítás nélkül
# height: az atlaszban tárolt magasság (forráspixel → kicsinyítve); a játék HD.scaled-del méretezi
GATE = {
    'pillar': dict(src='gate_pillar.png', height=520),
    'header': dict(src='gate_header.png', height=104),
    'sill': dict(src='gate_sill.png', height=80),
    'wing_top': dict(src='gate_wing_top.png', height=260),
    'wing_bot': dict(src='gate_wing_bot.png', height=260),
    'cylinder': dict(src='gate_cylinder.png', height=200),
    'lever_base': dict(src='gate_lever_base.png', height=104),
    'lever_rod': dict(src='gate_lever_rod.png', height=120),
    'shaft': dict(src='gate_shaft.png', height=170),
    'ceiling': dict(src='gate_ceiling.png', height=64),
    'mount_base': dict(src='gate_mount_base.png', height=36),
}

# v22.5: a biomok kellékei – saját rajz (tools/build_biome_props.py), RGBA
PROPS = {k: dict(src='prop_%s.png' % k, height=h) for k, h in (
    ('pipes', 150), ('gauge', 110), ('cryopod', 190), ('hook', 200), ('growtank', 190), ('bunk', 130),
    ('lockers', 150), ('tendril', 210), ('reactor', 260))}

# v29.10: a Leviathan feje trófeaként (tulajdonosi rajz, 2. lap jobb oldala): a teljes pajzs a fával és a fémkerettel.
# A tábla saját feliratát a játék egy üres sárgaréz lappal takarja (TROPHY_PLATE az index.html-ben).
TROPHY = {
    'leviathan': dict(src='leviathan_src_b.jpg', region=(1730, 215, 2490, 1265), tol=30),
}

CONFIG = {
    'quality': QUALITY,
    'scale': 1.0,
    'monster_mult': 7,
    'monsters': MONSTERS,
    'hero': HERO,
    'weapons': WEAPONS,
    'weapon_height': 90,
    'turrets': TURRETS,
    'turret_height': 200,
    'traps': TRAPS,
    'trap_height': 140,
    'wreck': WRECK,
    'wreck_height': 560,
    'bg': BG,
    'bg_width': 1280,
    'decor': DECOR,
    'gate': GATE,
    'props': PROPS,
    'trophy': TROPHY,
    'trophy_height': 300,
}
