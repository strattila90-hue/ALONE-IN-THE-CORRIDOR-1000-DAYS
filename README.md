# ALONE IN THE CORRIDOR: 1000 DAYS

> ⚠️ **MI-asszisztensek / AI assistants:** olvasd el az [`AGENTS.md`](./AGENTS.md) fájlt módosítás előtt – a jelenlegi verzió csak javítható, a fő irányzattól nem térhet el.

Kézzel rajzolt, HD sci-fi **Tech-Noir Survival Horror**: lövöldözős, tower defense és hentelős horror egyben, HTML5 Canvas és Vanilla JavaScript alapokon — mobil-első (landscape) kialakítással, offline PWA támogatással és PWABuilder APK-kompatibilitással.

<img src="icon-192.png" width="96" alt="Ikon"> 

**Röviden:** lőj, építs tornyokat és csapdákat, és éld túl az 1000 napot a lezuhant ISV Hollow Mary roncsánál. 26 fegyver, 19 szörnytípus, boss-csaták, fekvő képernyő, internet nélkül is. *Erőszakos, véres tartalom.*

| Főmenü | Harc | Bolt |
|---|---|---|
| ![Főmenü](docs/bemutato/1-fomenu.jpg) | ![Harc](docs/bemutato/2-harc.jpg) | ![Bolt](docs/bemutato/3-bolt.jpg) |

📖 **Telepítési útmutató:** [TELEPITES.md](TELEPITES.md)

## 📲 Android APK letöltése

**[⬇ alone-corridor-1000d-v20.apk letöltése](https://github.com/strattila90-hue/ALONE-IN-THE-CORRIDOR-1000-DAYS/raw/main/download/alone-corridor-1000d-v20.apk)**

> **v20: új aláíró kulcs.** Ha a régi (v19 vagy korábbi) app telepítve van, **egyszer töröld le**, és csak utána telepítsd az újat, különben az Android nem engedi felülírni. Később már nem kell törölni.

1. Nyisd meg a fenti linket a telefonon, töltsd le az APK-t.
2. Koppints rá, és engedélyezd a „telepítés ismeretlen forrásból” opciót a böngésződnek / fájlkezelődnek.
3. Telepítés után a **Corridor 1000D** ikonnal indul, fekvő teljes képernyőn, internet nélkül is.

**Önálló frissítés (2.1-es apptól):**
- **A játék** magától frissül a repóból (`main` ág): induláskor, minden visszatéréskor, és játék közben 10 percenként ellenőriz. Ha változott, a főmenüben azonnal betölti („Játék frissítve”), játék közben pedig akkor, amikor a főmenübe lépsz. Csak akkor tölt le, ha tényleg van új verzió (ETag), így nem fogyaszt fölöslegesen mobiladatot.
- **Maga az app** (ikon, Android-burkoló): ha a repóban újabb APK van (`download/apk-version.json`), induláskor felajánlja a letöltést. Letöltés után a fájlra koppintva a mostani fölé telepíthető, a mentés megmarad. Az Android a telepítést mindig megerősítteti.
- A 2.1 előtti appokat egyszer kézzel kell frissíteni erre a verzióra, utána már magától megy.

## Mit tartalmaz a repó?

- `index.html` — A teljes, önállóan futtatható játék: HD és pixeles megjelenítő, Web Audio API szintetizátor, érintőképernyős és billentyűzetes irányítás. A HD képek beágyazva vannak benne.
- `assets/concept/` — A koncepcióképek, a HD grafika forrásai. `assets/game/` — Az ezekből készült atlaszok és a manifest.
- `tools/build_assets.py` — Fejlesztői Python-szkript (PIL), amely a koncepcióképekből elkészíti az atlaszokat, és beágyazza őket az `index.html`-be. Tesztjei: `python3 -m pytest -q tools`.
- `tests/smoke.mjs` — Önálló böngészős füstteszt (lásd `tests/README.md`).
- `manifest.json` — PWA telepítési és PWABuilder metaadatok (fekvő tájolás, teljes képernyős mód).
- `sw.js` — Service Worker az offline gyorsítótárazáshoz.
- `icon.svg` — Vektoros alkalmazásikon a kezdőképernyőhöz és APK csomagoláshoz.
- `README.md` — Telepítési és élesítési leírás.
- `download/alone-corridor-1000d-v20.apk` — Kész, aláírt Android telepítő (v20-tól új kulccsal).
- `android-wrapper/` — Az APK forrása (WebView-burkoló automatikus frissítéssel) és `build.sh`.

## Irányítás

- **Mobil / Érintőképernyő:**
  - Bal alsó virtuális joypad: mozgás balra-jobbra a roncs fedélzetén.
  - Jobb alsó `TŰZ` gomb: tüzelés balról jobbra.
  - `🎯 AUTO` gomb: folyamatos automata tüzelés be-/kikapcsolása.
  - `🔄 FEGYVER` gomb: gyors váltás a feloldott fegyverek között.
  - Lebegő joystick: ahol a bal oldalon hozzáérsz, ott jelenik meg.
  - A képernyő jobb oldalán bárhol nyomva tartva is tüzelsz (az ujjad felé célozva).
  - `💣 GRÁNÁT`, `⚡ ADRENALIN`, fegyversáv a közvetlen fegyverválasztáshoz.
  - `ÉPÍT` gomb (jobb alul): építési mód. 1/3-os időben koppints a padlóra, és lerakod a kiválasztott csapdát. Újbóli koppintás = kész.
- **Asztali gép / Billentyűzet:**
  - `A` / `D` vagy `←` / `→`: mozgás a fedélzeten
  - `Szóköz` / bal egér: tüzelés (egérrel célzás)
  - `Q`, egérgörgő, `1–9`, `0`: fegyverváltás
  - `G` / jobb egér: gránát • `F`: adrenalin • `E`: auto-tűz • `P`: szünet
  - `B`: építési mód (csapdák lerakása kattintással; `ESC` vagy jobb egér: kilépés)
  - `ESC`: taktika / bolt menü
- **Kontroller:** bal kar mozgás, jobb kar célzás, A/RT tűz, LB/RB fegyver, X gránát, Y adrenalin, Start szünet.

## v20 frissítés

- **Új ikon és főképernyő:** az ikon a játék pajzsformája R. Voss sisakjával, véres karmolással és a játék nevével. A főképernyőn monitor-keretes illusztráció és nagy menücsempék (JÁTÉK, napló, irányítás, beállítások, INTRÓ, APK letöltés, frissítés, telepítés).
- **Bevezető animáció** a koncepcióképekből (folyosó, sikoltó, kraken, boss), feliratokkal. Első indításkor magától indul, a KIHAGYÁS gombbal átugorható, később az INTRÓ csempével újranézhető.
- **Saját betűk és piktogramok (v23):** HollowMary (stencil cím- és számbetű) és HollowMary Text (szövegbetű), a játék saját rajzai (`tools/build_font.py`). A szövegekben nincs rendszer-emoji: a koponya, veszélyjel, villám, csillag és a többi jel a betűkészlet saját piktogramja, minden eszközön ugyanúgy néz ki. Beágyazva, offline is működnek.
- **Gyors bolt:** bal oldalt a fegyverlista egy érintéses vásárlással, jobb oldalt a kiválasztott fegyver adatai és fejlesztései. Gyors fejlesztés (a legolcsóbb következő szint), a MESTER fegyvereknek 50 szintes TÚLTÖLTÉS (szintenként +4% sebzés).
- **Pajzs alakú gombok:** a bolt fejlesztés-gombjai és fülei, valamint a harci gombok (AUTO, FEGYVER, GRÁNÁT, ADRENALIN, ÉPÍT, RAKÉTA) maguk is pajzsok, vastag kontúros, kétszínű piktogramokkal.
- **Világító lövedékek:** minden fegyver lövedékének saját színű fényudvara van, ami a sötétben is bevilágítja a környezetét. A félelem-rendszer és a sötétség megmaradt.
- **Boss-érkezés:** amikor a Leviathan megjelenik, a kisebb szörnyek elhallgatnak, és visszahúzódnak a sötétbe a képernyő jobb szélén túlra. Csak a boss lépteit és hörgését hallani. Ha a boss meghal, vagy 60 másodperc eltelik, a többiek egyszerre rohamoznak.
- **Tiszta harci képernyő:** kevesebb felirat (az FPS-mérő alapból ki van kapcsolva, az irányítás-tipp csak az első 3 játékban jelenik meg, a napló kicsi, alul látszik), a kombó a jobb felső sarokban, telefonon kisebb pajzsgombok névfelirat nélkül.
- **Rakéta-sorozatvető:** a roncs rakteréből indul (RAKÉTA gomb vagy `R`, 45 mp töltés). 12 rakéta repül fel az űrbe, majd felülről csapódik a szörnyekbe.

## Roncs-bástya (v19)

- **Új műfaj:** lövöldözős, tower defense és hentelős horror egyben. R. Voss a lezuhant ISV Hollow Mary roncsának fedélzetén áll, és ferdén lefelé lő a jobbról érkező szörnyekre.
- **HD grafika:** kézzel rajzolt, képregényes stílus a koncepcióképek minőségében. Többrétegű, parallaxos háttér, mérgező zöld köd, fényudvarok, porszemek, víztükör. A főmenü hátterében a koncepciókép látszik. Az ALACSONY minőség a régi pixeles megjelenítést használja.
- **Új szörny- és hőssprite-ok:** mind a 19 szörnynek van járás-, támadás- és képesség-fázisa. A gore (leszakadó fej, kettéhasadás, belek, vér a roncson) az új rajzokon is működik. R. Voss minden páncélszinten új rajzot kapott, a fegyver a vállánál forog, és mindig az aktuális fegyver van a kezében.
- **A roncs váltja le a barikádot:** a sérülés látszik rajta (horpadások, égő lyukak, füst, végül beszakadt fal). Fejlesztéskor lemezek, tüskék, majd reflektor kerül rá. Ha a roncs fala átszakad, a szörnyek **felmásznak a fedélzetre**.
- **Célzás:** egérrel, érintéssel, kontrollerrel vagy auto-célzással, 30°-ig felfelé és 60°-ig lefelé.
- **ÉPÍTÉS fül a boltban:**
  - **4 ágyúhely:** 2 a fedélzeten, 2 az elülső falon. Mindegyikre Géppuska, Lézer, Tesla vagy Lángszóró tehető, 4 szinttel. Eladáskor a ráköltött kredit fele visszajár.
  - **Talajcsapdák**, legfeljebb 6: Tüske, Elektromos kerítés, Savtó, Akna. Egyszer kell feloldani, utána minden lerakás fizetős. A szörnyek szétverhetik őket. Fejleszthetők (3 szint) és javíthatók.
- **Taktikai HUD:** nagy, olvasható betűk, ölésszámláló, piros riasztósáv (RONCS KRITIKUS, RONCS ÁTTÖRVE, LEVIATHAN, HORDA-ÉJSZAKA). A bolt betűi is nagyobbak.
- **Teljesítmény:** lassú gépen az AUTO minőség előbb 75%-ra, majd 60%-ra csökkenti a HD belső felbontását (W705), és csak utána vált pixeles módra (W702).

## Horror frissítés (v18)

- **Felső sáv:** csak két egyforma, horror stílusú gomb maradt: **BOLT** és **MENÜ**. A MENÜ alól véres, előkúszó lenyíló menü jön elő: folytatás, fegyvertár, hang, beállítások, méret, hibakereső, frissítés, újrakezdés, főmenü. Ha mellé koppintasz, folytatódik a játék.
- **Horror bolt:** sötét, rozsdás, vérző stílus. A fejlesztőgombok egyformák, mind elérhető (telefonon is görgethető), és mindegyiken látszik egy szintsáv (pl. `7/20`).
- **2× több fejlesztés:** tűzgyorsaság és sebzés 20 szint, hűtés és kritikus 10 szint. A páncélmodulok 20 szintesek (a szervómotor 10). Fél úton ⭐ MESTER (+15%), maxon ⭐⭐ LEGENDA (+30%).
- **Több gusztustalanság:** spriccelő artériás vér, vonszolt vércsík, pattanó gennyhólyagok, epehányás, kifolyó belek, nyüvek, rángatózó hullák, leszakadó fej, kettéhasadó test, vér a barikádon és a képernyő szélén.
- **Váratlan fordulatok** (a 2. naptól, ritkán): feltámadó hulla, parazitákra szétrobbanó szörny, szellőzőből lehulló szörnyek, áramszünetben előreugró szörny, megmozduló hullakupac.
- **Félelmetesebb hangok:** a félelemmel sötétülő hajózúgás, fémnyikorgás, nedves hörgés, sikolyok, ijesztő hangeffektek a meglepetéseknél, fröccsenés, pukkanás, halálhörgés, csontroppanás, belek hangja. A 26 fegyvernek saját hangja van.

## Új kinézet (v17)

- **Saját rajzolt ikonok** minden gombon (SVG, offline), emoji helyett.
- **Nagy, lekerekített, élénk színű gombok**: felül 54 px (telefonon 46 px), funkció szerint színezve: bolt narancs, hang türkiz, szünet lila, frissítés zöld, hibakereső rózsaszín.
- **Egyértelműbb vezérlés**: a bal oldali gombokon név és állapot is látszik (AUTO BE/KI, FEGYVER, GRÁNÁT KÉSZ, ADRENALIN %), a szünet gomb ikonja ▶-ra vált.
- **Reagáló gombok**: minden gomb benyomódik, felvillan egy fénygyűrű, és rövid rezgést ad.
- **Élethűbb szörnyek**: térhatású árnyékolás, nedves fények, erezet, áttetsző vörös hús, járás közbeni dőlés, lüktető szemek és csorgó nyál. 300+ szörnynél is 60 FPS.
- **Önálló teszt**: `node tests/smoke.mjs` (lásd `tests/README.md`).

## Fegyverek, páncélok, fejlesztések (v16)

- **26 fegyver** – 10 új, filmes fegyver: Kézi Ágyú Revolver, Dobtáras Harci Sörétes, Sárkánylehelet Sörétes (gyújtósörét), Vöröslézer Gatling, Bálnavadász Szigonyágyú (láncos szigony, 6 átütés), Négycsövű Rakétaraj (4 önirányító rakéta), Ionvihar Projektor (10-es villámlánc), Kazettás Pokolakna (6 kisbomba), Nap-Lándzsa Orbitális Lézer (széles aranysugár), Antianyag Megsemmisítő (óriás vonzó gömb).
- **🎬 Filmes lövések**: a nehézfegyverek fényvillanással, lökéshullám-gyűrűvel és szikrazáporral lőnek (a villanás a Képernyőrázás beállítással kapcsol ki).
- **Fegyverfejlesztés fegyverenként 4 ágon**: ⚡ tűzgyorsaság 10 szint, 💥 sebzés 10 szint, ❄️ hűtés 5 szint, 🎯 kritikus 5 szint. Ha mind maxon van: **⭐ MESTER** (+15% sebzés).
- **8 páncélszint** (új: Bastion, Spectre, Juggernaut, Leviatán-Csontpáncél), mind saját hős-kinézettel.
- **Páncélmodulok**: 🧱 Páncéllemez, 🔋 Pajzskondenzátor, ♻️ Pajzs-regenerátor (10–10 szint), 🦿 Szervómotorok (5 szint).
- **Egységes ikongombok**: minden gomb piktogram, azonos méretű, nagy érintési felülettel; a HUD feliratai ikonok lettek, így kisebb helyet foglal.
- **Verziószám**: a főmenüben, a szünet-menüben és játék közben a sarokban (pl. `v16`).

## Késői napok (v14)

| Nap | Új szörny | Különlegesség |
|---|---|---|
| 7+ | **Pókanya** | Cikcakkban oldalaz, nehéz eltalálni |
| 8+ | **Bőrtelen Kopó** | Nagyon gyors, mindig 3–6-os falkában jön |
| 10+ | **Puffadt Hulla** | Szívós; szétdurranva savat fröcsköl és rongálja a barikádot |
| 12+ | **Sziámi Iker** | Halálakor két Kúszóra válik szét |
| 15+ | **Hústorony** | Óriás; 4,5 mp-enként gyógyítja a közeli szörnyeket – őt öld meg először! |

A 8. naptól nagyobb hordák jönnek (egyszerre akár 200 szörny), és minden 3. nem-főellenséges napon (9., 12., 18., 21. …) **HORDA-ÉJSZAKA**: 40 + 4×nap szörny tör rá a barikádra.

## Sebességmérő és hibakereső (v13)

- Alul középen (asztalon jobb alsó sarokban) a **sebességmérő**: `FPS · képkocka-idő`. Zöld ≥ 50, sárga ≥ 30, piros < 30 FPS. Kikapcsolható: Beállítások → Sebességmérő.
- Koppints rá (vagy **F3** / 📊) → **Hibakereső**: élő mérések (logika/rajzolás ms, szörnyek, részecskék), hibanapló hibakódokkal, `+100 SZÖRNY` stresszteszt, grafikai minőség (AUTO / MAGAS / ALACSONY), `MÁSOLÁS` (hibajelentés vágólapra).

| Kód | Jelentés |
|---|---|
| E100 | JavaScript-hiba a játékban |
| E101 | Kezeletlen aszinkron (Promise) hiba |
| E200 | Játéklogika hiba (update) |
| E201 | Kirajzolási hiba (render) |
| E300 | Hangmotor nem indult |
| E400 | Mentés sikertelen (localStorage) |
| E500 | Frissítés / Service Worker hiba |
| E600 | Grafikus vászon elveszett |
| W700 | Alacsony FPS (30 alatt, 3 mp-ig) |
| W701 | Akadás: 120 ms-nál hosszabb képkocka |
| W702 | Automatikus minőségcsökkentés bekapcsolt |
| W703 | Effekt-limit elérve (részecskék ritkítva) |

A **vér felszáradása** (Beállítások): GYORS (~10 mp, alapértelmezett) / NORMÁL / LASSÚ.

## Élesítés (GitHub Pages / Vercel) és Android APK

1. Töltsd fel az összes fájlt (`index.html`, `manifest.json`, `sw.js`, `icon.svg`, `README.md`) a GitHub repód gyökerébe.
2. Kapcsold be a **GitHub Pages**-t (*Settings -> Pages -> Branch: main / root*), vagy importáld a repót **Vercel**-be.
3. A kapott HTTPS címet másold be a [PWABuilder](https://www.pwabuilder.com/) oldalra az Android `.apk` telepítőcsomag legenerálásához.