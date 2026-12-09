# Füstteszt

Önálló, böngészős (Playwright / Chromium) regressziós teszt a játékhoz.

## Futtatás

```
node tests/smoke.mjs
```

Előfeltétel: Node 18+ és telepített `playwright` (chromium). A teszt maga indít egy helyi
statikus szervert egy szabad porton, nem módosít semmit a repóban.

## Mit ellenőriz (telefon fekvő 844x390 és asztali 1366x768 nézetben)

- konzol- és oldalhibák hiánya
- főmenü, `#btn-start`, hullám és szörnyek megjelenése
- tüzelés (Space / érintés): ölés, pontszám, kredit nő vagy szörny HP csökken
- bolt nyitás/zárás (`#btn-open-shop`, `#btn-back-game`, ESC), szünet/folytatás (`#btn-pause`, `#btn-resume`, P)
- hibakereső (F3), stresszteszt (`#dg-stress`), FPS mérés, E100–E600 kódok hiánya a naplóban
- felső HUD gombok: legalább 40x40 px, nem fedik egymást, nem lógnak ki
- v19 HD: a HD képek betöltése (`HD.ready`), a főmenü háttere, a víztükör, a betűméretek (HUD, bolt), a riasztósáv, a HUD átfedése
- v19 roncs: a katona a fedélzeten marad (W/S nem mozdít, D jobbra visz), a célzás határai, a felmászó szörny, átméretezés után a fedélzet és a roncs helye (csak asztali profilon)
- v19 tornyok: régi `turretLevel` migrációja, vásárlás és fejlesztés pontos ára, mind a 4 toronytípus sebez, az ÉPÍTÉS fül 4 helykártyája
- v19 csapdák: lerakás pontos ára, a 6-os limit, tiltott helyek, a kerítés megállítja és a szörny üti, az akna robban, az építési mód kilép szünetre, az ÉPÍT gomb mérete és helye
- v20 bevezető: első indításkor elindul, képet rajzol, a KIHAGYÁS bezárja
- v20 főmenü: nagy csempék (legalább 48 px), az INTRÓ és az APK csempe
- v20 főellenség-csend: a kisebb szörnyek megdermednek, nem jön új szörny, a boss halálakor rohamoznak
- v20 rakéta-sorozatvető: töltődik, az R billentyű és a gomb indítja, a raktér kinyílik, a rakéták becsapódnak, újratöltés
- minden szörny HD képkockával, darabolás, a torkolat helye, mind a 26 fegyver lövése, a 8 páncélszint, a késleltetett HD-betöltés (indítás a HD előtt, majd váltás)
- asztali stressz-FPS HD módban legalább 50. Ezen a headless gépen ez határeset, az eredmény 50 körül ingadozik.

A játék állapotát az oldal `?debug` paraméterrel elérhető `window.__c1k` objektumából olvassa.

## Kimenet

PASS/FAIL táblázat; hiba esetén a kilépési kód nem nulla. Képernyőképek: `SHOT_DIR`
környezeti változóval megadott mappába (alapból a scratchpad) `test_*.png` néven.
