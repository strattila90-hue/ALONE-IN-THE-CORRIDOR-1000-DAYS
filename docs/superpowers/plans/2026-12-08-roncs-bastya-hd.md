# Roncs-bástya HD átalakítás – végrehajtási terv

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A beküldött koncepcióképekből készült HD grafika, roncs-bástya, hajótornyok és talajcsapdák, úgy, hogy minden meglévő funkció megmaradjon.

**Architecture:** Egy dev-időben futó Python-lánc (`tools/`) kivágja és átméretezi a koncepcióképeket WebP-atlaszokba. Ezeket base64-ként beírja az `index.html` két jelölő közé, így a fájl önálló marad. A játékban egy `HD` modul betölti a képeket. A meglévő `render()` HD ágat kap; a régi pixeles út LOW minőségként megmarad. Az új játékelemek (roncs, tornyok, csapdák) új `state`-mezőkként és függvényekként épülnek a meglévő ciklusba.

**Tech Stack:** Vanilla JS + Canvas 2D (`index.html`), Python 3 + Pillow + numpy + pytest (`tools/`), Node 22 + Playwright (`tests/smoke.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-08-roncs-bastya-hd-design.md`

## Global Constraints

- **Önálló `index.html`.** Az APK-burkoló csak az `index.html`-t tölti le a `main` ágról (`android-wrapper/src/hu/corridor1000d/MainActivity.java:30`), ezért külön képfájl a telefonon nem frissülne. Emiatt **a képek base64-ként az `index.html`-be kerülnek** a `/*HD-ASSETS-BEGIN*/` és `/*HD-ASSETS-END*/` jelölők közé. Ez eltér a spec 5. pontjától (`assets/game/`), és felülírja azt. Az `assets/game/` csak a köztes kimenet helye, a játék nem tölti be onnan.
- **Méretkeret:** a beágyazott képadat összesen legfeljebb 6 MB base64 lehet. A szkript ezt ellenőrzi, és túllépésnél hibával leáll.
- Nincs keretrendszer, nincs build lépés a játékhoz, nincs CDN. Offline is működnie kell.
- Magyar a felület. A gombokon SVG-ikonok vannak (`#ico-sprite`), emoji nincs.
- **Minden commit előtt:** `node --check` a kinyert szkripten, és a `node tests/smoke.mjs` futtatása, amelynek a végén `ÖSSZESÍTÉS: PASS` sor jelenik meg.
- **Minden olyan commitban, amely az `index.html`-t vagy az `sw.js`-t módosítja, emelkedik a `CACHE_NAME` (`sw.js:3`).** A záró taskban a `GAME_VERSION` `'v19'` lesz.
- **Nem változhat** a szörnyek `hp`, `speed`, `dmg`, `barDmg`, `radius` értéke, a fegyverstatisztika, és a fejlesztések ára és hatása.
- **Teljesítmény:** a debugger stressztesztje (+100 szörny) után az FPS legalább 50 a smoke-teszt asztali nézetében, HD módban is.
- **Betűméret:** HUD és bolt legalább 13 px telefonon (844×390), legalább 15 px asztalon (1366×768). Címkék 12 px-től.
- **Mentéskompatibilitás:** a régi `turretLevel` mentés az 1. ágyúhely Géppuskájává alakul.

## Review Focus

1. **Régi mentés betöltése** (v18, `turretLevel>0`, nincs `slots`) → nem omlik össze, a Géppuska az 1. helyen áll a régi szinttel. A teszt a 7. taskban van.
2. **Képernyő átméretezése vagy elforgatása játék közben** → a fedélzet, a roncs, a víz és a csapdák a helyükön maradnak, a katona nem esik le a fedélzetről. A teszt a 6. taskban van.
3. **Csapdalerakás menüben, szünetben vagy főellenség-intróban** → nem rak le semmit, nem marad lassítva a játék. A teszt a 8. taskban van.
4. **Lassú gép vagy LOW minőség** → a régi pixeles út hibátlanul fut, az új elemek (roncs, tornyok, csapdák) itt is látszanak, egyszerűsítve. A teszt a 2. taskban van.
5. **A HD képek még nem töltődtek be, amikor a játék indul** (gyors START) → `HD.ready` előtt a régi sprite rajzolódik, nincs hiba. A teszt a 2. taskban van.

---

## Fájlszerkezet

| Fájl | Felelősség |
|---|---|
| `tools/asset_config.py` (új) | Melyik koncepcióképből mi lesz: forrásfájl, típus (`single`/`sheet`), vágási dobozok, kézi maszkok, fogás-, torkolat- és talppontok, célmagasság. |
| `tools/build_assets.py` (új) | Háttéreltávolítás, feliratvágás, lapdarabolás, normalizálás, WebP-atlasz, manifest, beágyazás az `index.html`-be, méretkeret-ellenőrzés. |
| `tools/test_build_assets.py` (új) | pytest-egységtesztek szintetikus képeken. |
| `assets/game/` (új, generált) | Köztes kimenet ellenőrzéshez: atlaszok és `manifest.json`. |
| `index.html` | `HD` modul, HD render ág, új rendszerek (roncs, tornyok, csapdák), HUD, bolt. |
| `tests/smoke.mjs` | Új ellenőrzések taskonként. |
| `sw.js`, `AGENTS.md`, `README.md` | Verzió és dokumentáció. |

---

### Task 1: Képfeldolgozó lánc

**Files:**
- Create: `tools/asset_config.py`, `tools/build_assets.py`, `tools/test_build_assets.py`
- Modify: `index.html` (a `<script>` elejére kerül egy `/*HD-ASSETS-BEGIN*/const HD_DATA=null;/*HD-ASSETS-END*/` sor)

**Interfaces:**
- Produces:
  - `remove_background(img: Image) -> Image (RGBA)`: élről indított flood-fill a háttérszínre (a 4 sarok mediánja), tűrés 38, 1 px alfa-puhítás. A sakktábla-mintát két háttérszínnel kezeli.
  - `strip_labels(img: RGBA, boxes: list[tuple]) -> RGBA`: a konfigurációban megadott dobozok (felirat, címke, sorszám) átlátszóvá tétele. Ha `fill=True`, a kiesett lyukat a szomszédos pixelekből kitölti (`ImageFilter.MedianFilter(9)` ismételve a lyukon).
  - `split_sheet(img: RGBA, min_area: int = 2500) -> list[RGBA]`: összefüggő komponensek balról jobbra, sorok szerint rendezve. A közeli kis darabokat (< 6 px távolság) a nagyhoz vonja.
  - `normalize(frames: list[RGBA], height: int) -> list[RGBA]`: közös talppontra, a megadott magasságra.
  - `build_all(cfg) -> dict`: elkészíti a manifestet: `{ "monsters": {typeKey: {"frames": {"walk": [...], "attack": [...], "ability": [...]}, "puppet": bool, "w", "h", "foot"}}, "hero": {...}, "weapons": {id: {"grip": [x, y], "muzzle": [x, y], ...}}, "turrets": {...}, "traps": {...}, "wreck": {...}, "bg": {...}, "decor": [...] }`. Minden kép egy atlasz `[ai, x, y, w, h]` téglalapja.
  - `embed(index_path, manifest, atlases)`: kicseréli a jelölők közti részt erre: `const HD_DATA={m:<manifest json>,a:["data:image/webp;base64,..."]};`.
  - Parancssori futtatás: `python3 tools/build_assets.py`.
- **Konfiguráció** (`asset_config.py`, a spec 8.2 táblázata szerint):
  - lapról: `spitter lurker cyborg carrier snail screamer wraith hound spider kraken boss tower` a `anim_<key>.jpg`-ből; a boss forrása `anim_boss.jpg` (csontszínű), a tower forrása `anim_tower.jpg`;
  - bábként: `swarmer brute larva bomber twin bloat stalker` a `monster_<key>.jpg`-ből;
  - főhős: `anim_hero.jpg` (fázisok: `idle` 3, `walk` 4, `fire` 2, `grenade` 3, `adren` 2, `hit` 1, `death` 3, `fear` 1) a 0–1. páncélhoz; `hero_t2..t7.jpg` egyképes bábként;
  - fegyverek: 26 db `weapon_<id>.jpg`; tornyok: `turret_mg|laser|tesla|flame`; csapdák: `trap_spike|fence|acid|mine`; roncs: `wreck_intact.jpg`;
  - háttér: `bg_far_machines`, `bg_midground`, `bg_ground`, `bg_water` (JPEG-ként, átlátszóság nélkül, 1280 px széles);
  - dekor: `decor_industrial` 15 elem, `decor_horror_swamp` 20 elem.
- **Célmagasság (px):** `ENEMY_RADIUS × 7`, ami szörnyenként 70–364 px (a boss 52 → 364). Főhős 220, fegyver 90, torony 200, csapda 140, roncs 560.

- [x] **Step 1: Írd meg a teszteket** (`tools/test_build_assets.py`):
  - `test_remove_background_black`: 200×100 fekete kép, közepén 50×50 piros négyzet → a sarok alfa 0, a közép alfa 255.
  - `test_remove_background_checker`: 16 px-es sakktábla-háttér zöld körrel → a kör alfa 255, a sakktábla alfa 0.
  - `test_remove_background_keeps_dark_outline_inside`: fekete háttér, rajta egy fekete körvonalas fehér kör, amely nem érinti a szélt → a körvonal alfa 255.
  - `test_strip_labels`: egy doboz alfa 0 lesz, a dobozon kívül semmi nem változik.
  - `test_split_sheet_counts`: három különálló folt plusz egy 4 px-re lévő apró darab → 3 kocka, és az apró darab a középsőhöz tartozik.
  - `test_normalize_common_foot`: eltérő magasságú kockák → mind ugyanolyan magas, és az alsó nem átlátszó sor mind ugyanott van.
  - `test_build_all_covers_game`: a valós konfigurációval a manifestben megvan mind a 19 `ENEMY_TYPES`-kulcs, mind a 26 fegyver-id, 8 páncél, 4 torony, 4 csapda, a roncs és a 4 háttér. A kulcslistákat a teszt az `index.html`-ből regexszel olvassa ki.
  - `test_embed_size_limit`: a beágyazott adat legfeljebb 6 000 000 bájt.
- [x] **Step 2: Futtasd**, mind elbukik: `cd tools && python3 -m pytest -q`.
- [x] **Step 3: Valósítsd meg** a fenti függvényeket és a konfigurációt. A vágódobozokat a 97 koncepcióképen mérd ki. A `assets/game/_preview.png` kontaktlapot (minden kimenet szürke-kék sakktáblán) a szkript generálja: ezen ellenőrizd, hogy nem maradt felirat vagy háttérmaradék, és nem hiányzik testrész.
- [x] **Step 4: Futtasd újra:** `python3 -m pytest -q` → minden teszt PASS. `python3 tools/build_assets.py` lefut. Nézd meg a `_preview.png`-t, és javítsd a konfigurációt, amíg tiszta nem lesz.
- [x] **Step 5: Commit:** `feat(assets): koncepcióképek kivágása és beágyazása`. A commit tartalmazza a `tools/`, az `assets/game/` és az `index.html` változását, valamint a `CACHE_NAME` emelését.

### Task 2: HD betöltő és HD renderút (háttér, köd, fények, por, víztükör)

**Files:**
- Modify: `index.html`: új `HD` modul a `GAME_VERSION` sor után; a `render()` (5068. sortól), a `resizeCanvas()` (3274.) és a minőségbeállítás módosul.
- Test: `tests/smoke.mjs`

**Interfaces:**
- Consumes: `HD_DATA` (1. task).
- Produces:
  - `HD.load(): Promise<void>`: a képeket `createImageBitmap`-pel dekódolja.
  - `HD.ready: boolean`.
  - `HD.img(rectRef) -> {bmp, sx, sy, sw, sh}`.
  - `HD.frame(group, key, anim, i) -> rect | null`.
  - `HD.scaled(group, key, anim, i, h) -> ImageBitmap|Canvas`: a megadott képernyő-magasságra előre méretezett, gyorsítótárazott kép.
  - `useHD(): boolean`: igaz, ha `HD.ready && settings.quality !== 'low' && !lowQ`.
  - `drawWorldBg(w, h)`: parallax rétegek (távoli 0.15, középtér 0.35), talaj perspektívában `floorTopY()`…`floorBotY()` között, dekor.
  - `drawFog(dt)`, `drawDust(dt)`.
  - `drawWater(w, h)`: a víz sávja `floorBotY()`-tól a képernyő aljáig. 24 szelet, `state.heavy` esetén 8. A tükrözött forrássáv magassága megegyezik a vízsáv magasságával. Eltolás: `sin(t*1.7 + i*0.6) * 3 px`, sötétítés 55%, zöld árnyalat `rgba(40,70,40,.35)`.
  - `camX`: a parallax eltolás, `(player.x - 120) * 0.08`, ±24 px közé szorítva.
- **HD módban** a puffer az eszköz felbontásán (DPR legfeljebb 2) rajzol, élsimítással. A `PX` a játék logikájában nem változik: a HD ág saját transzformációt használ.
- **A beállítások `quality` értékei:** `AUTO`, `HIGH` és `LOW`. A LOW a régi pixeles út, HD nélkül. Az AUTO legalább 50 FPS-nél HD, alatta LOW.

- [x] **Step 1: Bővítsd a smoke-tesztet** (mindkét nézetben):
  - `hd betöltve`: `__c1k.HD.ready === true` legfeljebb 6 s-on belül, és a `HD.frame('monsters','spitter','walk',0)` nem null;
  - `hd korai start`: START azonnal, a `HD.ready` előtt, hiba nélkül, a szörnyek a régi sprite-tal jelennek meg;
  - `low mód`: a quality `low`-ra állítva 3 s játék alatt nincs konzolhiba, és a `useHD()` hamis;
  - `víztükör`: HD módban a képernyő alsó 8%-ának átlagos zöld csatornája nagyobb, mint a vörös.
  
  A `__c1k` objektumba bekerül a `HD` és a `useHD`.
- [x] **Step 2: Futtasd:** `node tests/smoke.mjs` → az új sorok FAIL-t adnak.
- [x] **Step 3: Valósítsd meg** a fenti interfészt. A köd 3 előre generált, ismételhető textúra (512×256, zajból), `screen` keveréssel, 6–14 px/s sebességgel, `state.heavy` esetén 1 réteg. A fények a meglévő fényudvar-sprite-tal készülnek (`addLight`), a vizor és a szemek is kapnak fényt. Por: 40 részecske, `state.heavy` esetén 12.
- [x] **Step 4: Futtasd újra:** `node tests/smoke.mjs` → `ÖSSZESÍTÉS: PASS`, az asztali stressz-FPS legalább 50. Készíts képernyőképet (`SHOT_DIR`), és nézd meg.
- [x] **Step 5: Commit:** `feat(hd): HD renderút, parallax háttér, köd, fények, víztükör`.

### Task 3: Taktikai HUD és bolt, nagy betűkkel

**Files:**
- Modify: `index.html`: a HUD és a `#menu-modal` CSS-e (130–945. sor) és a HUD-frissítés (`setTxt`/`setW`, 5700. sor körül), valamint egy új `#alert-banner` elem.
- Test: `tests/smoke.mjs`

**Interfaces:**
- Produces: `updateAlert()`. A piros sáv látszik, ha `barricadeHp < 0.3*barricadeMaxHp`, vagy főellenség él, vagy horda-éjszaka van. A szöveg: `⚠ RONCS KRITIKUS`, `⚠ LEVIATHAN`, illetve `⚠ HORDA-ÉJSZAKA`; a jelölés SVG-ikonnal készül, nem emojival.
- **Elrendezés:** a spec 8.7 szerint. Bal felső sarok: nap, ölések, kombó. Jobb felső sarok: kredit. Bal alsó sarok: életerő, pajzs, hő, roncs-csík és fegyverhelyek. A BOLT és MENÜ gomb megmarad.
- **Főmenü:** a `bg_full_concept` a címképernyő háttere (spec 8.2), a `#title-art` animált rajza fölött, 35%-os sötétítéssel. A `#title-art` megmarad.
- A smoke-teszthez: `főmenü háttér` ellenőrzés → a `#start-screen` háttérképe vagy canvas-a nem üres, ha `HD.ready`.

- [x] **Step 1: Bővítsd a smoke-tesztet:**
  - `betűméret`: mindkét nézetben a `#hud *` és a nyitott `#menu-modal *` látható szövegelemeinek legkisebb `getComputedStyle().fontSize` értéke legalább 13 px telefonon és legalább 15 px asztalon. A `.lbl`/`.hud-label` osztályú címkéknél a küszöb 12 px.
  - `riasztás`: `state.barricadeHp = 1` → az `#alert-banner` látható, és a szövege tartalmazza a `RONCS` szót.
  - `hud átfedés`: a HUD-panelek nem fedik egymást és a TŰZ gombot. A meglévő gombátfedés-ellenőrzés kiterjesztése.
- [x] **Step 2: Futtasd** → FAIL.
- [x] **Step 3: Valósítsd meg.** A panelek háttere `rgba(8,12,10,.72)`, 1 px `#5f7a3a` szegély, 2 px levágott sarok (`clip-path`). Az értékek betűtípusa monospace, a meglévő betűcsalád. A rövid képernyős (`max-height:500px`) CSS-szabályok 7–9 px-es betűit töröld, vagy emeld a küszöbre.
- [x] **Step 4: Futtasd** → PASS. Telefonos képernyőkép, és nézd meg.
- [x] **Step 5: Commit:** `feat(ui): taktikai HUD, riasztósáv, nagy betűs bolt`.

> **Megvalósítva (eltérések):** a bolt betűküszöbe mindkét nézetben 13 px (a spec 8.7 szerint a leírás 13 px), a címkéké 12 px. A főmenü háttere a `bg_full_concept` feliratok nélküli kivágása (`tools/asset_config.py` → `bg.full_concept`), a `#title-bg` canvasra rajzolva. Telefonon a HUD egy sorban marad (a veszélyszint és az ölésszámláló rejtve, a félelemnél csak ikon és csík); 780 px alatt két sorba tör.

### Task 4: Szörnyek HD sprite-tal és báb-animációval, gore-illesztéssel

**Files:**
- Modify: `index.html`: `drawEnemy(e)` (5573. sortól) HD ága, a halál és a darabolás (`goreDeath`, `dismember`), valamint a prewarm (6473. sortól).
- Test: `tests/smoke.mjs`

**Interfaces:**
- Consumes: `HD.scaled`, `HD.frame`, `useHD`.
- Produces:
  - `drawEnemyHD(e)`: választja ki az animációt. `attack` szól, ha a szörny a roncsnál üt (`e.atBar`) vagy köp; `ability` a képesség pillanatában (sikoly, teleport, gyógyítás, roham, felfúvódás); egyébként `walk`. A frame-léptetést a meglévő `e.animTimer` adja.
  - `puppetPose(e, t) -> {sx, sy, rot, bands:[{y0, y1, dx, rot}]}`: a bábként animált típusoknál 3 vízszintes sávban (fej, törzs, lábak) csúsztat és forgat. Paraméterek típusonként: amplitúdó, frekvencia, és a képesség-póz (bloat: `sx,sy = 1+0.18*inflate`; brute roham: `rot=-0.18`; bomber: szárnyrezgés, a felső sáv 30 Hz-en ±2 px).
  - A rajzolt magasság `e.hh*2.2`, a talppont `e.foot`. Ezen a hitbox nem változik.
  - Sérült szörny fölött 36 px széles lebegő életerő-csík, ha `hp < maxHp`.
  - A darabolás chunkjai a `HD.scaled(..., 64)` lekicsinyített képből számolódnak.

- [x] **Step 1: Bővítsd a smoke-tesztet:**
  - `minden szörny`: `ENEMY_TYPES` minden kulcsára `spawnEnemy(k)` hívás, 1 s futás, majd mind megölve `damageEnemy(e, 1e6)` hívással. A teszt elvárja, hogy ne legyen konzolhiba, a gibek száma nőjön, és minden típusnál meglegyen a `HD.frame('monsters', k, 'walk', 0)`.
  - `darabolás`: egy `swarmer` és egy `spitter` megölése `dismember`-rel nem dob hibát.
  
  A `__c1k` objektumba bekerül a `damageEnemy`.
- [x] **Step 2: Futtasd** → FAIL (a `damageEnemy` nincs kitéve, és a frame-ek sincsenek bekötve).
- [x] **Step 3: Valósítsd meg.** A `wraith` alfáját és a `e.lit`-et (5584. sor) a HD ágban is alkalmazd. A sziluettek (`silhouette`) HD módban a `HD.scaled` képből készülnek.
- [x] **Step 4: Futtasd** → PASS. Stresszteszt-FPS legalább 50. Képernyőkép 50 vegyes szörnnyel.
- [x] **Step 5: Commit:** `feat(hd): új szörny-sprite-ok, báb-animáció, gore illesztés`.

> **Megvalósítva (kiegészítés):** az AUTO minőség lassú megjelenítésnél előbb a HD belső felbontását csökkenti 75%-ra (`hdRes`, W705), és csak ha ez sem elég, vált a pixeles útra (W702). A fej nélküli tesztben a HD-út raszterelés-korlátos volt (a HD-szörnyek nélkül is ugyanígy), 75%-on stabil 54–60 FPS. A smoke-teszt a stressz-FPS-t a stresszteszt *után* méri, a hibakereső bezárásával.

### Task 5: Főhős és fegyverek HD-ben, forgó kar a vállnál

**Files:**
- Modify: `index.html`: `drawPlayer()` (5547. sortól), a `fireWeapon()` lövedék-kiindulópontja (3944. sortól) és a bolt fegyverkártyái (5770. sor körül).
- Test: `tests/smoke.mjs`

**Interfaces:**
- Consumes: a manifest `hero` és `weapons` része, az `HD.scaled`.
- Produces:
  - `heroAnim() -> {anim, i}`: a választás sorrendje: `death` (ha `gameOver`), `hit` (0,25 s találat után), `fear` (ha `fear > 85` és nem lő), `adren` (0,6 s az aktiválás után), `grenade` (0,5 s dobás után), `fire` (ha lő), `walk` (ha mozog), egyébként `idle`.
  - `shoulderPoint() -> {x, y}`.
  - `muzzlePoint() -> {x, y}`: a váll, a forgatás és a fegyver `muzzle` pontja alapján, az `aimAngle` szerint.
  - A lövedékek a `muzzlePoint()`-ból indulnak.
  - A 0–1. páncél a mozgáslapot használja, a 2–7. páncél a saját képét, bábként.
  - A beégetett fegyvert a manifestben megadott maszkkal kell levágni a lövés-fázisról. A `fire`/`idle` fázison a kar és az aktuális fegyver külön kép, amely a vállnál forog.
  - A bolt fegyverkártyáján a fegyver HD képe jelenik meg (`<canvas>` 96×36).

- [x] **Step 1: Bővítsd a smoke-tesztet:**
  - `torkolat`: a fegyver kiválasztása `selectWeapon('pulse_rifle')`, egy lövés, majd az első új lövedék kezdőpontja legfeljebb 12 px-re legyen a `muzzlePoint()`-tól.
  - `minden fegyver`: mind a 26 fegyver kiválasztása, egy lövéssel; nincs hiba, és minden fegyverre megvan a `HD.frame('weapons', id, 'main', 0)`.
  - `páncélok`: 0–7. `armorTier` → `drawPlayer` hiba nélkül fut.
  
  A `__c1k` objektumba bekerül a `muzzlePoint`.
- [x] **Step 2: Futtasd** → FAIL.
- [x] **Step 3: Valósítsd meg.**
- [x] **Step 4: Futtasd** → PASS. Képernyőkép 3 páncéllal és 3 fegyverrel.
- [x] **Step 5: Commit:** `feat(hd): R. Voss új sprite-okkal, forgó fegyveres kar`.

> **Megvalósítva (eltérés):** a fegyver mindig a kézben látszik (AGENTS-szabály), ezért járás közben is a maszkolt lövés-test rajzolódik, a lábak sávos lépés-animációjával; a mozgáslap járás-kockái (fegyver nélkül) nem kerülnek elő. A kar kódból rajzolt, két szakaszban (felkar–alkar), a markolatnál és az előagyon kesztyűvel.

### Task 6: Roncs-bástya, a katona a fedélzeten, ferde célzás, felmászó szörnyek

**Files:**
- Modify: `index.html`: a mozgás (4527–4545. sor), a `computeAim` és a célzás határai, `drawBarricade` (5511. sortól, HD ágon `drawWreck`), a roncs áttörése (4732. sor körül), az ellenséges lövedékek célpontja (4769. sor körül), a bolt barikád-szövegei (5876. sor körül).
- Test: `tests/smoke.mjs`

**Interfaces:**
- Produces:
  - `DECK_Y_FRAC = 0.30`, `deckY() = Math.round(state.height * DECK_Y_FRAC)`.
  - `wreckRect() -> {x0: 0, x1: getBarricadeX() + 20, top: deckY() + 14, bottom: floorBotY()}`.
  - `state.player.y = deckY()` mindig, a függőleges bemenetet a mozgás figyelmen kívül hagyja.
  - `AIM_MIN = -Math.PI * 60/180`, `AIM_MAX = Math.PI * 15/180`; a `state.aimAngle` mindig e két érték között marad.
  - `drawWreck()`: a `wreck_intact` kép, rajta a sérülés kódból a `barricadeHp/barricadeMaxHp` arány szerint:
    - ép: 70% fölött;
    - sérült: 40–70%, 6 horpadás- és lyukmatrica, szikra;
    - kritikus: 0–40%, +6 lyuk, tűz és füst;
    - áttört: 0%, az elülső fal beszakadt.

    A fejlesztési szint szerint (`barricadeLevel` 1–4): 2-es szinttől lemezek, 3-astól tüskék az elülső falon, 4-es szinten reflektor. A meglévő `barBlood` a falon jelenik meg.
  - **Felmászás:** ha `barricadeHp <= 0`, a falat elérő szörny `e.climb = 1.2` állapotba kerül. A 1,2 s alatt az `y` értéke lineárisan `deckY()`-ra változik, az `x` a fal élére (`getBarricadeX()`) kerül. Ezután a meglévő játékos-támadó logika fut. A felmászott szörny a fedélzeten balra mozog a katona felé.
  - A bolt szövegeiben a „Barikád” szó helyére „Roncs” kerül (`hud-bar-txt` címke, a bolt kártyái, a `'⚠ A BARIKÁD ÁTSZAKADT!'` → `'⚠ A RONCS ÁTSZAKADT!'`).

- [x] **Step 1: Bővítsd a smoke-tesztet:**
  - `fedélzet`: 0,5 s nyomva tartott W, majd 0,5 s S után a `player.y === deckY()`; D-re az `x` nő.
  - `célzás határ`: egeret a jobb felső, majd a jobb alsó sarokba visz → az `aimAngle` mindkét esetben `[AIM_MIN, AIM_MAX]`-ban van, és alsó sarokban 0,5 rad-nál kisebb.
  - `átméretezés`: `page.setViewportSize` 844×390 → 1366×768 → `player.y === deckY()`, és a víz sávjának teteje `floorBotY()`.
  - `felmászás`: `barricadeHp = 0`, egy `swarmer` a falnál → 2 s múlva `e.y` legfeljebb `deckY() + 2`.
  - `riasztás szöveg`: a sáv szövegében `RONCS` szerepel (a 3. task tesztje továbbra is PASS).
  
  A `__c1k` objektumba bekerül a `deckY`, `AIM_MIN`, `AIM_MAX`.
- [x] **Step 2: Futtasd** → FAIL.
- [x] **Step 3: Valósítsd meg.** A LOW (pixeles) úton a roncs egyszerűsített kódos téglalap-sziluett. Itt is működik a fedélzet és a mászás, mert ezek a logika részei.
- [x] **Step 4: Futtasd** → PASS, a régi tesztek is. Képernyőkép ép és kritikus roncsról.
- [x] **Step 5: Commit:** `feat: roncs-bástya, fedélzeti katona, ferde célzás, felmászó szörnyek`.

  **Megvalósítva, eltérésekkel:**
  - A célzás határa vászon-koordinátában van megadva (+ = lefelé): `AIM_MIN = -30°`, `AIM_MAX = +60°`. A terv -60°/+15° értékei matematikai irányt (+ = fel) feltételeztek. Vászon-koordinátában a katona a fedélzetről nem tudott volna a fal tövében álló szörnyekre lőni. A teszt feltételei (a tartományban marad, a jobb alsó saroknál < 0,5 rad) változatlanok.
  - A fedélzet felülete `deckFootY() = deckY() + 32`: itt van a hős és a felmászott szörny talpa. A mászó teszt ezért a talpat ellenőrzi (`e.y + e.foot === deckFootY()` ±2), és azt, hogy `e.y <= deckFootY()`.
  - A roncs statikus része (kép, lemezek, horpadások, lyukak, rés, tüskék) egy levágott, gyorsítótárazott vásznon van. Képkockánként csak egy `drawImage` és az élő effektek futnak, így az asztali stressz-FPS 50 fölött marad.
  - A lidérc a falnál akkor is felmászik, ha a roncs ép, mert eddig is átment a barikádon. A felmászott szörny a fedélzeten balra halad.
  - A nem pénz jellegű tárgyak mágnesénél a függőleges távolság 0,35-ös súllyal számít, hogy a fedélzetről is elérhetők legyenek.
  - A súgóban: „A / D, ← →: mozgás a fedélzeten”.
  - Az átméretezési teszt csak az asztali profilon fut, mert mobil emulációban a Playwright nem méretez ablakot. Ez a profil mindkét méretet lefedi.

### Task 7: Hajótornyok (4 ágyúhely) és ÉPÍTÉS fül

**Files:**
- Modify: `index.html`: a mostani torony logikája (4550–4565. sor) általánosítva, a rajzolás (5174. sor), a bolt (5880. sor körül, új fül), a mentés és betöltés, a reset (3363. sor).
- Test: `tests/smoke.mjs`

**Interfaces:**
- Produces:
  - `TURRET_DEFS = { mg: {...}, laser: {...}, tesla: {...}, flame: {...} }`. Minden típus mezői: `name`, `cost(lvl)`, `dmg(lvl)`, `cd(lvl)`, `range`, `fx`.
    - **mg** (Géppuska): a mostani értékek. `cost = 140 + 130*lvl`, `dmg = 8 + 5*L`, `cd = max(0.07, 0.36 - 0.06*L)`, `range = ∞`.
    - **laser** (Lézer): `cost = 260 + 180*lvl`, `dmg = 30 + 15*L`, `cd = 0.9 - 0.1*L`, átható sugár, `pierce 99`.
    - **tesla** (Tesla): `cost = 320 + 200*lvl`, `dmg = 24 + 12*L`, `cd = 1.1 - 0.1*L`, lánc `3 + L` célra, `fx: 'stun'`.
    - **flame** (Lángszóró): `cost = 220 + 160*lvl`, `dmg = 6 + 3*L`, `cd = 0.08`, `range = 240`, `fx: 'burn'`.

    Itt `lvl` a jelenlegi szint (0 = telepítés), `L` az új szint (1–4).
  - `state.slots`: 4 elemű tömb, elemei `{type: null | 'mg' | ..., lvl: 0..4}`. A 0–1. hely a fedélzeten van, a 2–3. az elülső falon. A helyek pozíciója a `wreckRect()`-ből számolódik.
  - `slotPos(i) -> {x, y}`.
  - `buySlot(i, type) -> bool`: telepítés, csak üres helyre.
  - `upgradeSlot(i) -> bool`: a maximum a 4-es szint.
  - `sellSlot(i)`: a ráköltött összeg 50%-át adja vissza.
  - `updateTurrets(dt)`.
  - **Migráció betöltéskor:** ha `turretLevel > 0` és nincs `slots`, akkor `slots[0] = {type: 'mg', lvl: turretLevel}`. A `turretLevel` mező megmarad, a régi kód csak a migrációban olvassa.
  - **Új bolt-fül:** `ÉPÍTÉS` (ikon: `i-wrench`, új SVG szimbólum). Tartalma: a 4 hely kártyája típusválasztóval, fejlesztéssel és eladással. A csapdakártyák a 8. taskban kerülnek ide.
  - A mostani „Autonóm Gépfegyver-torony” kártya kikerül a „Barikád és rendszerek” fülről, és erre a fülre kerül át.

- [x] **Step 1: Bővítsd a smoke-tesztet:**
  - `régi mentés`: a `localStorage`-ba v18-as mentés kerül (`turretLevel: 3`, `slots` nélkül), ezt betölti → `slots[0]` értéke `{type: 'mg', lvl: 3}`.
  - `torony vásárlás`: `coins = 5000`, majd `buySlot(1, 'tesla')` és `upgradeSlot(1)` → `lvl 2`, és a kredit pontosan `320 + 520`-szal csökken.
  - `torony lő`: 4 típus a 4 helyen, 5 `swarmer` → 3 s alatt a szörnyek összes HP-ja csökken, nincs hiba.
  - `bolt fül`: a `#tab-build` gomb létezik, kattintásra 4 helykártya jelenik meg.
  
  A `__c1k` objektumba bekerül a `buySlot`, `upgradeSlot`, `TURRET_DEFS`.
- [x] **Step 2: Futtasd** → FAIL.
- [x] **Step 3: Valósítsd meg.** A HD rajz a `turret_*` képekből készül, a cső vagy a fej az elforgatott felső 40%. A LOW úton egyszerűsített kódos torony jelenik meg. A lövések a meglévő `state.projectiles`, `chain` és `flame` lövedéktípusokat használják.
- [x] **Step 4: Futtasd** → PASS.
- [x] **Step 5: Commit:** `feat: 4 ágyúhely, 4 toronytípus, ÉPÍTÉS fül, mentésmigráció`.

  **Megvalósítva, eltérésekkel:**
  - A v18-ban nincs futásmentés, csak a beállítások (`c1k_settings`) és a rekordok (`c1k_best`) mentődnek. Ezért a migráció a `migrateTurrets(st)` függvény. Ha egy állapotban `turretLevel > 0` van, de nincs `slots`, a függvény ugyanazon a szinten Géppuskát tesz az 1. helyre. Az `updateTurrets` és az ÉPÍTÉS fül is meghívja. A „régi mentés” teszt közvetlenül egy v18-alakú objektumon ellenőrzi (`{turretLevel: 3}`). Új mentési rendszer nem készült, mert az hatókörön kívül esik.
  - A helyek mérete: a fedélzeten 44, a falon 40 logikai képpont. A kép a `turretVis()` szerint legfeljebb -0,35…+0,45 rad-ot dől, hogy a felső 40% ne torzuljon; a lövés iránya a valódi célzási szög.
  - Minden tornyon színes állapotjelző lámpa és szintjelző pöttyök vannak. Az üres helyen egy felcsavarozott talplemez látszik.
  - A bolt jelvénye ("!") jelez, ha van megfizethető telepítés vagy fejlesztés.

### Task 8: Talajcsapdák építése

**Files:**
- Modify: `index.html`: új rendszer a `updateTurrets` mellé, a szörnyek mozgása (4717–4750. sor körül: a csapdánál megállás), a HUD `ÉPÍT` gombja, a B billentyű, a bolt ÉPÍTÉS füle.
- Test: `tests/smoke.mjs`

**Interfaces:**
- Consumes: az ÉPÍTÉS fül (7. task), a `deckY`, `floorTopY`, `floorBotY`.
- Produces:
  - `TRAP_DEFS`, típusonként: `cost`, `hp`, `w`, `h` és a hatás. Szintenként (1–3) a hatás ×1,5, a fejlesztés ára `cost × lvl`.

    | Kulcs | Név | Ár | Életerő | Hatás |
    |---|---|---|---|---|
    | `spike` | Tüske | 120 | 220 | 18 sebzés/s az áthaladóknak |
    | `fence` | Elektromos kerítés | 180 | 300 | megállítja a szörnyet, 0,6 s bénítás 1,5 s-onként, 10 sebzés |
    | `acid` | Savtó | 160 | ∞ (nem ütik) | 50% lassítás, `fx: 'acid'` |
    | `mine` | Akna | 90 | 1 | egyszer robban: 160 sebzés, 110 sugár, a meglévő `explodeAt`-tel |

  - `state.traps`: tömb, elemei `{type, lvl, x, y, hp, maxHp, cd}`. Legfeljebb 6 csapda lehet.
  - `state.unlockedTraps`: a boltban feloldott típusok halmaza. Az első feloldás ára a `cost`.
  - `canPlaceTrap(x, y) -> bool`: igaz, ha `getBarricadeX() + 30 <= x <= state.width * 0.7`, `floorTopY() + 20 <= y <= floorBotY() - 10`, és nincs más csapda 40 px-en belül.
  - `placeTrap(type, x, y) -> bool`: levonja az árat (minden lerakás fizetős), és lerakja a csapdát.
  - **Építési mód:** `state.buildMode = {type} | null`. Bekapcsolva `state.timeScale = 1/3`, kilépéskor 1. Koppintás vagy kattintás a talajon `placeTrap`-et hív. ESC vagy a gomb újbóli megnyomása kilép.
  - **Az építési mód nem kapcsol be,** és ha be van kapcsolva, azonnal kilép, ha `paused`, `gameOver`, nyitva van a bolt vagy a menü, vagy a főellenség-intró banner látszik.
  - **Szörnyek a csapdánál:** a `spike` és a `fence` úgy működik, mint a barikád: a szörny megáll, és a `barDmg`-vel üti. Ha a csapda életereje 0, összeroppan (szikra, törmelék-gib), és kikerül a listából. A `wraith` átmegy rajtuk, ugyanúgy, mint a barikádon.
  - **Javítás a boltban:** a csapda `cost × 0.25`, és teljes életerőre állítja.

- [x] **Step 1: Bővítsd a smoke-tesztet:**
  - `csapda lerakás`: `unlockedTraps.add('spike')`, `coins = 1000`, `placeTrap('spike', barX + 100, floorMid)` → `true`, a kredit 120-szal csökken.
  - `csapda limit`: a 7. lerakás `false`.
  - `csapda tiltott hely`: `x = 10` → `false`; a roncs mögé sem rakható.
  - `kerítés megállít`: egy `fence` és egy `swarmer` előtte → 1,5 s múlva a szörny `x`-e legfeljebb `fence.x + 30`, és a kerítés életereje csökkent.
  - `akna`: 1 `mine` + 1 `swarmer` rajta → a szörny meghal, az akna eltűnik.
  - `építési mód szünetben`: `buildMode` bekapcsolva, P → `buildMode === null` és `timeScale === 1`.
  - `ÉPÍT gomb`: a gomb látható, legalább 44×44 px, és nem fedi a TŰZ gombot.
  
  A `__c1k` objektumba bekerül a `placeTrap`, `TRAP_DEFS`, `enterBuild`, `exitBuild`.
- [x] **Step 2: Futtasd** → FAIL.
- [x] **Step 3: Valósítsd meg.** Ha még nincs `state.timeScale` a fő ciklusban, add hozzá: a `dt` szorzója legyen, és a `hitStop` előtt alkalmazódjon. HD rajz: `trap_*` képek, a kerítésen animált villám, a savtón buborék. Lebegő életerő-csík jelenik meg, ha `hp < maxHp`.
- [x] **Step 4: Futtasd** → PASS.
- [x] **Step 5: Commit:** `feat: talajcsapdák, építési mód, ÉPÍTÉS fül bővítése`.

  **Megvalósítva, eltérésekkel:**
  - Rajzolt méretek (logikai px): tüske 94×30, kerítés 123×52, savtó 99×30, akna 72×28. Az ütközés külön félszélességgel (`cw`: 34/22/38/20) és talp-sávval (`lane`) számol, hogy a széles kerítéskép ne fogja meg a mellette elhaladókat.
  - A B billentyű eddig a boltot nyitotta. Most építési módot kapcsol. Ha még nincs feloldott csapda, a boltot nyitja meg az ÉPÍTÉS fülön, így a régi viselkedés is megmarad. Építési módban az ESC és a jobb egérgomb kilép.
  - Az ÉPÍT gomb (`#btn-build`) önálló, rögzített gomb: telefonon jobb alul, asztalon a súgósor fölött. A "KÉSZ" felirat jelzi, ha az építési mód aktív. A gomb fénye `outline`, nem elmosott `box-shadow`.
  - Építési módban a rakható sáv zölden, szaggatott kerettel látszik. Egérrel előnézet is van: zöld, ha lerakható, piros, ha nem. Felül súgósáv mutatja a típust, az árat és a darabszámot.
  - A tüske a sebzést tört részekben gyűjti, mert a `damageEnemy` legalább 1-et sebez, és képkockánként túl sokat adna. A kerítés áramütése csak akkor indul újra 1,5 s után, ha talált valakit; különben 0,1 s múlva újra próbál.
  - A főellenség-intró 3 s-ig tart (`state.bossIntroT`). Ez alatt az építési mód nem kapcsol be, és ha be volt kapcsolva, kilép.
  - A bolt ÉPÍTÉS fülének csapdarésze: feloldás, lerakás (bezárja a boltot, és építési módba lép), a lerakott csapdák fejlesztése (`cost × lvl`, legfeljebb 3) és javítása (`cost × 0,25`).
  - Teszt-megjegyzés: a kerítéstesztben a szörny első ütéséig hátralévő idő 0,2 s, hogy a bénítás ne tegye véletlenszerűvé az eredményt. Az „asztali stressz-FPS ≥ 50” lépés ezen a headless gépen 50 körül ingadozik: egy A/B mérés szerint a HEAD-del azonos, a változás nem lassít.

### Task 9: Lezárás – dokumentáció, verzió, teljes ellenőrzés

**Files:**
- Modify: `sw.js` (`CACHE_NAME`), `index.html` (`GAME_VERSION = 'v19'`), `AGENTS.md`, `README.md`, `tests/README.md`

- [x] **Step 1: `AGENTS.md`**
  - A „Main direction” rész átírása a spec 1. és 7. pontja szerint: HD kézzel rajzolt stílus, roncs-bástya, hibrid műfaj.
  - A PX-szabály kiegészítése: a LOW úton marad.
  - A „no external assets” mellé: a képek beágyazva vannak, forrásuk az `assets/concept/`, és a `tools/build_assets.py` készíti őket.
  - Új checklist-pontok: v19 roncs, tornyok, csapdák, HD rétegek, nagy betűs HUD.
- [x] **Step 2: `README.md`**
  - „v19 – Roncs-bástya” szakasz magyarul.
  - Az irányítás frissítése: fedélzeti mozgás, ÉPÍT/B, csapdák.
- [x] **Step 3: Teljes ellenőrzés**
  - `python3 -m pytest -q tools`
  - `node tests/smoke.mjs` → `ÖSSZESÍTÉS: PASS`
  - `node --check` a kinyert szkripten
  - Képernyőkép telefonos és asztali nézetben; nézd meg, egyeznek-e a koncepcióval.
- [x] **Step 4: Commit és push** az ágra: `v19: roncs-bástya HD – dokumentáció és verzió`.

  **Megvalósítva:**
  - `GAME_VERSION = 'v19'`, `CACHE_NAME` v28. Az `AGENTS.md`, a `README.md` és a `tests/README.md` frissült.
  - Ellenőrzés:
    - `python3 -m pytest -q tools`: 9 passed.
    - `node --check`: OK.
    - `node tests/smoke.mjs`: kétszer egymás után `ÖSSZESÍTÉS: PASS`.
    - Telefonos és asztali képernyőkép tornyokkal, csapdákkal és szörnyekkel.
  - **Kiegészítés:** az AUTO minőség új lépcsője 60%-os HD belső felbontás (75% után, a pixeles út előtt). A profilozás szerint a fej nélküli asztali stresszben a képkockaidő 84%-a natív raszterezés, a JS elhanyagolható. Ezért ezen a gépen az „asztali stressz-FPS ≥ 50” lépés 50 körül ingadozott, és a 75%-os lépcső után néha pixeles módra váltott. A 60%-os lépcső a lassú telefonokon is tovább tartja a HD kinézetet.

