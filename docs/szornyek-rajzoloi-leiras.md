# Szörnyek – rajzolói leírás (ALONE IN THE CORRIDOR: 1000 DAYS)

19 szörnytípus van a játékban (18 + a Leviathan főellenség). A táblázat a kódból készült (`ENEMY_TYPES`, `index.html` 1702–1722. sor), a képességek a játék tényleges viselkedését írják le.

**Méret** = a találati sugár pixelben (relatív méret: 10 = kicsi, 28 = nagy, 52 = óriás). **Nap** = hányadik naptól jelenik meg.

| # | Név | Kód | Nap | Méret | Életerő | Sebesség | Képesség (amit a rajznak is mutatnia kell) |
|---|-----|-----|-----|-------|---------|----------|----------|
| 1 | **Hosszúkarú Kúszó** | swarmer | 1 | 15 | 34 | gyors | Az alap rajszörny. Hosszú karokon kúszik, lökésszerűen, kígyózva halad. Falkában jön. |
| 2 | **Agyköpő** | spitter | 1 | 17 | 58 | lassú | Távolról **savat köp**. Megáll a barikád előtt, onnan lő. Kilógó agy, bordák, epés száj. |
| 3 | **Agyvelő-Béka** | larva | 1 | 10 | 18 | nagyon gyors | Apró, **ugrálva** halad. A Méhlény Hordozó tojásaiból kel ki. |
| 4 | **Hibrid Gólem** | brute | 2 | 28 | 195 | lassú | Nehéz tank. A barikád közelében **ROHAM!**: nekifut, 2,5× sebességgel. Erősen üti a barikádot. |
| 5 | **Légy-Ember Bomba** | bomber | 2 | 18 | 64 | közepes | Repül, fel-le cikázik (áttetsző szárnyak). Ha odaér vagy meghal, **felrobban**, és nagyot sebez a barikádon. |
| 6 | **Nyurga** | lurker | 2 | 19 | 150 | változó | Magas, hosszú végtagú, emberszerű. Lassan közelít, aztán **sikolyt hallat és sprintel**. Félelmet kelt. |
| 7 | **Csontvázas Vadász** | stalker | 3 | 17 | 76 | gyors | Lopakodik → **megdermed** → **rávetődik** (ciklusban). Csontváz-test. |
| 8 | **Méhlény Hordozó** | carrier | 3 | 23 | 125 | lassú | Sokszor lábon jár. **Tojásokat köp**, amikből Agyvelő-Békák kelnek. Halálakor 3 béka mászik ki belőle. |
| 9 | **Kiborg-Bio** | cyborg | 3 | 19 | 175 | közepes | Fém és hús keveréke. Távolról **fázislövedéket** lő, ami leállítja a hős pajzstöltését. |
| 10 | **Arctalan Lidérc** | wraith | 4 | 17 | 92 | közepes | Arc nélküli, félig áttetsző. **Teleportál** előre. A zseblámpa fényében lelassul és láthatóbb lesz. **Átjár a barikádon.** |
| 11 | **Sikoltó Szájbarlang** | screamer | 4 | 20 | 110 | lassú | Óriási tátott száj. **Sikolyával** felhergeli (gyorsítja) a közeli szörnyeket, növeli a félelmet, szónikus lövedéket köp. |
| 12 | **Csigaszörny** | snail | 4 | 24 | 250 | nagyon lassú | Páncélos csigatest, nyálkacsíkot húz. **Savat köp.** |
| 13 | **Polip-Isten** | kraken | 6 | 28 | 330 | nagyon lassú | Cthulhu-szerű, 8 csáp. Távolról **szónikus hullámot** lő, ami félelmet okoz. |
| 14 | **Pókanya** | spider | 7 | 22 | 140 | közepes | Emberi felsőtest nyolc pókláb fölött, vörös homokóra a potrohon. **Cikcakkban** ugrál oldalra. |
| 15 | **Bőrtelen Kopó** | hound | 8 | 13 | 46 | leggyorsabb | Nyúzott, csupa izom négylábú, csontpofa. **Mindig falkában** (3–6) érkezik. |
| 16 | **Puffadt Hulla** | bloat | 10 | 26 | 380 | nagyon lassú | Gázzal teli, összevarrt hulla. Halálakor **savas robbanás** és savtócsák. Sebzi a barikádot. |
| 17 | **Sziámi Iker** | twin | 12 | 21 | 230 | közepes | Két fej, egy összeforrt test, három kar. Halálakor **kettéválik** két kúszóra. |
| 18 | **Hústorony** | tower | 15 | 24 | 620 | leglassabb | Egymásra nőtt arcok oszlopa csápokkal, magas. Időnként **gyógyító hullámot** bocsát ki a közeli szörnyekre. |
| 19 | **LEVIATHAN HORROR** (főellenség) | boss | minden 5. nap | 52 | 1650 | lassú | A „koponya-százlábú” óriás. Fél életerőnél **feldühödik**: gyorsabb lesz. Saját lövedéke van. |

## Amit minden rajznál kérünk

A játék a következő lépésben képregényes, kézzel rajzolt stílust kap (a referenciakép alapján):

- **Oldalnézet, balra néz**: a szörnyek jobbról balra jönnek, a roncs felé.
- **Vastag, sötét körvonal** (2–3 px), 2–3 tónusú árnyékolás, peremfény, tompa színek: csont, kitin, nyers hús, epe-zöld. A horror- és gore-hangulat maradjon.
- **Átlátszó hátterű PNG**, egységes méretarányban. A fenti „Méret” oszlop megmutatja, melyik mekkora a többihez képest.
- **Animációs fázisok** szörnyenként:
  - járás/mozgás: 4 kocka;
  - támadás: 2 kocka;
  - a képességre jellemző póz: köpés, sikoly, roham, teleport, gyógyítás, robbanás előtti felfúvódás.
- **Feldarabolható részek** külön rétegen, ha lehet: fej, karok, törzs. A játékban leszakad a fej, és a test kettéhasad.
- A szemek külön rétegen, mert sötétben világítanak.
