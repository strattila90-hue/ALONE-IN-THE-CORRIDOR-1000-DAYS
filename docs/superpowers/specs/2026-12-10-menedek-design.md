# MENEDÉK A RONCSBAN · terv (v29)

> Állapot: **JÓVÁHAGYVA** (tulajdonos, 2026-12-10). Megvalósítási terv: `docs/superpowers/plans/2026-12-10-menedek.md`.
> **Tulajdonosi döntések (2026-12-10):** (1) halál → ébredés a menedék ágyában, a hátizsák a halál helyén marad, visszaszerezhető – IGEN; (2) éhség- és szomjmérő – IGEN; (3) a hús romlása – **NEM**, a hús nem romlik; (4) a „nap” = alvások száma, csak a menedékben és a főmenüben látszik – IGEN. A kapu színe: a javaslat marad (vérvörös-rozsda szárnyak, fehér MENEDÉK felirat, borostyán lámpák), amíg a tulajdonos mást nem mond.
> Forrás: tulajdonosi kérések (2026-12-10). A „(javaslat)” jelölésű pontokat én döntöttem el, a tulajdonos felülírhatja.
> Felváltja: a v28.5 „csak egy kapu” és a v28.6 „nincs napjelölés” szabályt. A kapu visszajön a menedék bejárataként, és a napszám helyett a **megtett méter** a haladás mértéke.

## 1. Miért

A játéknak legyen értelme: legyen oka kimenni, és legyen oka hazajönni.

- **Kifelé:** minél messzebb mész, annál több **Cr-t** és **húst** szerzel (a messzebbi szakaszok veszélyesebbek, de jobban fizetnek).
- **Haza:** a hús a menedékben lesz étel és víz, a pénzből fejlesztés, lőszer, erősebb kapu és bútor.
- **Nem lehet örökké bent maradni:** amíg a menedékben vagy, a raj ostromolja a kaput. Ha túl sokáig maradsz, áttöri és betör.

A tulajdonos szavaival: „minél előrébb megyek, minél távolabb, annál több pénzem és húsom lesz, annál több bízom a shelterben, annál több lőszerem és annál erősebb kapum, ami jobban bírja.”

## 2. Célok, nem-célok, anti-célok

**Célok**
1. A kiindulópont a Hollow Mary roncsa. A roncsban van a **MENEDÉK** (shelter), és ez **külön képernyő**: a kapun belépve képernyőváltás jön.
2. A menedék bejárata egy **óriási kapu**, a mostani kapu-mechanikára építve (csúszka, becsípés, összezúzás, zárt kapunál dörömbölés), **más színnel**. Fejleszthető, és tornyokat, gépfegyvert lehet rászerelni, mint korábban a roncsra.
3. **Haladás alapú előremenetel:** a HUD kiírja, hány métert tettünk meg a menedéktől.
4. Egy pont elérése után **vissza lehet rohanni** a menedékbe. A szörnyek üldöznek, és a kapu kint tartja őket.
5. **A menedék belseje:** kis előtér, létra lefelé, egy légtérben minden. Berendezhető tárgyak, felszerelések: ágy, élelmiszer, víz, fegyverállványok, aggregátor stb.
6. **Az aggregátor kézzel indítva** ad világítást (és áramot).
7. **A húsgenerátort kézzel kell feltölteni hússal.** A gép a szörnyhúsból emberi élelmiszert és vizet csinál.
8. **A páncélba integrált hátizsák** fejleszthető.
9. **Trófeaterem:** külön kis ajtó a menedékben, a falán szemből felakasztott bossfejek.
10. **A haladás legyen érdekes**, ne üres séta (lásd a 7. pontot).

**Nem-célok (ebben a körben)**
- Szabad építés a menedékben, ahol a tárgyat pixelre bárhová rakhatod. Fix helyek lesznek (javaslat).
- Több menedék, vagy menedék máshol, mint a roncsban.
- Többjátékos mód, online mentés.

**Anti-célok** (ha ezek történnek, akkor a funkció működik, mégis rossz):
- A menedék menünek érződik, nem helynek. Ezért a B változatot elvetettük.
- A visszaút unalmas ismétlés lesz. Ennek pörgős menekülésnek kell lennie.
- A bent töltött idő „büntetés-óra”, ami miatt nem lehet nyugodtan vásárolni. Az ostromnak láthatónak és tervezhetőnek kell lennie, és a bolt / szünet megállítja (lásd az 5.3 pontot).
- Bármelyik meglévő fegyver, szörny, gomb, fejlesztés vagy képernyő eltűnik vagy gyengül (AGENTS.md 3. szabály).
- A harcképernyő zsúfolt lesz (a v20 „tiszta harcképernyő” kérése érvényes).

## 3. Kötöttségek

- Vanilla JS, egyetlen `index.html`, offline, PWA és APK. Nincs keretrendszer, nincs build lépés.
- A HD képek a `/*HD-ASSETS-BEGIN*/` blokkban vannak, a határ 6 MB, most **4,14 MB**, tehát kb. **1,8 MB fér még bele**. A menedék belseje ezért nagyrészt **kóddal rajzolt**, és csak néhány saját rajzolt tárgy kerül az atlaszba. Ezeket egy új `tools/build_shelter.py` rajzolja, ugyanabban a cel-shaded stílusban, mint a `build_gate.py` és a `build_biome_props.py`.
- A LOW (pixel) út is működjön: egyszerűsített, kóddal rajzolt menedék.
- Telefon fekvő, laptop és asztali elrendezés; HUD ≥ 13 px, gombok ≥ 44 px.
- A smoke-teszt (`node tests/smoke.mjs`) minden lépés után PASS.
- Mentés: a `c1k_save` új, `v: 2` formátumot kap. A régi `v: 1` mentést átalakítjuk: a menedékben indul, a kreditek és a fegyverek megmaradnak.

## 4. Megközelítések (a tulajdonos az **A**-t választotta)

| | Leírás | Mellette | Ellene |
|---|---|---|---|
| **A – bejárható menedék-képernyő** | Oldalnézet, mint a harc. R. Voss sétál: előtér → létra le → csarnok → ajtó a trófeaterembe. A tárgyakhoz odamész, és egy gombbal használod. | Helynek érződik. Újrahasznosítja a hős mozgását, a fényeket és a kirajzolást. A kézi aggregátor-indítás és a generátor-töltés így élmény. | Több rajz és több kód. |
| B – menüs ablak, mint a bolt | Egy kép, rajta a tárgyak gombként. | Gyors. | Menünek érződik (anti-cél). |
| C – a menedék a harcképernyő része | A roncs bal oldala „átlátszó”, és bent látszik a menedék. | Nincs képernyőváltás. | A tulajdonos kifejezetten külön ablakot kért, és a harcképernyő zsúfolt lenne. |

## 5. A világ felépítése

### 5.1 Térkép: egy hosszú folyosó, méterben

- A **0 m a menedék kapuja**: a roncs, a bal szélén az óriási kapuval. Ez a **KAPU-képernyő**.
- Jobbra a folyosó **képernyőkre** van osztva, ahogy most is. **Egy képernyő = 40 m** (javaslat). A HUD bal felső sarkában a napszám helyén ez áll: `▶ 340 m`, alatta kicsiben `REKORD 520 m`.
- Jobbra mész → új képernyő (`newScreen`, ahogy most). Balra kimész a képernyőről → az előző képernyő (új a balra lépés).
- A **helyszínek (biomok) méter szerint váltanak** a 10 naponkénti váltás helyett: RAKODÓTÉR 0–399 m, GÉPHÁZ 400–799 m, HŰTŐKAMRÁK 800–1199 m … (javaslat, 400 m-enként). A 7 helyszín után jön a romlott kör, ahogy most.
- **A nehézség a métertől függ** a napszám helyett. A mostani `state.wave` szerepét egy `zoneLevel = 1 + floor(m / 80)` veszi át (javaslat). Ez dönti el, milyen szörnyek jönnek, mennyi a HP-juk és mennyit fizetnek. A `pickEnemyTypeForWave()` és a többi „day N+” szabály (kopó 8+, pók 7+ …) a `zoneLevel`-t kapja.
- **A Leviathan fix helyeken van:** minden 200 m-nél egy „FÉSZEK”-képernyő (javaslat; a mostani „minden 5. nap” ritmusát követi). Ha egyszer megölted, a fészek üres marad, a feje mehet a trófeaterembe.

### 5.2 Egy kiruccanás menete

```
MENEDÉK ──(kilépés)──▶ KAPU-képernyő ──▶ 40 m ──▶ 80 m ──▶ … ──▶ JELADÓ (pl. 200 m) ──▶ …
   ▲                                                               │
   └──────────── VISSZAÚT (menekülés, a raj üldöz) ◀───────────────┘
```

1. **Kilépés:** a menedék előteréből kimész a kapuhoz. Kint vár az ostromló raj (lásd 5.3), velük kell elbánni: a tornyok segítenek, kinyitod a kaput, harcolsz.
2. **Előre:** képernyőről képernyőre. Egy képernyőn akkor lehet továbbmenni, ha az út tiszta. Ez a mostani `advance` szabály (`e.adv`, „TISZTÍTSD MEG AZ UTAT!”), csak most minden képernyőn ez a mód.
   - Minden képernyőn van egy **raj-szakasz** (a mostani „hullám”, kisebb: 6–14 ölés a `zoneLevel` szerint), plusz az út eseményei (szellőző, les, raktár, túlélő, elit) – ezek már megvannak.
3. **Gyűjtés:** a megölt szörnyekből **hús** esik (új pickup), és Cr, ahogy most. A hús a **hátizsákba** megy, amíg van hely.
4. **JELADÓ** (rádió-adótorony) 200 m-enként (javaslat): ha aktiválod, ez a „pont” a tulajdonos kérésében.
   - A jeladónál menthetsz (ellenőrzőpont).
   - Itt jelenik meg a **„VISSZA A MENEDÉKBE”** gomb.
   - A legmesszebbi aktivált jeladóhoz később **csillesínnel** lehet kijutni (lásd 7.6), így nem kell minden kiruccanást 0 m-ről kezdeni.
5. **Visszaút:** bármikor megfordulhatsz, de a jeladónál indított visszaút „hivatalos”:
   - Megszólal a sziréna, a menedék felé mutató nyilak villognak, és a mögötted lévő képernyőkről a raj **üldöz** (a jobb szélről rohannak, `e.frenzy`).
   - Visszafelé **egy képernyő = 80 m** (javaslat: a visszaút fele annyi képernyő, sprint-sebesség, nincs „tisztítsd meg” zár). Ettől menekülés, nem ismétlés.
   - A KAPU-képernyőn beérsz, átszaladsz a nyitott kapun, és **becsukod a csúszkával**. A záródó szárnyak összezúzzák az utánad jövőket (a meglévő `updateDoor` / `gatePinch`). Ez a jelenet a csúcspont.
6. **Bent:** képernyőváltás a menedékbe (lásd 6.).

### 5.3 Az ostrom (miért nem lehet bent ülni)

- A KAPU-képernyő akkor is él, amikor bent vagy, csak nem látod. Egy **ostrom-szimuláció** fut: `siege = { t, pressure, gateHp }`.
  - A nyomás (szörny/perc) a bent töltött idővel nő: 1. perc kevés, 3. perc sok, 5. perctől roham (javaslat). A legmesszebb elért `zoneLevel` is emeli.
  - A kapu HP-ja másodpercenként `pressure × sebzés − tornyok_ölése × …` értékkel fogy. A tornyokat egyszerűsítve számolja: a toronyszintekből egy „védőerő” lesz.
  - **A HUD-on bent mindig látszik:** egy kis „KAPU-MONITOR” a jobb felső sarokban, a kapu HP-jával, egy villogó ostromjelzővel és egy szöveggel: `ÁTTÖRÉSIG ~2:40`.
- **Az ostrom nem fut, amíg:** szünet van, a bolt nyitva van, vagy a berendezés-katalógus nyitva van (javaslat; az anti-cél miatt). **Fut:** séta, aggregátor-indítás, generátor-töltés, evés közben, és **gyorsítva alvás közben** (lásd 6.4).
- **Kilépéskor** a szimuláció állapotából épül fel a KAPU-képernyő: ennyi szörny vár kint, ennyi a kapu HP-ja.
- **Áttörés** (a kapu HP-ja 0): riadó, a menedékben a csarnok jobb széléről, a létráról bejönnek a szörnyek. Bent kell harcolni, és a bútorok sérülhetnek (javaslat: egy sérült tárgy addig nem működik, amíg meg nem javítod). Ha mindet megölted, a kapu „ÁTSZAKADT” állapotban van, és a boltban javítható, ahogy most.

### 5.4 Halál (tulajdonosi döntés)

R. Voss a menedék ágyában ébred: „Kihoztak? Ki hozott ki?” – rémisztő, és nem kell magyarázni. A **hátizsák tartalma ott marad, ahol meghalt**: egy „HOLTTEST” jelölő a méter-kijelzőn, és ha legközelebb odaérsz, visszaszerezheted. A Cr és a fejlesztések megmaradnak. A halálmozi (v27) ugyanúgy lefut.

## 6. A menedék (külön képernyő)

### 6.1 Elrendezés (oldalnézet, egy képernyő)

```
 ┌───────────────────────────────────────────────────────────────────────────┐
 │ ELŐTÉR  [zsilipajtó]  │                                                     │
 │  R.Voss  ▓ tárolóláda │                                                     │
 │──────────────┬────────┘                                                     │
 │              ║ LÉTRA                                                        │
 │              ║            CSARNOK (egy légtér, félhomály)                    │
 │  ┌───────────╨──────────────────────────────────────────────────────────┐  │
 │  │ [AGGREGÁTOR] [HÚSGENERÁTOR] [VÍZTARTÁLY] [ÉLELEM-POLC] [ÁGY] [ÁLLVÁNY]│  │
 │  │  ① ② ③ ④ ⑤ ⑥ ⑦ ⑧ – fix bútorhelyek                    [ajtó: TRÓFEA] │  │
 │  └──────────────────────────────────────────────────────────────────────┘  │
 └───────────────────────────────────────────────────────────────────────────┘
```

- **Előtér** (felül balra): a zsilipajtó a KAPU-képernyőre vezet. Itt van egy **tárolóláda** (lásd 6.3).
- **Létra lefelé:** a hős lemászik (animáció, kb. 1 s; felfelé ugyanígy). Joystick fel/le vagy W/S, amikor a létránál áll.
- **Csarnok:** egy hosszú sáv **8 fix bútorhellyel** (javaslat). A kötelező gépeknek fix helyük van, a többi helyre bútor kerülhet a katalógusból.
- **Trófeaterem-ajtó** a csarnok jobb végén: újabb képernyőváltás egy kis terembe.
- **Sötétség:** amíg az aggregátor nem megy, csak a hős lámpája világít (a meglévő zseblámpa-kúp és sötétség-rendszer). Bekapcsolt aggregátornál felgyúlnak a lámpák (meleg sárga), és a kapu-monitor kamerája is működik. Áram nélkül a monitor csak zajt mutat, és csak a dörömbölést hallod, ami ijesztő, de szándékos.

### 6.2 Kezelés

- A hős balra-jobbra sétál, ahogy kint. Fegyver bent is van (az áttöréshez).
- Ha egy tárgy mellett áll, a tárgy kiemelődik, és az alsó sáv közepén **egy nagy pajzs-gomb** jelenik meg a tárgy nevével és a művelettel (például `HÚS BETÖLTÉSE`). Billentyűzeten **E**, kontrolleren **A**. Az **E** szabad: a v27.1 óta nem az AUTO-tűz kapcsolója.
- A tartós műveletek **nyomva tartással** mennek (hasonlít a meglévő `shopHold`-hoz):
  - **Aggregátor:** kézi berántás. 3 rántás (3× nyomás) köhögő motorhanggal, a 3.-ra beindul. Ha nincs üzemanyag, nem indul.
  - **Húsgenerátor:** nyomva tartva darabonként tölti a húst (cuppanó hang, `meatSlap`), és darabonként fogy a hátizsákból.
- A **bolt (BOLT)** bent is nyitható, ahogy most.

### 6.3 Tárgyak és erőforrások

**Erőforrások**

| Erőforrás | Honnan | Hová kerül | Mire jó |
|---|---|---|---|
| **Cr** | ahogy most | – | bolt, bútorok, fejlesztések |
| **HÚS** (kg) | megölt szörnyekből (új pickup, a nagyobb szörny több) | hátizsák, a mérete korlátozza | a generátor alapanyaga |
| **ÉTEL-adag** | húsgenerátor | élelem-polc / hátizsák | az ÉHSÉG feltöltése |
| **VÍZ** (l) | húsgenerátor (a hús nedvességéből, áram kell) + víztartály | víztartály / kulacs | a SZOMJ feltöltése |
| **ÜZEMANYAG-cella** | kint: raktárak, a mostani `cell` pickup | tárolóláda | az aggregátor működése |
| **Lőszer** | ahogy most (v27) | – | ahogy most, plusz a fegyverállványon feltöltés |

**Tárgyak** (a ⭐ kezdettől megvan, a többit a katalógusból veszed)

| Tárgy | Mit csinál | Fejlesztés (szintek) |
|---|---|---|
| ⭐ **AGGREGÁTOR** | kézi indítás; fény + áram a generátornak, a víztartálynak, a kapu-monitornak és **a kapun lévő tornyoknak** (áram nélkül a tornyok fél erővel lőnek, javaslat). Óránként üzemanyagot fogyaszt. | hatásfok (kevesebb cella), csendesebb motor (kisebb ostromnyomás) |
| ⭐ **HÚSGENERÁTOR** | kézzel töltöd; X kg hús → 1 ÉTEL-adag + Y l víz, idő alatt (például 20 s / adag), csak árammal | sebesség, hozam, tároló méret |
| **VÍZTARTÁLY** | tárolja és szűri a vizet; kulacs-töltés | méret |
| **ÉLELEM-POLC** | tárolja az adagokat | méret |
| ⭐ **ÁGY** (priccs) | alvás: teljes gyógyulás + 1 nap telik (lásd 6.4); itt ébredsz halál után | jobb ágy = rövidebb alvás, bónusz |
| **FEGYVERÁLLVÁNY** | megmutatja a megvett fegyvereket; itt lehet feltölteni a lőszert olcsóbban (javaslat) | több hely |
| **MUNKAPAD** | a hátizsák és a páncél fejlesztése itt is megnyitható; később a kint talált tervrajzok itt nyitnak meg dolgokat (lásd 7.4) | – |
| **KAPU-MONITOR** | áram mellett élő kép a KAPU-képernyőről + pontos áttörési idő | kamera-szint: látod, mi vár kint |
| **GYÓGYSZEKRÉNY** | medkitek tárolása (a mostani medkit pickupok) | méret |
| **TÁROLÓLÁDA** (előtér) | cellák, felesleges hús | méret |

A bútorhelyek fixek, a katalógus a menedék új **BERENDEZÉS** fülén van (a boltban, vagy a MUNKAPADnál), Cr-ért.

### 6.4 Éhség, szomj, alvás (tulajdonosi döntés; a számok javaslatok)

- **ÉHSÉG** és **SZOMJ** mérő (0–100) a HUD-on, kicsi ikonnal a HP alatt.
  - Kint lassan fogynak: kb. 100 → 0 egy ~12 perces kiruccanás alatt (javaslat; a hátizsákban vitt adaggal és kulaccsal kint is tölthető, egy gombnyomással).
  - < 25%: éhségnél −20% max. HP, szomjnál remeg a célzás (a meglévő félelem-remegést használja) és lassabb a pajzs.
  - 0: lassan fogy a HP.
  - Bent evés és ivás az élelem-polcnál és a víztartálynál. Teljes töltésnél 3 percig bónusz („JÓLLAKOTT”: +10% sebzés, javaslat).
- **Alvás az ágyban:** fekete képernyő, szívverés, közben az ostrom **gyorsítva** fut (például 1 perc ostrom / alvás). Teljes HP, az éhség és a szomj fogy, és **+1 NAP**. A „1000 NAP” így értelmet kap: a napok az alvásokat számolják. A napszám a menedékben és a főmenüben látszik, harc közben nem (a v28.6 kérése szerint).

### 6.5 Hátizsák (a páncélba integrálva)

- Minden páncél-szinten megvan; a mostani `ARMOR_MODS` mellé egy új **HÁTIZSÁK** modul kerül (a PÁNCÉL fülön).
- Szintek: 1–10 (javaslat). A **hús kapacitását** (10 kg → 60 kg) és a **gyors helyeket** (1 → 4: étel / kulacs / medkit / cella) emeli.
- A teli hátizsák nem lassít (javaslat: a büntetés az, hogy több hús nem fér bele; a lassítás nehézkessé tenné a harcot).
- A hátizsák a hős rajzán is megjelenik, a szinttel nő (a kóddal rajzolt tárgy a HD hős hátán).

### 6.6 Trófeaterem

- Kis terem a csarnok jobb végén lévő ajtón át (külön képernyő, egy fal + padló).
- **Bossfejek szemből a falon**, fatáblán vagy fémlapon, alattuk réztábla névvel, és hogy hány méternél esett el. A Leviathan minden helyszín-változata (`BOSS_VARS`: IZZÓ, JÉGPÁNCÉLOS, SPÓRÁS, SIKOLTÓ, NYÁLKÁS, VILLÁMLÓ, + az alap és a ROMLOTT) külön trófea → **legalább 8 fejhely**.
- **Elit-trófeák** (kisebb, polcon): az első elit minden szörnytípusból.
- **Minden trófea kis passzív bónuszt ad** (javaslat, például +2% sebzés az adott változat helyszínén, vagy +5% hús arról a típusról), hogy legyen értelme gyűjteni.
- A fejek rajza: új, saját rajz szemből a Leviathan fejéről (`tools/build_shelter.py`), változatonként **kóddal színezve**, mint a mostani aura, hogy ne legyen 8 kép az atlaszban.

## 7. Hogyan lesz érdekes a haladás

A tulajdonos kérése: „a haladás alapú előremenetellel hogyan lehet a játékmenetet érdekessé tenni.” Az ötletek fontossági sorrendben; az 1–4. a terv része, az 5–9. választható.

1. **Kockázat és jutalom a méterrel:** minden 80 m-rel nő a `zoneLevel`, vele a hús- és Cr-szorzó (`× (1 + 0,15 × zoneLevel)`, javaslat). A messzebbi hús többet ér, de a visszaút is hosszabb. Ez a játék fő döntése: „menjek még egy képernyőt, vagy forduljak vissza?”
2. **A hús nem romlik** (tulajdonosi döntés). A visszafordulást a megtelt hátizsák, az éhség és a szomj, valamint az erősödő ostrom sürgeti.
3. **Jeladók és csillesín:** a 200 m-enkénti jeladók ellenőrzőpontok. A legmesszebbi aktiválthoz a KAPU-képernyőről **csillesín** visz (egy Cr-ba kerülő út, rövid átvezető jelenettel), így az új kiruccanás ott kezdődhet. Visszafelé viszont mindig futni kell (nincs csille hazafelé, javaslat), így a menekülés megmarad.
4. **Felfedezések:**
   - **Rádiónaplók és fekete dobozok** a falakon (a meglévő `GATE_STORY` és `storyCard` méterhez kötve): a Hollow Mary története darabokban.
   - **Tervrajzok:** ritka, ládákban; új bútort, tornyot vagy hátizsák-szintet nyitnak meg a MUNKAPADnál. Ez a „felfedezés” jutalma, nem csak a Cr.
   - **Lezárt mellékjáratok:** például „HEGESZTETT AJTÓ – PLAZMAVÁGÓ KELL”, ami később visszatérésre ad okot.
5. **Mérföldkövek:** 100 / 250 / 500 / 1000 m-nél egyszeri jutalom, és a menedékben egy új rádió-üzenet.
6. **Ostrom-hullámok a menedéknél:** minél messzebb jártál, annál erősebb az ostrom, tehát a kapu és a tornyok fejlesztése nem választható, hanem kell.
7. **Szakaszváltó események:** áramkimaradás egy szakaszon (a meglévő blackout), elárasztott folyosó (lassabb mozgás), mérges gőz (a szomj gyorsabban fogy).
8. **A FÉSZEK** (Leviathan 200 m-enként): figyelmeztetés előtte („ÉRZED A SZAGÁT”), utána a fej trófeának.
9. **Holttest-visszaszerzés:** lásd 5.4, saját kis kalandot csinál a halálból.

## 8. A menedék kapuja (KAPU-képernyő)

- **Helyszín:** a KAPU-képernyő a mostani 1. napi roncs-képernyő. A roncs a bal oldalon, a hajótestbe vágva az **óriási menedék-kapu**.
- **Kinézet:** a v26 keskeny kapu felépítése (két mozgó szárny, sínek, fejléc lámpákkal), de **másfélszer magasabb és szélesebb**, és **más színű**: **vérvörös-rozsda szárnyak fekete-sárga helyett, fehér „MENEDÉK” sablonfelirat, borostyán lámpák** (javaslat, a tulajdonos választhat más színt). HD: a meglévő `gate` képek kódos átszínezésével (`filter` / szín-réteg), új kép nélkül. LOW: a `drawGate2D` átszínezve.
- **Mechanika:** pontosan a mostani kapu: `#gate-slider`, `,` / `.` / `L`, becsípés, összezúzás, a zárt kapu megállítja a lövedékeket, pihenés zárt kapu mögött. Ehhez a `gateOn()` a KAPU-képernyőn igaz, minden más képernyőn hamis.
- **A roncs fedélzete megmarad:** R. Voss felmászhat a fedélzetre (a meglévő fedélzeti játékmód: fix magasság, ferde lövés lefelé), és onnan védheti a kaput a 4 toronyhellyel és a csapdákkal. Így **a v19 fő irány (roncs + fedélzet + tornyok) megmarad**, csak a menedék kapujának védelmévé válik.
- **Fejlesztés:**
  - a meglévő roncs/kapu-szint (`barricadeLevel`: gyorsabb zárás, páncél, tüskék);
  - a kapu max. HP-ja (a mostani BÁZIS fül);
  - a **4 toronyhely** (`TURRET_DEFS`: gépfegyver, lézer, tesla, láng, 4 szinten) – két hely a kapu fölötti párkányon, kettő a fedélzeten;
  - a csapdák a kapu előtt (`TRAP_DEFS`, max 6);
  - a rakéta-sorozatvető (v20) a raktér-tetőről.
- **Építési mód** (B) csak a KAPU-képernyőn, ahogy most a fedélzeten.

## 9. Ami változik a mostani játékban

| Mostani | Új |
|---|---|
| `state.wave` (nap) adja a nehézséget, a bosst, a helyszínt | `zoneLevel` (méter) adja; a „nap” az alvások száma |
| 1. nap a roncson, 2. nap kapu, utána kapu nélkül (v28.5) | a KAPU-képernyő (roncs + óriási kapu) a 0 m; kint nincs kapu |
| `defend → clear → advance → arrive` | minden kinti képernyőn `advance`-szerű mód (raj-szakasz + útesemények + tiszta út kell), visszafelé `retreat` |
| A napi hullám vége a „szakasz” | a képernyő raj-szakasza a szakasz |
| Ellenőrzőpont minden kapunál | ellenőrzőpont a menedékben (kilépéskor, alváskor) és a jeladóknál |
| A HUD napszám rejtve (v28.6) | a HUD-on `▶ 340 m`; a napszám csak a menedékben és a főmenüben |
| A rekordokban „legjobb nap” | + „legmesszebb (m)”, „trófeák”, „kiruccanások” |
| Napló sorok napokhoz | méterhez és alváshoz kötve |

**Ami nem változik:** minden fegyver, szörny, gore, a halálmozi, a félelem-rendszer, a bolt fülei, a hangok, a tutorial (új lépésekkel bővül: KILÉPÉS → HÚS → VISSZAÚT → GENERÁTOR).

## 10. Szállítás lépésekben (mindegyik külön verzió, mindegyik után PASS)

| Lépés | Verzió | Tartalom | Tesztelhető, ha |
|---|---|---|---|
| **M1** ✅ kész | v29.0 | méter-kijelző, kétirányú képernyőváltás, `zoneLevel`, a KAPU-képernyő (roncs + átszínezett óriási kapu), visszaút üldözéssel, a kapu becsukása mögötted | kimész 200 m-re, visszafutsz, a kapu becsukódik az üldözők előtt |
| **M2** ✅ kész | v29.1 | menedék-képernyő (előtér, létra, csarnok, sötétség), belépés/kilépés, ostrom-szimuláció és kapu-monitor, áttörés | bemész, a kapu HP-ja fogy, kilépéskor annyi szörny vár, amennyit a szimuláció mond |
| **M3** ✅ kész | v29.2 | hús-pickup, hátizsák (PÁNCÉL modul), aggregátor (kézi indítás, cella), húsgenerátor (kézi töltés), étel, víz, éhség/szomj mérők, alvás + nap | húst hozol, betöltöd, ételt eszel, a mérők működnek |
| **M4** ✅ kész | v29.3 | BERENDEZÉS katalógus, fix bútorhelyek, fegyverállvány, munkapad, víztartály, polc, gyógyszekrény, tárolóláda, sérülés áttörésnél | bútort veszel, lerakod, működik |
| **M5** ✅ kész | v29.6 | trófeaterem, bossfejek szemből, elit-trófeák, passzív bónuszok, FÉSZEK-képernyők | megölt Leviathan feje a falon |
| **M6** ✅ kész | v29.7 | jeladók + csillesín, felfedezések (naplók, tervrajzok, lezárt járatok), mérföldkövek, holttest-visszaszerzés | a 7. pont 1., 3–5. és 9. eleme működik |

Minden lépés után: `CACHE_NAME` emelés, `GAME_VERSION` emelés, AGENTS.md bejegyzés, új smoke-lépés.

## 11. Az építőre hagyott döntések

- A pontos számok (képernyőhossz, ostromnyomás-görbe, hús-hozam, árak) – első kör a fenti javaslat, utána játékteszt alapján hangolás.
- A menedék kódos rajzának részletei (falak, csövek, létra, fények) a meglévő stílus szerint.
- A mentési formátum (`v: 2`) mezői és a `v: 1` átalakítás.
- A visszaút üldözőinek száma és a sprint mértéke.
- A LOW út egyszerűsített menedéke.
