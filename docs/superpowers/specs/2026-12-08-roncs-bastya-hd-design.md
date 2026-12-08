# ALONE IN THE CORRIDOR – „Roncs-bástya” HD átalakítás – terv

Dátum: 2026-12-08 · Ág: `ccr-c8549c4f-cm4i7d`

## 1. Szándék és cél

A tulajdonos célja egy **új, nem létező hibrid műfaj**: lövöldözős (a katonát irányítod), tower defense (tornyokat és csapdákat építesz) és **hentelős horror** egyben.

A helyszín egy lezuhant űrhajó, az ISV Hollow Mary roncsa, a bal oldalon. R. Voss a roncs tetején áll, és ferdén lefelé lő a jobbról érkező szörnyekre.

A grafika a beküldött koncepcióképek minőségében készül: kézzel rajzolt, képregényes, vastag körvonalas, mérgező zöld köddel. A pixelart megszűnik. A korábban kért kisebb javítás is ebbe a munkába kerül: nagyobb betűk, átláthatóbb menü és bolt.

## 2. Célok

- A beküldött rajzok kivágva, kitöltve és átszerkesztve kerülnek a játékba (`assets/concept/` → `assets/game/`).
- A roncs váltja le a barikádot. A katona a fedélzeten jár, és bármilyen szögben céloz.
- 4 hajótorony, 4 ágyúhelyen: Géppuska, Lézer, Tesla, Lángszóró.
- 4 talajcsapda a roncs előtt: Tüske, Elektromos kerítés, Savtó, Akna. A szörnyek ezeket szét tudják verni.
- Többrétegű háttér parallaxszal, zöld köd, fényudvarok, porszemek, víztükör tükröződéssel.
- Taktikai HUD és bolt nagy, olvasható betűkkel.

## 3. Nem cél

- Új fegyver, új szörny, új fejlesztési ág.
- Történet- vagy menürendszer átírása, ezek csak új stílust kapnak.

## 4. Amit el kell kerülni (ettől bukna, még ha működik is)

- **Elveszik a horror-érzés.** A gore-rendszer (vér, belek, leszakadó fej, kettéhasadás, hullák, vér a roncson) mind megmarad, az új sprite-okon is.
- **Lassulás.** 300+ szörnynél is folyékonynak kell maradnia telefonon.
- **Funkcióvesztés.** Az `AGENTS.md` feature-listájából semmi nem tűnhet el: 26 fegyver, 19 szörny, páncélok, modulok, félelemrendszer, áramszünet, csavarok, debugger, mentés, PWA offline.
- **Online függés.** A képek a repóban vannak, a service worker gyorsítótárazza őket, a játék internet nélkül is fut.

## 5. Korlátok

- Vanilla JS és Canvas, build lépés nélkül. Egy dev-időben futó Python-szkript készíti elő a képeket: `tools/build_assets.py`, PIL-lel.
- Az `index.html` mellé `assets/game/*.webp` kerül. Ezek a játék saját fájljai, nem külső források. Az `AGENTS.md`-ben ezt a szabályt átírom.
- A `CACHE_NAME` minden változtatásnál emelkedik, és a `node tests/smoke.mjs` PASS-t ad.

## 6. Megközelítések (döntve)

| # | Megközelítés | Döntés |
|---|---|---|
| A | Minden kódból rajzolva | Elvetve: a tulajdonos a rajzok minőségét kéri. |
| B | **A koncepcióképek kivágva, átszerkesztve, ahol kell, kódból kiegészítve** | **Ezt választotta a tulajdonos**: „amit küldtem, abból dolgozz, ollózd, töltsd ki, szerkeszd át; amit nem, kódból”. |
| C | Mindent újrarajzoltatni | Elvetve: a tulajdonos ezt nem kéri. |

## 7. A „hogyan” – amit a tulajdonos döntött

- A roncs bal oldalt van, a szörnyek jobbról jönnek, a katona a roncs tetején áll, és ferdén lefelé lő.
- Egyetlen játék marad, a roncs váltja le a folyosót.
- A C változat lesz: ágyúhelyek a hajón és szétverhető talajcsapdák.
- Teljes felbontású grafika a koncepcióképek minőségében, a költség nem számít.
- A roncs sérülése kódból készül az ép roncsképre. A sérült és kritikus koncepcióképek más hajót ábrázolnak, ezeket nem használom.
- Ami nincs rajzban, azt kódból pótolom.

## 8. Részletes terv (az én döntéseim, a tulajdonos felülírhatja)

### 8.1 Képfeldolgozó lánc (`tools/build_assets.py`)

- **Háttér eltávolítása:** élről indított flood-fill a fekete, fehér, krémszínű és sakktáblás háttérre, színküszöbbel. A széleket 1 px-es puhítással simítja.
- **Feliratok levágása:** a kép alsó harmadában lévő címsávot és a GRIP/MUZZLE/sorszám címkéket összefüggő komponensek alapján azonosítja és kidobja (helyzet, méret és szín alapján). Ahol a felirat belelóg a rajzba (Railgun, Gatling), kézzel megadott maszk takarja ki, és a kiesett rész a szomszédos pixelekkel kitöltődik.
- **Animációs lapok szétvágása:** oszlop- és komponensdetektálással, kockánként külön képre, közös talppontra igazítva.
- **Kimenet:** `assets/game/<kategória>/<név>_<fázis>.webp` átlátszósággal, egységes méretarányban, a szörny relatív mérete szerint (max. 256 px magas, a Leviathan 384). Mellé egy `assets/game/manifest.json` kerül fogásponttal, torkolatponttal és talpponttal.
- A szkript újrafuttatható. Kézi beállítások (maszkok, vágási pontok) egy konfigurációs blokkban vannak, nem a képekben.

### 8.2 Melyik rajzból mi lesz

| Elem | Forrás | Megjegyzés |
|---|---|---|
| Agyköpő, Nyurga, Kiborg-Bio, Méhlény Hordozó, Csigaszörny, Sikoltó, Lidérc, Kopó, Pókanya, Polip-Isten, Leviathan (csontszínű), Hústorony (javított) | animációs lap | Egységes stílus, közvetlenül használható. |
| Hosszúkarú Kúszó, Hibrid Gólem, Agyvelő-Béka, Légy-Ember Bomba, Sziámi Iker, Puffadt Hulla, Csontvázas Vadász | **koncepciókép** + kódos „báb”-animáció | Az animációs lapjuk stílusa eltér a koncepcióétól. A báb-animáció: járásnál billegés és nyújtás, a test felosztva 2–3 sávra (fej, törzs, lábak), ezek külön mozognak; támadásnál előrelendülés; a képességeknél felfúvódás, szárnyrezgés, roham-dőlés. |
| Főhős, 0–1. páncél | `anim_hero` mozgáslap | állás, járás, lövés, gránát, adrenalin, találat, halál, félelem |
| Főhős, 2–7. páncél | páncél-koncepciókép + báb-animáció | ugyanazok az állapotok kódos transzformációval |
| 26 fegyver | fegyver-koncepciók | felirat és torkolattűz nélkül, fogás- és torkolatponttal |
| Roncs | `wreck_intact` (+ `wreck_concept` részletek) | 4 sérülésállapot kódból: horpadás- és lyukmatricák, szikra, tűz, füst, vér; a 4 fejlesztési szint ráhegesztett lemezekkel, tüskékkel, reflektorral |
| 4 torony, 4 csapda | torony- és csapdakoncepciók | |
| Háttér | `bg_far_machines` (leghátsó, besötétítve), `bg_midground` (középtér), `bg_ground` (talaj, perspektívába torzítva), `bg_water` (víz) | |
| Dekor | `decor_industrial`, `decor_horror_swamp` | elemenként kivágva, a háttérben és az előtérben elszórva |
| Főmenü | `bg_full_concept`, `bg_corridor_menu` | címképernyő |

A beégetett fegyvert a főhős lövési fázisáról kitörlöm. A felsőtest (kar és fegyver) a vállnál forog a célzás szögével, és mindig az aktuális fegyver sprite-ja van a kezében.

### 8.3 Renderelés

- **HD út:** a puffer eszközfelbontású (DPR legfeljebb 2), élsimítással. A régi pixeles út LOW minőségként megmarad tartaléknak; az AUTO minőség gyenge gépen erre vált.
- **Találati zónák változatlanok:** a sprite-ok a meglévő `hw`, `hh`, `foot` méretekre skálázva rajzolódnak. A szörnyek logikája, sebzése és sebessége nem változik.
- **Rétegek, hátulról előre:**
  1. távoli gépek (parallax 0.15);
  2. középtér (0.35);
  3. talaj;
  4. talajmatricák (vér, nyálka – a meglévő tartós padlóréteg);
  5. csapdák;
  6. szörnyek és gore, y szerint rendezve;
  7. roncs és tornyok;
  8. katona;
  9. lövedékek és effektek;
  10. köd;
  11. fények;
  12. víztükör;
  13. előtér-dekor;
  14. HUD.
- **Parallax:** a kamera enyhén követi a katona x-pozícióját és a képrázkódást (±24 px).
- **Köd:** 3 előre generált, ismételhető ködtextúra, `screen` keveréssel, lassan úszva, zöld árnyalattal. `state.heavy` esetén 1 réteg marad.
- **Fények:** a meglévő egyetlen fényudvar-sprite színezve. Torkolattűz, robbanás, lövedék, vészlámpa, terminál, szemek és a vizor kapja.
- **Részecskék:** porszemek (állandó, 40 db), szikrák, becsapódási füst.
- **Víztükör:** az alsó ~12% sáv. A felette lévő jelenetsávot 24 vízszintes szeletben, tükrözve, szinuszos eltolással, sötétítve és zöldesre színezve rajzolja vissza. `state.heavy` esetén 8 szelet.
- **Körvonal és cel-árnyékolás:** a rajzokon már rajta van. A kódból rajzolt elemek (sérülés, csapdahatás, gore-darabok) ugyanilyen sötét körvonalat kapnak.
- **Lebegő életerő-csík:** sérült szörny, csapda és torony fölött.

### 8.4 Roncs-bástya és katona

- A roncs bal oldalt helyezkedik el, nagyjából a képernyő 0–30%-án. Elülső fala ott van, ahol most a barikád (`getBarricadeX`), tehát a szörnyek ugyanott állnak meg és ütnek.
- **A katona a fedélzeten mozog:** joystick és WASD csak balra-jobbra mozgat. A függőleges mozgás megszűnik, mert a fedélzet magassága fix.
- **Célzás:** egér, jobb kar, érintés vagy auto-célzás, -60° és +15° között. A lövedékek a magasan lévő torkolatból indulnak, így a ferde szög magától adódik.
- **A szörnyek távolsági lövései** felfelé, a katona felé szállnak. A logika ugyanaz, csak a célpont magasabban van.
- **Ha a roncs életereje 0 lesz** (eddig: „A barikád átszakadt”): a szörnyek felmásznak a falon. 1,2 másodperces mászás-animáció után a fedélzetre kerülnek, és közelről támadják a katonát. Eddig ugyanígy a katonát érték el, csak most a magasság is látszik.
- Roncsfejlesztés, javítás és tüskés sebzés a meglévő barikád-értékekkel működik. Csak a nevük változik a boltban: „Barikád” → „Roncs”.

### 8.5 Tornyok (hajó)

- **4 ágyúhely:** 2 a fedélzeten, 2 az elülső falon. Mindegyiken egy torony állhat, 4 szinttel.
- **Típusok:**
  - **Géppuska:** a meglévő torony logikája.
  - **Lézer:** átható sugár.
  - **Tesla:** láncvillám és bénítás.
  - **Lángszóró:** rövid hatótáv, égetés.

  A sebzés a meglévő fegyverhatásokat (`fx`) használja újra.
- A mostani `turretLevel` mentése az 1. hely Géppuskájaként töltődik be, a régi mentés nem vész el.
- A tornyok nem sérülnek, mert a roncson vannak.

### 8.6 Csapdák (talaj)

- **Építés:** a HUD-on egy új **ÉPÍT** gomb (B billentyű). Csapdaválasztó jelenik meg, a talajra koppintva lerakod. Lerakás közben a játék ⅓ sebességre lassul, nem áll meg.
- Legfeljebb 6 csapda lehet a roncs és a képernyő 70%-a között.
- **Típusok:**

  | Csapda | Hatás | Mikor fogy el |
  |---|---|---|
  | Tüske | sebzés áthaladáskor | |
  | Elektromos kerítés | megállít és bénít | a szörnyek ütik, van életereje |
  | Savtó | lassít és savat okoz | |
  | Akna | egyszer felrobban | |

- A szörnyek a kerítést és a Tüskét ütik, ha útban van. Ha egy csapda életereje 0, összeroppan: szikra és törmelék marad utána.
- **A boltban új fül: ÉPÍTÉS.** Itt lehet tornyot telepíteni és fejleszteni, csapdát feloldani és fejleszteni (3 szint), valamint mindent javítani.

### 8.7 HUD és bolt

- **Elrendezés:**
  - bal felső sarok: nap, ölések, kombó;
  - jobb felső sarok: kredit;
  - középen fent: piros **RIASZTÁS** sáv, ha a roncs 30% alatt van, főellenség jön, vagy horda-éjszaka van;
  - bal alsó sarok: életerő, pajzs, hő és roncs-csík, fegyverhelyek;
  - jobb alsó sarok: TŰZ, ÉPÍT.
- **Stílus:** sötét, félig átlátszó, szögletes panelek vékony zöld vagy borostyán szegéllyel.
- **Betűméret:**
  - legalább 13 px telefonon, 15 px laptopon;
  - címkék 12 px, értékek 16–18 px;
  - boltban a fegyver neve 16 px, a leírás 13 px, a gomb 15 px.
- A bolt kártyái nagyobbak, a fegyvereknél a fegyver képével.
- A BOLT és MENÜ gomb megmarad, a lenyíló menü is.

### 8.8 Teljesítmény

- A sprite-ok betöltéskor a képernyőn megjelenő méretre méreteződnek. Így minden szörny egyetlen `drawImage` hívás.
- A gore-darabolás (`finishSprite`) chunkjai a lekicsinyített sprite-ból számolódnak.
- Telefonon 300 szörnynél a köd, a víztükör és a porszemek LOD-ot kapnak. A célérték marad: 60 FPS.

## 9. Fázisok (mindegyik játszható állapotban zárul, külön commit)

1. Képfeldolgozó lánc, `assets/game/` és a manifest.
2. HD renderút, rétegzett háttér, köd, fények, por, víztükör, új HUD és bolt nagy betűkkel.
3. Szörnyek, főhős és fegyverek az új sprite-okkal, gore-illesztéssel.
4. Roncs-bástya, a katona a fedélzeten, ferde célzás, mászó szörnyek.
5. Hajótornyok és talajcsapdák, ÉPÍTÉS fül.
6. `AGENTS.md`, README, `sw.js` (a képek is gyorsítótárba kerülnek), verziószám, a smoke-teszt bővítése (csapdalerakás, toronyvásárlás, HD-mód FPS).

## 10. Ami a megvalósítóra marad

- Pontos számértékek: torony- és csapdaárak, sebzések, csapda-életerők. Ezeket a meglévő árszintekhez igazítom (130–1500 Cr), és játéktesztelés után hangolom.
- A báb-animációk mozgásparaméterei.
- A dekorelemek elhelyezése.
