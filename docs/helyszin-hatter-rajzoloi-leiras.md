# Helyszín, háttér, dekor – rajzolói leírás (ALONE IN THE CORRIDOR: 1000 DAYS)

## A helyszín története

Az **ISV Hollow Mary** teherűrhajó lezuhant, és egy elárasztott, elhagyott ipari létesítménybe csapódott be. A raktérből kiszabadult a fertőzés: hús, nyálka, szörnyek. **R. Voss** a roncs tetején rendezkedett be, és onnan védekezik 1000 napon át. A szörnyek jobbról, a létesítmény mélyéből jönnek.

> A „létesítmény + mocsaras víz” helyszín **javaslat**: a referenciakép alapján így illik össze a hajó, az ipari háttér és a víztükör. Ha máshova képzeled (idegen bolygó, dzsungel, város), szólj.

**Hangulat:** gritty, sötét ipari sci-fi és hentelős horror. Rozsda, veszélycsíkok, konténerek, lüktető húsnövések, nyálka, vér. Mérgező zöld köd, hideg kék-zöld fények, néhány vészjelző piros és narancs fénypont.

## Képernyő-elrendezés (fekvő, telefon + laptop)

```
┌───────────────────────────────────────────────────────────────────────┐
│ [HUD]                    ⚠ RIASZTÁS ⚠                          [Cr]   │
│      távoli háttér: gerendák, csövek, gépek (lassan mozog)            │
│  ◉torony   [R. VOSS]                                                  │
│ ┌╱‾‾‾‾‾‾‾‾‾‾‾‾‾‾╲┐◉torony                                             │
│ │   ROMOS HAJÓ   │█   ← talaj: itt jönnek a szörnyek és itt vannak    │
│ │  (bal ~25%)    │█      a csapdák/tornyok                            │
│ └────────────────┘▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
│ ~~~~~~~~~~~~~~~~~~~ víztükör (tükröződés, hullámzás) ~~~~~~~~~~~~~~~~ │
└───────────────────────────────────────────────────────────────────────┘
```

- **Képarány:** 16:9-re rajzold, de bal és jobb oldalon legyen **kb. 15% ráhagyás**, hogy 20:9-es telefonon se legyen üres szél. Biztonságos tartomány a 16:9-es közép.
- **Felbontás:** legalább **2560×1440**, rétegenként külön PNG.
- **Függőleges sávok** (a képmagasság arányában, kb.):
  - 0–12% HUD-sáv: sötétebb legyen, ne legyen ott fontos részlet;
  - 12–55% háttér;
  - 55–82% talaj, itt mozognak a szörnyek;
  - 82–100% víz.
- A talaj **mélységben is bejárható** (a szörnyek fel-le is mozognak rajta), ezért kicsit felülnézetes, perspektivikus padló kell, nem egyetlen vonal.

## Rétegek (parallaxhoz, hátulról előre)

| Réteg | Tartalom | Megjegyzés |
|---|---|---|
| 1. Égbolt/mennyezet | A létesítmény sötét teteje, lelógó kábelek, beszakadt rész, rajta át halvány fény. | Legsötétebb, legkevesebb kontraszt, **nincs vastag körvonal**. |
| 2. Távoli gépek | Acélgerendák, csőhálózat, szellőzők, darupálya, távoli gépcsarnok. | Halvány, ködbe vesző. |
| 3. Középtér | Betonpanelek, kopott falak, létrák, vészlámpák, terminálok, hajóroncs-darabok. | Közepes kontraszt, puhább körvonal. |
| 4. Talaj | Rácsos fémjárda, betonlapok, sár, vér- és nyálkafoltok, sínek. | A szörnyek ezen járnak; tiszta, olvasható felület kell. |
| 5. Előtér-dekor | Közeli kábelek, gyökerek, növények, csonkok a kép alján és szélein. | Részben kilóg a képből, sötét sziluett; ez is mozog a parallaxszal. |
| 6. Víz | Sötét, zavaros víz. A tükröződést a játék rajzolja. | Csak a víz alapszíne és textúrája kell (+ úszó szemét, olajfolt). |

A köd, a fények, a por és a szikrák **nem kellenek rajzban**: ezeket a játék kódból teszi rá.

## A roncs (bal oldal) – a „bástya”

Ez váltja le a mostani barikádot, ez a legfontosabb rajz.
- Félig a talajba fúródott, megdőlt hajótest-darab. Rozsdás páncéllemezek, veszélycsíkok, kiégett hajtómű, „ISV HOLLOW MARY” felirat töredéke.
- **Tető (fedélzet):** egyenes, bejárható felület, itt jár a katona. Lerakható rajta korlát, homokzsák, láda.
- **Elülső (jobb oldali) fal:** ezt ütik a szörnyek. Erre kerülnek a vérfoltok és a karmolások.
- **Ágyúhelyek:** 2–4 jól látható rögzítési pont a tetőn és a falon, ide kerülnek a tornyok.

**Állapotok** (a hajó életereje szerint, külön rajzként vagy rétegként):
1. Ép (100–70%)
2. Sérült (70–40%): horpadások, szikrázó kábelek
3. Kritikus (40–1%): lyukak, tűz, füst, kilátszó belső váz
4. Áttört (0%): beszakadt fal

**Fejlesztési szintek** (4 szint, a barikád fejlesztéseit veszi át):
1. Csupasz roncs
2. Ráhegesztett páncéllemezek
3. **Tüskék és pengék az elülső falon**: a 2. szinttől sebzi a szörnyeket, amik nekimennek
4. Nehéz ostromburkolat, reflektorokkal

## Dekor (külön elemek, átlátszó PNG, szórhatók)

- **Ipari:** konténerek, hordók, ládák, törött terminál, vészlámpa (piros és sárga), szellőzőrács, kábelköteg, létra, korlát.
- **Roncsdarabok:** hajótest-lemezek, kiszakadt csövek, kiégett hajtóműdarab, szétszórt rakomány.
- **Horror:**
  - lüktető húsnövések a falakon és a roncson;
  - nyálkacsorgás, tojásfürtök, gubók;
  - felakasztott vagy félig elnyelt holttestek (régi legénység);
  - csonttornyok, vérrel írt számolás a falon („NAP 214”).
- **Talajfoltok** (decal), felülnézetben, a talajra simítva:
  - vértócsa, nyálka, sav, égésnyom, karmolás;
  - lánctalp- és véres lábnyomok.
- **Mocsár:** gyökerek, idegen növények (a referencián a narancs tüskés növény), gombák, úszó szemét.

## Napszak és események (változatok, ha lehet)

- **Normál** és **Áramszünet**: sötét változat, csak a vészlámpák égnek. A játékban van áramszünet-esemény.
- **HORDA-ÉJSZAKA**: vörösebb színezés, villogó riasztófények.
- **Főellenség-nap** (minden 5. nap): lehet csak színezés is, ezt kódból is meg tudjuk oldani.

## Stílus

- A **háttér puha, sötét, alacsony kontrasztú, vastag körvonal nélkül**, hogy a körvonalas szörnyek és a katona kiugorjanak előle.
- A **roncs és az előtér-dekor** kaphat körvonalat (a roncs játékelem, a katona áll rajta).
- Festett, kézzel rajzolt hatás, tompa színek: olajzöld, fegyverfém, rozsdabarna, betonszürke; hús- és epeszínek a horror-elemeken.
