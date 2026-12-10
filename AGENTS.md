# ⚠️ NOTICE TO ALL AI ASSISTANTS / FIGYELMEZTETÉS MINDEN MI-NAK

**Read this before touching any file. / Olvasd el, mielőtt bármely fájlhoz nyúlsz.**

This repo is **ALONE IN THE CORRIDOR: 1000 DAYS** – a hand-drawn HD sci-fi survival-horror hybrid: shooter + tower defense + gore horror (HTML5 Canvas + vanilla JS, PWA, Hungarian UI). Since v19 ("Roncs-bástya", owner decision) the default look is the HD concept-art style; the old pixel renderer stays as the LOW quality path.
The current version is the owner's **accepted baseline**. You may change it **only to make it better**, and **never away from the main direction**.

## Main direction (DO NOT change)
- **Genre/style (v19):** a new hybrid genre – you control the soldier and shoot (shooter), you build turrets and traps (tower defense), and it is splatter horror. Hand-drawn, comic-like HD art in the quality of the concept images (`assets/concept/`): thick outlines, toxic green fog, glows, dust, water reflection, parallax layers. Tech-noir survival horror. The **LOW quality path** keeps the old low-res pixel renderer (buffer upscaled with nearest-neighbor) and must keep working.
- **Setting:** the crashed wreck of the cargo spaceship ISV Hollow Mary on the left, rust, hazard stripes, containers, pulsing flesh growths, slime, blood.
- **Gore:** blood, slime, flesh chunks (gibs that bounce and stay on the floor), blood decals.
- **Monsters:** drawn from horror references – long limbs, exposed ribs, exposed brain, human–monster hybrids (skull faces, faceless, brain-frog, skull-millipede boss).
- **Gameplay (v19):** the **wreck (Roncs) replaces the barricade** on the left. R. Voss stands on its deck (fixed height, moves only left/right) and shoots at an angle, down at the monsters coming from the right. When the wreck's HP hits 0, monsters climb onto the deck. There are 4 turret slots on the ship and up to 6 smashable floor traps in front of it. Waves, a boss every 5th wave, credits, armor/exosuit tiers, many weapons.
- **UI:** metal/rust panels, big rounded buttons with hand-drawn SVG icons (v17); top bar is horror-styled and holds ONLY the BOLT (shop) and MENÜ (pause) buttons (v18, owner request) – everything else lives in the creeping dropdown under MENÜ. Hungarian language.
- **Platform:** landscape mobile-first PWA, offline (service worker), PWABuilder/APK compatible, plus a laptop/desktop layout.

## Hard rules
1. **Only improve. No regressions.** Everything listed below must still exist and work after your change.
2. **Do not rewrite from scratch**, do not swap the art style, theme, language, genre, or tech stack (no frameworks, no build step for the game, no external assets/CDNs – must work offline). The HD images are the game's own: they are **embedded in `index.html`** (`/*HD-ASSETS-BEGIN*/ … /*HD-ASSETS-END*/`, base64 WebP atlases + manifest, limit 6 MB). The source drawings are in `assets/concept/`, and `python3 tools/build_assets.py` regenerates them (dev-time Python + PIL, deterministic; config in `tools/asset_config.py`, tests: `python3 -m pytest -q tools`). Never hand-edit the embedded block.
3. **Do not remove or nerf** existing weapons, enemies, buttons, upgrades or screens without an explicit request from the owner.
4. Prefer **small, targeted edits**. Keep `index.html` self-contained.
5. **Bump `CACHE_NAME` in `sw.js`** on every change that touches shipped files, so installed PWAs update.
6. Keep touch controls (joystick, FIRE, AUTO, weapon switch) and keyboard controls working; keep phone and laptop layouts usable.
7. Before finishing: syntax-check the script (`node --check`), and make sure the game starts, a wave spawns, shooting works, the shop opens, pause works.
8. If unsure whether something is an improvement or a change of direction – **leave it as is and ask the owner.**

## Feature checklist (must remain)
- 16+ weapons (shotgun … singularity, incl. flamethrower, minigun, rocket launcher, bio cannon, nail gun, saw launcher, chain tesla, napalm mortar) with per-weapon **fire-rate and damage upgrades** (Armory / Fegyvertár; v18: 20/20/10/10 levels, MESTER at half, ⭐⭐ LEGENDA at max), per-weapon projectile kinds and status effects (burn/slow/stun/acid/knockback), visible gun model in the hero's hands
- **Turrets (v19):** 4 slots (0–1 on the deck, 2–3 on the front wall), 4 types (`TURRET_DEFS`: mg = the old autonomous machine gun with the same values, laser, tesla, flame), 4 levels each, sell for 50%, in the shop's **ÉPÍTÉS** tab; `migrateTurrets` turns an old `turretLevel` into slot 1's machine gun
- Armor tiers, wreck (Roncs, formerly barricade) upgrades/repair, cooling, magnet upgrades, heat system
- 10 enemy types + Leviathan boss, gibs/blood/slime effects, shaded wet-look monster sprites (finishSprite), corpses, glowing eyes, breathing/twitch, wounds
- Extra monsters: Nyurga (tall long-limbed human), Csigaszörny (snail), Kiborg-Bio (cyborg), Polip-Isten (Cthulhu-like octopus)
- Animated noir 2D title-screen illustration (canvas #title-art) with soldier + monster line-up
- Exosuit-human hero sprite (detailed, with backpack) that changes per armor tier (4 looks)
- **Pause button (⏸ / P key)**, **Refresh/update button (⟳)** that clears caches and reloads, UI size − / + setting
- Audio engine (Web Audio synth), mute button, diagnostics button
- PWA: `manifest.json` (landscape, fullscreen), `sw.js`, `icon.svg`
- v8 horror systems: **fear meter** (darkness, hallucinations, whispers, trembling aim), flashlight-cone lighting + glowing eyes, blackout events, raj-roham surges, jump scares (toggle in settings), story log (diary line per day), hero barks
- v8 meat-grinder: combo tiers (VÉRFÜRDŐ … 1000 NAP DÜHE), sprite-shatter gibs baked into a persistent floor layer, hit-stop, grenade (G), adrenaline (F)
- v8 UI/controls: main menu views (Napló, Irányítás, Beállítások), custom riveted `.hbtn` buttons, settings persisted (`c1k_settings`), records (`c1k_best`), floating joystick, multitouch-safe fire, tap-anywhere-right fire, mouse aim, number keys/wheel, gamepad, weapon strip
- Pixel buffer uses PX=2 so the 34px hero/monster sprites stay 1:1 (don't raise PX again) – this applies to the **LOW (pixel) path**; the HD path renders at device resolution (DPR ≤ 2, AUTO may drop it to 75%, then 60% – `hdRes`, W705)
- v13 performance & debug: cached static corridor background, single glow sprite for all lights (no per-light gradients), x-grid projectile collision, effect LOD when >80 monsters (`state.heavy`), audio voice budget + cached noise buffers – 300+ monsters must stay smooth
- v13 **built-in debugger** (📊 / F3 / tap the FPS meter) with error codes E100–E600 / W700–W703, copyable report, stress test (+100 monsters), quality AUTO/HIGH/LOW; **FPS meter** (setting); **blood drying** speed setting (GYORS/NORMÁL/LASSÚ); compact one-row HUD on short screens, raised floor (bigger play area)
- v14 late-game: 5 extra monster types – Bőrtelen Kopó (hound, packs, day 8+), Pókanya (spider, zig-zag, day 7+), Puffadt Hulla (bloat, acid burst on death, day 10+), Sziámi Iker (twin, splits in two, day 12+), Hústorony (tower, heals nearby monsters, day 15+); higher spawn ceiling from day 8 (up to 200), bigger packs, **HORDA-ÉJSZAKA** every 3rd non-boss day from day 9 (40 + 4×day monsters)
- v15 mobile GPU: sprite chunks computed on CPU in finishSprite (no getImageData on GPU canvases in-game), sprites/silhouettes prewarmed in the menu, HUD bars use transform (no layout), target-time 60 FPS limiter (90 Hz safe), faster auto-low-quality (hides CSS scanlines), version + display Hz in debugger/report

- v16 arsenal: **26 weapons** (10 new cinematic ones: revolver, auto_shotgun, dragon_breath, laser_gatling, harpoon, quad_rocket (homing), ion_storm, cluster_mortar, sun_lance (wide beam), antimatter), `WEAPON_CINE` flash/ring/sparks on heavy weapons, 4 upgrade branches per weapon (`UP_DEFS`: rate 10, damage 10, cooling 5, crit 5, ⭐ MASTER +15%), **8 armor tiers** (4 new, hero sprite per tier), **armor modules** (`ARMOR_MODS`: plating, shield capacitor, shield regen, servos), uniform pictogram icon buttons (`.ico-btn`, `.ico-pad`, `.up-btn`), pictogram HUD labels, **version number** shown in main menu, pause menu and in-game corner (`#ver-tag`, from `GAME_VERSION`)

## Ideas that fit the direction (welcome)
Better hero sprite, redrawn barricade, boss animations, more monster hybrids, story screens between waves, custom icon, save/high-score, more gore polish, performance tuning.

- v17 look & feel: **hand-drawn SVG icon sprite** (`#ico-sprite`, `<svg class="ic"><use href="#i-…"/></svg>`, no emoji on buttons), **big rounded vivid buttons** (top bar 54px / 46px on phone, color-coded per function), pad buttons show name + state (AUTO / FEGYVER / GRÁNÁT / ADRENALIN), **press feedback** on every button (press-in, glow ring, short vibration – `v17PressFx`), pause button icon switches ⏸/▶; **organic monster shading** baked once (`shadeOrganic`: rim light, AO, subsurface red, veins, wet specular, outline), walk lean/sway, pulsing eyes, drool drips (all skipped when `state.heavy`)
- v17 **autonomous test**: `node tests/smoke.mjs` (phone + desktop, start/wave/fire/shop/pause/stress/FPS/errors/HUD button size) – must print `ÖSSZESÍTÉS: PASS` before every merge
- v18 horror UI: top bar = BOLT + MENÜ only (`#btn-audio`, `#btn-refresh`, `#btn-diag` stay in the DOM but hidden; sound/debugger/refresh are in the dropdown `#pause-screen`, which creeps down under MENÜ, tap outside = resume), horror-styled shop (`#menu-modal`), uniform 2-column upgrade buttons with level bar `n/max`, shop body scrolls by touch (`touch-action:pan-y`) so every upgrade is reachable; **2× upgrade levels** (weapons r/d 20, h/c 10; armor mods p/s/r 20, m 10) with diminishing steps above the old max
- v18 gore & twists: arterial spurts, drag smears, pustules, bile, intestine gibs, maggots, twitching corpses, dismemberment (head off / split), blood on barricade + screen edges (`goreEnemy`, `drawEnemyGore`, `dismember`, `spawnGuts`, `goreDeath`); rare telegraphed **twists** from day 2 (`twistUpdate`, debug: `__c1k.forceTwist('rise'|'parasite'|'vent'|'flicker'|'pile')`)
- v18 audio: master compressor+limiter, echo bus, fear-reactive ship drone, metal groans/creaks, wet growls, shrieks, `stinger`, `bossRoar`, gore sounds (`splatter`, `burst`, `deathRattle`, `bodyThud`, `meatSlap`, `slither`, `boneCrack`), a distinct synthesized sound for each of the 26 weapons (rate-limited, weighted voice budget)
- v19 **Roncs-bástya HD** (spec: `docs/superpowers/specs/2026-12-08-roncs-bastya-hd-design.md`, plan: `docs/superpowers/plans/2026-12-08-roncs-bastya-hd.md`):
  - **HD layers:** `HD` module (`HD.load/frame/scaled`), `useHD()` (HD unless quality LOW), parallax background, toxic fog, glow lights, water reflection, title-screen concept background (`#title-bg`); W704 = HD failed to load (pixel path stays), W705 = HD internal resolution lowered (75%, then 60%).
  - **HD monsters:** 19 types with walk/attack/ability frames and puppet animation, gore and dismemberment fitted on the new sprites, death sprites for gibs.
  - **HD hero:** R. Voss per armor tier, with a separate gun image rotating at the shoulder (`muzzlePoint()`).
  - **Wreck:** `drawWreck` (HD image + code-drawn damage: dents < 70%, holes/fire/smoke < 40%, breach at 0%; plates/spikes/searchlight at levels 2/3/4; LOW: simple silhouette + the old barricade as front wall), `deckY()`/`deckFootY()`/`wreckRect()`.
  - **Deck and aim:** the soldier is locked to the deck (`player.y === deckY()`); aim is in canvas coordinates within `AIM_MIN = -30°` … `AIM_MAX = +60°` (+ = down); monsters climb (`e.climb` 1.2 s → `e.onDeck`).
  - **Traps:** `TRAP_DEFS` spike/fence/acid/mine, max 6, unlock + per-placement price, upgrade (×1.5 per level, max 3) and repair in the ÉPÍTÉS tab. **Build mode** (`#btn-build` ÉPÍT button / B key, ESC exits) runs at 1/3 time (`state.timeScale`) and exits on pause/shop/menu/death/boss intro. Spike and fence block monsters like the wreck and can be smashed.
  - **Tactical HUD:** big readable text (HUD ≥ 13 px on phone / 15 px on desktop, labels ≥ 12 px, shop ≥ 13 px), kill counter, red alert banner (RONCS KRITIKUS / RONCS ÁTTÖRVE / LEVIATHAN / HORDA-ÉJSZAKA).
- v20 (plan/status: `docs/superpowers/plans/2026-12-09-v20.md`):
  - **Type:** bigger letters/numbers (the v20 Audiowide + Oxanium fonts were replaced by the game's own fonts in v23, see below); `GAME_VERSION = 'v20.1'` – raise the minor number (v20.2, …) on every fix, so the owner can see on the phone that the update arrived.
  - **Icon & title:** new icon (owner choice, `tools/build_icon.py`: the game's shield shape with R. Voss's helmet, green visor and three bloody claw marks, title plate "ALONE IN THE / CORRIDOR / 1000 DAYS"; PNGs, maskable, SVG, Android mipmaps); main screen = `.v20-brand` (monitor frame around `#title-art`) + big tiles `.v20-tiles` (`#btn-start`, story, controls, settings, `#btn-intro`, `#btn-apk`, `#btn-refresh3`, `#btn-install`), tiles ≥ 48 px.
  - **Intro:** `#intro-screen` animation from concept backgrounds (`intro_*` in `tools/asset_config.py`), auto-plays once (`c1k_intro_v20`, setting `introAlways`), skip button, `?nointro` for tests.
  - **Shop:** weapons tab `wl-mode` (list + detail, one-tap buy/equip), quick upgrade (`cheapestUp`), **TÚLTÖLTÉS** after MESTER (`OVR_MAX = 50`, +4% damage per level). Existing prices/stats unchanged.
  - **Shield buttons (owner request):** the shield IS the button – `shieldBtn()` puts a stretchable SVG shield (`.shb-bg`, gradient frame `#g-frame`, fill from the button's `--c1/--c2`) behind shop upgrade buttons, shop tabs, the left combat pad, `#btn-build`, `#btn-salvo`; pictograms `#i-sh-*` (bone white + one accent, thick outline) via `shieldify()`.
  - **Glowing projectiles:** `PGLOW` + `drawProjectileGlow()`, every projectile cuts a light hole in the darkness (fear system kept).
  - **Boss silence:** `state.hush` – minions go quiet and silently back off into the dark beyond the right edge (`e.held`, `e.hushOff`; monsters on the deck or climbing keep fighting via `e.hushFree`), no spawns/surges/whispers; only `AudioEngine.bossStep/bossBreath`; on boss death **or after 60 s** (`state.hushOver`, so nothing looks stuck) minions attack at once (`e.frenzy`).
  - **Missile salvo:** `SALVO_CD = 45` s, `SALVO_N = 12`, cargo-hold pod on the wreck, missiles fly up into space and strike from above (`fireSalvo`, `updateSalvo`, `#btn-salvo` / R key).
  - **APK:** `download/alone-corridor-1000d-v20.apk` (versionCode 12 / 2.1), signed with a NEW key kept by the owner (never commit `*.jks`; see `.gitignore`); old installs must be uninstalled once.
  - **Self-update (owner request, APK 2.1+):** `MainActivity` re-downloads `index.html` from `main` on start, on every resume and every 10 min while running (ETag / `If-None-Match`, so unchanged = 304, no 5 MB download) and reloads it on the main menu (toast "Játék frissítve"); it reads `download/apk-version.json` (written by `android-wrapper/build.sh`) and offers the newer APK. **Every bug fix pushed to `main` reaches installed apps on its own** – keep `index.html` self-contained and starting with `ALONE IN THE CORRIDOR` in the head; when the wrapper changes, bump `versionCode` and rebuild so `apk-version.json` updates.
  - **Clean combat screen (owner request: "I can barely see the game"):** FPS meter off by default (`settings.uiClean` one-time migration, can be enabled in settings), touch hint and desktop key help only in the first 3 games (`c1k_hints`), story line small at the bottom (desktop: under the top bar) for 4.5 s, combo in the top-right corner under MENÜ, faint idle joystick; on phone the left pad shields are smaller and show icon + state only (names hidden), ÉPÍT/RAKÉTA smaller. Keep it uncluttered.
- v22 **1000 NAP – 1000 AJTÓ, single-lane 2D** (owner decisions, 2026-12-10). Supersedes the v21 3D gate and the 2.5D floor. Spec: `docs/superpowers/specs/2026-12-10-1000-ajto-design.md`.
  - **Single lane:** every monster walks on one line (`clampEnemyY` → `laneFootY()`), and traps sit on that lane.
  - **Day 1 is on the wreck (Roncs):** the old deck play. Turrets, traps, build mode and the missile salvo work **only here** (owner choice; `onDeckPhase()` = gate 0 and defend/clear).
  - **From day 2:** R. Voss stands on the floor (`heroFloorY()`), on the near side of a classic spaceship gate (`drawGate2D`):
    - The gate is a thick frame with a beveled header, big hydraulic cylinders, and an upper and a lower wing that meet in the middle with hazard stripes. Lights: green = open, blinking red = closing, red = closed.
    - The lever (`leverPull`, `#btn-seal` NYIT/ZÁR button, L key) works only when he stands next to it.
    - Open: the swarm comes through (`floorAI`).
    - Closed (`doorBlocked()`, door < 0.38): the monsters pound on it. Gate HP = `barricadeHp`; when it reaches 0 the gate breaks and stays forced open until repaired in the shop. The closed gate stops bullets and spit; grenades and mortars fly over it.
    - Anything caught in the gap when the wings slam together gets crushed.
    - Rest: behind the closed gate, with no monster on his side, he heals 3 HP/s.
    - Upgrades: the wreck/barricade level makes the gate close faster (`doorCloseTime`) and adds an armor plate at level 2 and spikes at level 3.
  - **Phases:** `defend` → `clear` → (day 1: `descend` down the cargo ramp) → `advance` (open the gate and walk through it to the right edge) → `arriveAtGate()` (screen change, `state.gate++`, the next closed gate) → `arrive`. Pulling the lever there starts the next day.
  - **Debug and test:** `__c1k.endDay()`, `__c1k.leverPull()`, `__c1k.gateGeom()`. The smoke step "1000 ajtó (v22)" runs after the resize step.
- v22.1–22.2 (owner requests):
  - **Landscape forced:** APK 2.2 (`SCREEN_ORIENTATION_SENSOR_LANDSCAPE`, versionCode 13); web: `#rotate-hint` overlay on portrait phones + `screen.orientation.lock('landscape')` after fullscreen.
  - **Simpler shop:** bottom quick bar `#shop-bar` in the FEGYVER tab (◀ ▶ step through weapons, VÉTEL / FELVESZ / AKTÍV, big +1 upgrade = `cheapestUp`); keys ←/→ step, U/Space upgrade, Enter buy/equip. Scroll positions are kept across `renderModalTab()`.
  - **Press-and-hold upgrade:** every `.up-btn` and the bar's +1 button repeat while held (start 0.38 s, speeding up to 70 ms, ×N badge, dragging/scrolling cancels) – `shopHold()`.
  - **One-handed mode:** `#btn-onehand` (KI / JOBB / BAL, `settings.oneHand`): tabs and bar at the bottom, big buttons on the thumb side, VISSZA button in the bar.
- v22.3 **Etalon-nézet** (owner decision: `assets/concept/style_reference.jpg` is the target look – match its composition and quality with OUR OWN art, never copy it):
  - **Side view:** back wall fills the screen, a thin walkway on the lane line (`laneFootY()` = 0.755 h, grated top + dark front face with hazard stripes and posts, built in `buildHdBg`), water with reflection below `floorBotY()` (0.84 h). `floorTopY()` = 0.64 h. Fog layers sit in the air above the walkway.
  - **1.5× world zoom:** `WORLD_ZOOM` multiplies `Z` in `resizeCanvas` (hero, monsters, wreck, gate all bigger); monster speed × `ZOOM_SPEED` (0.72) so they need about the same time to cross the now narrower world.
  - **HD gate:** own drawings in the reference's clean cel-shaded style, generated by `python3 tools/build_gate.py` → `assets/concept/gate_*.png` → `GATE` group in `tools/asset_config.py` (manifest `gate`: pillar, header, sill, wing_top, wing_bot, cylinder, lever_base, lever_rod). `drawGateHD()` draws them (wings slide into header/sill, lamps/number/damage/upgrades by code); LOW keeps the code-drawn `drawGate2D`.
  - Traps: single lane, so `canPlaceTrap` checks only x (no overlap within 40 px).
  - v22.4 (owner request): the gate is connected to the ceiling – HD: a repeating truss shaft (`shaft`: two I-columns, X-bracing, hydraulic pipes) from the header's bolted flange (`mount_base`) up to a ceiling I-beam (`ceiling`); LOW: code-drawn columns + X-braces + beam.
- v22.5 **Biomok** (owner decision: every 10 days, cycling): 7 locations in order – RAKODÓTÉR (cargo), GÉPHÁZ (engine), HŰTŐKAMRÁK (cryo), HIDROPONIKA (hydro), LEGÉNYSÉGI SZINT (crew), „BÉL” (gut), MAG (core); after 70 days the cycle repeats darker and more corrupted (`state.biomeCyc`: extra flesh on the wall and gate, darker back wall).
  - `BIOMES` table (tint, light color, fog tint, water, ambient particles `amb`, walkway tint, decor list), `biomeOf(day)`, `curBiome()`, `setBiomeFor(day)` (called in `arriveAtGate()` for the next day; banner "☣ ÚJ SZINT: …").
  - Background rebuilds per biome (`hdBg.key` contains the biome), fog textures cached per biome (`fogCache`), dust/steam/snow/spores/drips/energy from `amb`, gate overlays `drawGateBiome()` (frost, vines, flesh, purple glow), LOW path: tint over `bgCv`.
  - Biome props are our own drawings: `python3 tools/build_biome_props.py` → `assets/concept/prop_*.png` → `PROPS` group in `tools/asset_config.py` (manifest `props`: pipes, gauge, cryopod, hook, growtank, bunk, lockers, tendril, reactor).
  - Debug: `__c1k.setBiome(i, cyc)`, `__c1k.biomeOf(day)`; smoke step "biomok (v22.5)".
- v22.6 (owner requests):
  - **Save / checkpoint:** `saveCheckpoint()` at every gate (`arriveAtGate`), on closing the shop and on hiding the app while in `arrive`; key `c1k_save` (day, gate, biome, credits, weapons, upgrades `wUp`/`aUp`, armor, wreck/gate level, cooling, magnet, turret slots, traps, seen types). **FOLYTATÁS** = `#btn-continue` main-menu tile + `#btn-continue2` on the game-over screen → `continueGame()` (in front of the closed gate, full HP). Debug: `__c1k.saveCheckpoint/loadCheckpoint/continueGame`.
  - **Hero walk:** `heroGait()` (continuous step phase, ease in/out, runs backwards when backing up, dust + soft thud on footfall, heavier for tiers 4+), `heroWalkPose()` + `hdLegs()` (the two legs scissor around the hip, the swinging leg lifts, the foot stays on the floor, torso bobs/leans).
  - **Monster gaits:** `GAIT` table, one movement style per type (stomp, gallop, shamble, crawl, slither, glide, pulse, twitch, hover, waddle); `gaitPose()` drives the HD drawing, `gaitSpd()` pulses the speed with the steps (average 1, crossing time unchanged), `gaitFx()` stomp dust/shake and slime.
  - **2× monster HP:** `MON_HP_MULT = 2` in `spawnEnemy` (boss included).
  - **Jump scare:** `drawJumpScare()` (white flash, HD monster lunging into the camera, RGB split, glitch strips, blood, claw marks, cracked glass, 0.75 s); triggers from fear > 70, at least 45 s apart; still toggled in settings.
  - **Tap to fire:** a touch anywhere on the canvas outside the joystick zone fires and turns the gun to the finger at once (`state.aimAngle = computeAim()`, aim kept 0.8 s after a short tap), with a shrinking target ring (`state.tapMark`).
  - **AUTO quality recovery:** after a horde spike forced the pixel path (W702), AUTO goes back to HD at 60% once the frame rate is stable (≥ 57 FPS, < 50 monsters) for 2 s, then 4 s, then 8 s (at most 3 times; W706).
- v22.7 (owner requests):
  - **Gate HP ×5:** `GATE_HP_MULT = 5`, `hitBarrier(dmg)` (on gate days the damage is divided by `barMult()`), HUD and shop show the 5× value; the wreck on day 1 is unchanged.
  - **Continuous swarm:** while waiting at the closed gate (`arrive`, before the lever) monsters keep coming (slower trickle, cap `10 + 2×day`) and pound on the gate; during the day they come whether the gate is open or closed.
  - **Lifelike sounds:** `MON_VOICES` – every monster type has its own idle / attack / hurt / death voice (chitter, shriek, moan, servo, buzz, gurgle, growl layers via `AudioEngine.osc/chitter/shriekV/hissV/moanV/servoV/buzzV`), placed in stereo and quieter with distance (`monVoice(e, kind)`, per type+kind time limit); with no monster on screen, distant calls come from the dark. `weaponTail(id)` adds a realistic tail per weapon class (`W_TAIL`: corridor echo, casing ping, shotgun shell drop, pneumatic hiss, capacitor whine, rail recharge, heavy rumble, wet gurgle). Debug: `__c1k.AudioEngine`, `__c1k.MON_VOICES`.
- v22.8 (owner requests):
  - **Advance encounters:** the road between gates is not an empty walk. `advStart()` builds the events when the `advance` phase begins, and `advUpdate(dt)` runs them:
    - wanderers come out of the dark on the right;
    - from day 2, vent drops: a ceiling grate bulges and drips blood for 1.6 s, then monsters fall with `dropZ`;
    - from day 3, an ambush (`‼ LES!`, frenzied pack, fear +14, possible jump scare) when the hero steps past the gate;
    - from day 6 / day 9, an extra vent / wanderer group.
    - Monsters spawned here carry `e.adv`. While any is alive the exit stays shut (`pl.x ≤ width − 150`, blinking "TISZTÍTSD MEG AZ UTAT!").
    - `drawAdvFx` draws the vent grates. `setPhase` clears `state.adv`.
  - **Weapon visuals:** `WFX` per weapon class (same classes as `W_TAIL`, plus `flame`). `weaponFx()` on every shot:
    - muzzle flash style: star / cone / ring / line / back(blast) / puff / splat / flame, drawn by `drawMuzzleFx` in the gun's rotated space;
    - recoil: `state.gunKick` raises the barrel and `state.gunBack` pulls it back, decayed in `updateWeaponFx`;
    - smoke, rocket backblast, energy vent steam;
    - casings (`state.casings`: brass / shotgun shell / spent energy cell) fly out, spin, bounce three times on the floor and stay for a few seconds (cap 44, 14 when heavy).
    - `impactFx(p, e)` on projectile hits: blood spray in the shot direction plus a spark for bullets, nails, harpoons and saws; a color ring with sparks and steam for plasma and pulse; a green splash for bio.
  - Smoke: the "1000 ajtó" step checks that road monsters appear and block the exit, then kills them; new step "fegyver-látvány (v22.8)".
- v22.9 (owner request): both refresh buttons show the installed version under their label (`#btn-refresh3` main-menu tile: "VERZIÓ v22.9"; `#btn-refresh2` in the MENÜ dropdown: `.rf` two-line label). Both use `.ver` elements filled from `GAME_VERSION`, so after a refresh the owner sees at once whether the new version arrived.
- v23 **own type and pictograms** (owner request: "text, font and icons should be unique, our own"):
  - **Fonts:** `python3 tools/build_font.py` draws two TrueType fonts from code, with no external font:
    - `assets/fonts/hollowmary-display.ttf` = **HollowMary**: thick chamfered strokes, stencil gaps where a stroke runs into another, used for titles, buttons and numbers;
    - `hollowmary-text.ttf` = **HollowMary Text**: thinner, slightly condensed, no stencil, used for descriptions.
    - Built on a 6-unit cap grid. Lowercase letters are small caps. All Hungarian accents (áéíóöőúüű / ÁÉÍÓÖŐÚÜŰ), digits (slashed zero), punctuation, arrows and typographic quotes are included.
    - The output is deterministic. `python3 tools/embed_fonts.py` embeds both as TTF data URLs between `/*FONTS-BEGIN*/ … /*FONTS-END*/`, one face per family covering `font-weight:100 900`, so there is no fake bold.
    - CSS and canvas use `"HollowMary"` and `"HollowMary Text"`.
    - Overlapping stroke contours are kept (no overlap removal), so **do not use `-webkit-text-stroke` or canvas `strokeText` with these fonts**, because the joints would show. Use `text-shadow` instead.
  - **Pictograms in the font:** the `ICONS` table in `tools/build_font.py` defines 44 own pictograms at U+E000–U+E02B (skull, warning, biohazard, check, star, bolt, snowflake, heart, radiation, gem, dots, close, cycle, menu, chain, save, arrows, keyboard, timer, hand, wrench, clipboard, eye, blood drop, phone, gamepad, burst, target, trophy, film, shield, runner, trash, brick, battery, leg, flame, cart, barrier, magnet, sound, vibrate, screen).
    - Every system emoji in `index.html` was replaced by its pictogram code point. The table lists which emoji each one replaces.
    - **Never put emoji in UI text.** Add a pictogram to `ICONS`, rebuild, and use its code point. Buttons keep the SVG sprite icons (`#ico-sprite`).
  - **App icon:** `tools/build_icon.py` sets the title plate in HollowMary (web icons + Android mipmaps). The APK shows the new launcher icon after the next APK build.
  - Smoke step "saját betűk (v23)": both fonts load, and the visible UI text contains no emoji.
- v23.1 **Scarier Leviathan + bug fix** (owner request):
  - **Bug fixed:** on gate days (day ≥ 2, so every boss day) the floor branch (`floorAI` + `continue`) skipped the enrage check, so the Leviathan never enraged. Both paths now call `bossUpdate(e, dt)`. On the floor the enraged boss walks 1.35× faster and spits faster (1.4 → 0.95 → 0.7 s).
  - **Arrival:** `bossArrive()` – 2.6 s of near-darkness, a pulsing red vignette, heartbeat thumps with vibration, and only its glowing eyes visible.
  - **Fear:** stays at ≥ 52 while it lives (≥ 68 in the death throes).
  - **Abilities** (`bossUpdate`, timer `e.ablT`):
    - ROAR: 0.9 s glowing-throat telegraph, then a shockwave (3 rings), the lights go out (`bfx.dark`); within 330 px it deals damage and pushes the hero back.
    - TENTACLE SLAM: a glowing crack under the hero for 0.95 s, then a spiked tentacle bursts up. It hits within ±34 px, so it can be dodged. 1 tentacle normally, 3 when enraged, 4 in the throes.
    - BROOD (when enraged): larvae from its wounds.
  - **Phases:** enrage at 50%, **HALÁLTUSA** at 25% (darker screen, red vignette, faster abilities).
  - **Death:** `bossDeathFx()` – slow motion (`hitStop` 0.6) and 6 staggered bursts over ~1.5 s.
  - **State and drawing:** `state.bfx` (reset in `resetGame`); `drawBossFx` (after the lights: tentacles, crack, eye glows) and `drawBossOverlay` (after `drawPhaseFx`).
  - **Debug and test:** `__c1k.bossUpdate/bossFxUpdate`; smoke step "Leviathan (v23.1)".
- v24 **ten new systems at once** (owner request "összes egyszerre"):
  1. **Leviathan per biome** (`BOSS_VARS`, `bossVarInit` in `bossArrive`, `bossSpecial` as the 4th ability):
     - IZZÓ (engine) leaves burning oil pools; JÉGPÁNCÉLOS (cryo) raises ice-spike clusters; SPÓRÁS (hydro) spreads a poison spore cloud; SIKOLTÓ (crew) gives an insane shriek that buffs minions and adds screamers; NYÁLKÁS (gut) spreads acid pools; VILLÁMLÓ (core) calls lightning from the ceiling.
     - Hazards are in `bfx.hz` (`updateHazards`/`drawHazards`); extra tentacle kinds are `ice`/`bolt`.
     - It has a colored aura. In later cycles it is ROMLOTT, with +25% HP per cycle.
  2. **Story cards between gates:** `GATE_STORY` (diary, voice messages, black box), `storyCard` in `arriveAtGate`, typewriter text and radio waveform (`drawCard`), gone when the phase changes.
  3. **Daily modifier** (`DAY_MODS`, `pickDayMod` in `startWave`): from day 3, non-boss days, 45% chance. Options: VAKSÖTÉT, ŐRÜLT RAJ, PÁNCÉLOS HÚS, ÁRADAT, ÜVEGÁGYÚ, VÉRHOLD. Credits are multiplied by `dayModMult()`. A tag shows top-right. The modifier is cleared at `dayCleared`.
  4. **Side room on the road** (`sideStart`/`sideUpdate`, `drawRoom`): from day 2, a RAKTÁR hatch. Standing at it for 1.1 s breaks it open, giving credits and a medkit or cell, with a 38% chance of a free weapon upgrade (`freeUpgrade` → `cheapestUp`). 60% of the time something was waiting inside (`e.adv`, which blocks the exit).
  5. **Elite mutants** (`ELITES`: armor −45% damage taken, regen, volatile explodes, swift). 3.5% chance from day 3 (×4 on VÉRHOLD). They have 2.6× HP and 4× reward, glow, carry an ELIT label and a bar, and drop extra loot.
  6. **Companion drone** (shop, Roncs tab, `state.droneLevel` 0–4, saved): fires a hitscan laser at the nearest monster (it respects the closed gate), lights the dark and adds magnet range.
  7. **Survivor event** (day 4+, 35%): a radio call, then a crouched crew member. 70% thank you, credits and a medkit; 30% "NEM EMBER VOLT!", a frenzied monster and a jump scare. Its eyes flash red now and then as a tell.
  8. **High-fear hallucinations** (> 80): the HUD bleeds (`body.fear-hi`), whispered fake text appears, and the gate number lies (`gateNumText`: 6666, ????…).
  9. **Records** (`c1k_stats`, `stat()`, `statsGameOver`): a REKORDOK main-menu tile (`#mv-records`, `renderRecords`) showing best day, score, combo, total kills, Leviathans and the fastest kill, elites, survivors, rooms, deployments and play time.
  10. **APK 2.3** (versionCode 14): rebuilt with the v23 launcher icon.
  - Smoke step "v24".
- v25 **cleaner cutouts + lifelike monster reactions** (owner request: "the cutouts aren't perfect, the movement is lame; react when they hit a wall, body parts should tear off, burn when needed"):
  - **Cutouts:** `remove_background()` in `tools/build_assets.py` has a new `matte='close'` mode for dark backgrounds. It builds a closed silhouette (morphological closing plus filling enclosed holes), so dark details inside the body no longer become holes. Used by screamer, boss, tower, swarmer, brute and twin. The others keep the old cut, because the closed matte filled the gaps between their legs.
  - New `unshadow` spec option: removes grey floor shadow inside a zone. The stalker uses it with `keep='largest'`. The bomber uses `keep='largest'`, which drops its drawn motion lines. The kraken keeps the old cut, because `matte` emptied one of its sheet cells.
  - **Reactions:** these live in the "v25: ÉLETSZERŰ REAKCIÓK" block before `gaitPose`.
    - `wallImpact`: when a monster reaches the gate or the wreck it squashes, bounces back, throws up dust and sparks and makes a thud. A frenzied or charging monster staggers and is briefly stunned. Each blow is a forward lunge (`e.pound`).
    - `reactHit` (called from `damageEnemy`, but not for DOT): a hit makes the monster flinch back (`e.flinch`). A big hit (≥ 14% of max HP, a crit or strong knockback) also makes it stagger (`e.stag`).
    - `reactPose` turns all of this into the drawing pose: offset, tilt and squash around the foot point, plus knockback lean, flailing while burning, stun jitter and the limp.
    - `reactSpd` is the speed factor for stagger, limp and burning panic.
  - **Live limb loss:**
    - `loseLimb(e, 0|1)`: the regions are in the `LIMBS` table (front limb/head, rear leg/tail), and `NO_LIMB` (wraith, boss) can't lose limbs.
    - The front part is lost below 62% HP and the rear below 40%, at a chance per hit.
    - `limbCut` cuts the region out of the HD drawing with a jagged edge and paints a bloody rim with bone splinters. The result is cached per image and mask.
    - The torn piece flies off as a spinning gib (`g.rot`/`g.vr`), and the stump spurts blood (`e.stumpT`), then drips.
    - Losing the front part means −25% damage; losing the rear part means a limp at −28% speed. A head that is torn off takes its glowing eyes with it.
  - **Burning:**
    - `drawFlames` draws cel-shaded flame tongues and a faint glow. Burning monsters panic and flail, sometimes scream, and can set a touching neighbor on fire (1.2 s).
    - They char over time (`e.char`, a dark overlay), then smoulder and smoke.
    - If one burns to death it bursts into embers and ash, and leaves a charred corpse (`cp.char`) that keeps burning for 3.5 s (`cp.fire`).
  - Acid makes the flesh drip green while the monster sags.
  - All the extras are skipped when `state.heavy`. The LOW pixel path is unchanged.
  - Debug: `__c1k.loseLimb/reactHit/wallImpact/limbCut`. Smoke step "v25".
- v26 **bottom combat bar, muted shields, no-scroll shop, narrow gate** (owner requests):
  - **Combat HUD:**
    - The left shield column (`#left-action-pad`) is hidden. Its elements stay in the DOM, but GRÁNÁT `#btn-grenade` and ADRENALIN `#btn-adren` were moved, together with the shop button `#btn-open-shop`, into `#bottom-act` inside `#bottom-bar` (`v26BottomBar`). They are tall shields there. The top bar keeps only MENÜ.
    - AUTO fire moved into the MENÜ dropdown (`#btn-menu-auto`, `syncMenuAuto`). The E key still works.
    - Weapon switching: the bottom weapon chips and the Q key / number keys.
    - The pills in `#ability-strip` are hidden.
  - **Weapon chips** (`.wslot`, `stripHold`):
    - A short tap selects the weapon.
    - **Press and hold upgrades it** (`cheapestUp` → `applyWeaponUp`): it starts after 0.48 s and speeds up to 90 ms per step. Each step shows a floating text with the upgrade and its cost. When credits run out it says so and stops.
    - Each chip shows the weapon level (`.lv`). A small amber arrow (`.can`) means an affordable upgrade (`syncStripBadges`).
  - **Muted shields:** every shield uses the frame `#g-frame-m` (rust/bronze, defined in the icon sprite `<defs>`). The fills are dark rust, olive and soot (style block `#v26-ui`). The shop button is "incognito" charcoal. The ready glow is a faint warm pulse (`v26glow`). Do not bring back vivid colors.
  - **No-scroll shop** (`#menu-modal.ns`):
    - Layout: the tabs sit in the header row. The body is `overflow:hidden` and never scrolls.
    - FEGYVER: a weapon tile grid (`.nsw-grid`/`.nsw-t`; `fitWeaponGrid` picks the column count) plus a detail panel (`.nsw-det`). It has 5 upgrade shields in one row (`.up-grid.ns5`, TÚLTÖLTÉS is the 5th). Buy, equip and +1 stay in `#shop-bar`.
    - PÁNCÉL: the modules on top and the 8 tiers in a 4×2 grid (`.ns-tiers`, compact `.tier-card`; the description is in the `title`).
    - BÁZIS: a 3-column grid.
    - ÉPÍTÉS: 4 slots and 4 traps in a 4×2 grid. The trap count is shown on the LERAKÁS button.
    - `fitShop()` runs after every render and on resize. It adds density classes `d1` (1-line descriptions, no tags) → `d2` (no descriptions) → `d3` (smaller shields, no icons or bars) until nothing overflows.
    - Fonts stay ≥ 13 px (labels 12).
  - **Narrow gate:** both `drawGateHD` and the LOW `drawGate2D` draw only the moving wings with thin guide rails, a narrow header (lamps + number) and the truss up to the ceiling. There are no side pillars or cylinders. `gateGeom()` is unchanged.
  - **Physical contact:** monsters stop where their drawn body begins, so they no longer sink into the gate or wreck. `frontOf(e)` uses `e._front`, measured from the HD sprite's foot point in `drawEnemyHD`, and falls back to `e.hw`. It is used by `floorAI` and by the deck wall. At the wall the walk lean is off, and a blow is a short swing back and slam (`reactPose`), not a lean into the wall.
  - Debug: `__c1k.frontOf/fitShop`. Smoke steps "v26" (bar, hold-upgrade, no-scroll shop on all 4 tabs) and "v26 … kapu" (gap ≥ 0 at the closed gate).
- v26.1 (fixes): on phone the bottom bar leaves room for the gate lever (`body:has(#btn-seal.on) #bottom-bar`), so NYIT/ZÁR never covers the BOLT shield. On desktop the bottom shields' texts are 15 px. ÉPÍTÉS slot cards: the title is the turret name (empty slot: its location), and location + level sit in the stats row, so the cards fit without scrolling on phone too.
- v27 **death cinematic, gate slider, flares, finite ammo, chainsaw** (owner request):
  - **Death cinematic** (`deathCineStart` / `deathCineUpdate` / `drawDeathHero` / `dcZoomPost` / `dcScreen`, `state.dc`, starts in `startDevourSequence`):
    - One of three random scripts: `decap` (bite, the head is torn off, neck fountain, chomping), `rip` (lifted and torn in two at the waist, shaken in the jaws), `swarm` (the pack eats him limb by limb).
    - Pieces are cut from a snapshot of the hero (`heroSnapshot`) and fly with physics; at the end they shatter into gibs (`dcShatter`).
    - Slow motion (`dcSlow`), zoom on the killer (`dcZoomPost`), letterbox, red tint, then "R. VOSS ELESETT" and game over after ~6 s.
    - `body.dc-on` hides the HUD.
  - **Blood on the screen:** `addGlass` / `drawGlass` – spray-shaped splats that stick to the screen edge and run down. Added on big hits to the hero, on gory kills near him (`v27Kill`) and during the death cinematic.
  - **Sounds** (`AudioEngine`): `dryFire`, `ammoClack`, `flareThrow/Ignite/Hiss`, `gateHydro`, `pinchSquelch`, `sawIdle/Rev/Start`, `heartbeat`, `chomp`, `neckSnap`, `ripTear`, `heroScream`, `flatline` (rate-limited by `rl`).
  - **Gate slider** (`#gate-slider` under the gate, `gateSliderInit/Sync`, `setGateTarget`, keys `,` / `.`):
    - The gate stays at whatever position the hand leaves it (`state.doorManual`); the lever still fully opens or closes it.
    - It works only near the lever or the gate (`gateNear`).
    - A monster caught between the wings is pinched (`gatePinch`: lifted, squashed, DOT damage, limb loss, "BECSÍPVE!"), and slamming the wings shut crushes it.
  - **Noise and light:** `noiseOnShot` / `noiseMul` – shooting draws far monsters faster.
  - **Flares** (`#btn-flare` shield in the bottom bar, T key; max `FLARE_MAX` 6, start with 3, +1 per gate, buy in BÁZIS):
    - Thrown behind the farthest monster; burns `FLARE_LIFE` s.
    - Non-boss monsters within range turn around (`e.faceR`) and attack it (`lureAI`), giving time to reload or reposition. A loud shot can break the lure for monsters close to the hero.
  - **Finite ammo** (`state.ammo`, `ammoMax` ≈ 32 s of continuous fire, `ammoOf/ammoUse/outOfAmmo`):
    - The pipe shotgun (`BASE_WEAPON`) is infinite. An empty weapon dry-fires, then switches to the best armed weapon, in the end only the pipe shotgun.
    - Monsters drop ammo boxes (`ammoDrop`), picked up automatically (`ammoPickup`); +25% at every gate (`ammoResupply`); refill per weapon in the weapon detail or all at once in BÁZIS.
    - Weapon chips show an ammo bar (`.am`); the HUD shows the count; saved in the checkpoint.
  - **Chainsaw** (`chainsaw`, 700 Cr, `kind:'chainsaw'` in `WEAPON_FX`): melee (`sawFire`, reach 74, up to 3 monsters, tears limbs), code-drawn animated HD gun image (`sawStrip`, `HD_DATA.m.weapons.chainsaw` registered at runtime), idle/rev sounds. The arsenal is now 27 weapons.
  - Debug: `__c1k.throwFlare/setGateTarget/gatePinch/ammoOf/ammoMax/ammoSet/ammoPickup/ammoRefillAll/deathCineStart/addGlass/sawFire/gateNear/noiseMul`. Smoke steps "v27" and "v27 halál-mozi".
- v27.1 (owner request: "the old gate lever is not needed, no auto fire, debugging"):
  - **No lever:** the gate lever is no longer drawn (HD and LOW), and the `#btn-seal` NYIT/ZÁR button stays hidden (`syncSealBtn` never sets `on`; the element is kept in the DOM).
    - The gate is moved only by `#gate-slider` (it pulses while the gate must be opened: `arrive`, or `advance` with the gate closed); `,` / `.` move it, and **L** fully opens or closes it (`leverPull`).
    - Both work when the hero is near the gate (`gateNear`: from 230 px in front of it to 110 px behind it).
    - Opening the gate in `arrive` starts the next day. Banners say "NYISD KI A CSÚSZKÁVAL".
    - `gateGeom().leverX` stays only as a coordinate (a standing spot used by tests).
  - **No auto fire** (supersedes the v26 AUTO menu item): `#btn-menu-auto`, the "AUTO-TŰZ INDULÁSKOR" setting, the E key and the gamepad toggle were removed, and `state.autoFire` is always false in play (`toggleAuto` is a no-op). Tests may still set `state.autoFire` directly to clear monsters. Shooting is manual: FIRE / tap / mouse / Space / gamepad. Turrets and the drone still fire on their own.
  - **Fixes from the debugging pass:**
    - The slider knob stays inside the track, so it no longer covers the NYIT label.
    - On the deck (day 1) the chainsaw reaches down to monsters at the wreck wall or climbing it.
    - When a gun runs dry, the auto-switch never picks the chainsaw (melee; it is only selected by hand).
- v28 **main menu key art, tutorial, boss telegraph, close-range spit, readable death scene** (owner request):
  - **Main menu:** the background is an animated key art drawn on `#title-bg` (`drawKeyArt`, `KA`): the intro corridor with a slow zoom, the hero (t3 + minigun, flashlight, muzzle flash) and a monster line-up in fog and embers. The menu sits on the left (`<style id="v28-menu">`): a big blood-red BEVETÉS tile, FOLYTATÁS, menu rows with an accent bar, small utility tiles; the CAM-03 monitor (`.v28-cam`, `#title-art`) is bottom-right.
  - **Tutorial:** in the first game (`c1k_tut_v28`): MOZGÁS → TŰZ → FEGYVEREK/LŐSZER → GRÁNÁT/FÁKLYA → BOLT → TARTSD A RONCSOT; at the first gate a slider step (`c1k_tut_gate_v28`). `#tut-box` top right + gold `#tut-ring` on the target; monsters move at half pace while it runs. `?notut` skips it (the smoke URL uses it), BEVEZETŐ ÚJRA (`#btn-tut-again`, Irányítás view) resets it. Debug: `__c1k.tutStart(true)/tutEnd/tutReset`.
  - **Spit only from close:** `spitNear(e)` (120 + half width, boss 230); spitters no longer hold back at range, they walk up and spit only inside that distance (floor and deck).
  - **Boss:** tentacle telegraph `drawTentTelegraph` (glowing danger ellipse = the ±34 px hit zone, shrinking countdown ring, light column, glowing cracks, bulging floor plates, drawn warning triangle, final flash), telegraph 1.2 s (1.0 in throes); new CSÁPSOR attack (enraged/throes: a row of 5 tentacles sweeps across, `T.base`); the `#boss-hud` bar has phase markers at 50 % / 25 % and phase colors (`.enr`, `.thr`).
  - **Death scene readable:** no red layers while `state.dc` (fear vignette, hit/low-HP/adrenaline tints off), the darkness is lighter and spotlights the hero and the killer, `dcScreen` uses a dark vignette with a short red edge pulse + white impact flash instead of a red wash, screen blood stays small and at the edges, `#touch-hint` hidden.
  - Smoke step "v28".
- v28.1 (owner request: "debugging, nicer graphics"):
  - **Fixes:** `#wave-banner` never runs off the screen (max width, wraps on phone, `<style id="v28-1">`) and moves below the boss bar while `#boss-hud` is active; the desktop key help no longer lists the removed AUTO (E) and shows FÁKLYA: T and KAPU: , / . / L.
  - **Death throes:** less red (`drawBossOverlay`: darker 0.16, red vignette only at the edges), so the hero and the telegraph stay visible.
  - **Graphics:** `drawTentacle` redrawn (curved segmented tentacle with a curling tip, suckers, bone spikes, wet highlight, broken floor at the base); the wreck's energy grid is a soft flickering curtain (wavy strands + sparks) instead of a hard line; the joystick is round metal with four direction ticks.
- v28.2 (owner: "continue" – debugging + nicer graphics):
  - **Shop ÉPÍTÉS:** each trap card has at most 3 buttons in one row – LERAKÁS, one FEJLESZTÉS (the lowest-level placed trap of that type) and one JAVÍTÁS (repairs every damaged trap of that type, `JAVÍTÁS ×n`); before, every placed trap added two buttons and the card overflowed. In density `d3` the cards have less padding.
  - **Main-menu sub-views:** with Napló / Irányítás / Beállítások / Rekordok open, the title shrinks to one line, the panel fills the rest and scrolls, so VISSZA is always on screen (desktop, laptop, phone).
  - **Settings:** toggle texts ≥ 13 px, the indicator square no longer covers the label.
  - **Controls text:** no AUTO any more; describes the weapon chips (tap = switch, hold = upgrade), FÁKLYA, BOLT, the gate slider, T and , / . / L keys. Gamepad **B = flare** (`throwFlare`), it did nothing since AUTO was removed.
- v28.3 (owner requests: "the text hides what's happening", "the shop button should be more vivid and wiggle", "some monsters' legs don't move"):
  - **Story card at the bottom:** `drawCard` draws a flat, wide strip at the bottom of the screen in screen pixels (`cardLayout()`): below the bottom bar when there is room (≥ 52 px), otherwise in the widest free part of the bottom row next to the bar, avoiding the joystick, gate slider, tutorial box and desktop HUD panels. Title + subtitle on one line, the text uses the full width; if it does not fit, the last typed lines show.
  - **BOLT shield vivid (owner override of the v26 muted shop button):** amber fill, bright frame and caption (`<style id="v28-3">`); while `hasAffordableUpgrade()` is true it gets `.can-buy`, which wiggles every 2.2 s (`shopWiggle`, uses `rotate`/`translate` so press feedback still works) and glows; the phone vibrates once when it becomes available (at most every 20 s, `buzz`).
  - **Monster legs:** the 7 single-image puppet types (swarmer, brute, stalker, larva, bomber, bloat, twin) now step: below the hip line (`HD_PUPPET[k].hip`) the image splits at the foot point into the front and rear leg pair, which swing in opposite phase (shear around the hip, the swinging foot lifts; `pose.legs`, drawn in `hdBody`). Walk frames and leg phase follow `e.walkT` (distance walked, at least ~3.2 steps/s), so slow monsters (snail, tower, kraken, boss) no longer look frozen.
  - **Hit feedback:** the red hit flash and the low-HP pulse are edge vignettes (cached `hitVigCv`), so the middle of the screen stays visible.
  - **Layouts:** the phone pause menu is a 2-column grid; the phone game-over screen is compact with side-by-side buttons and shorter drips; ÉPÍT/RAKÉTA are hidden on the game-over screen and main menu.
- v28.4 **cleaner cutouts** (owner request: "focus only on the cutouts and fix the shortcomings"), all in `tools/build_assets.py` + `tools/asset_config.py`, atlases rebuilt:
  - **Frames that touch:** in `sheet_frames` (cells mode) a large component lying across several cells (each holding ≥ 20 %) is split along the cell borders – the boss attack frames were glued together by spit (attack0 was nearly empty, attack1 held two bosses).
  - **Closed matte** (`matte='close'`) also for hound, carrier, kraken and hero t7: no more see-through holes in dark legs/armor.
  - **`dark_zones` / `dark_thr`:** pure black floor shadow inside the given zones counts as background (carrier).
  - **`shadow_touch`** for `unshadow`: only grey patches touching the background are removed, so grey claws inside a black outline stay (stalker). Lurker: floor shadow removed with `unshadow`.
  - Spider region starts higher (walk2 top was clipped) and the sheet numerals are erased; boss spit specks erased on attack0; carrier egg dots erased; kraken divider-line remains erased; hound frame 3's hind foot no longer leaks into frame 4; hero t3 keeps its lamp (new erase + `keep='largest'`).
  - `test_build_all_covers_game` ignores the code-drawn chainsaw (26 drawn weapons).
- v28.5 **one gate only** (owner request: "no gate needed, at most once at the start, then progress without a gate"; supersedes the per-day gate of v22):
  - `gateOn()` = `state.gate === 1`: the gate (drawing, slider, L / `,` / `.`, door pinch/crush, closed-gate blocking, rest heal, 5× HP) exists only at the first gate (day 2). `state.gate` still counts the screens (save, story cards, gate number).
  - From the 2nd screen on there is no gate: `doorBlocked()` is false, the swarm comes straight at R. Voss, the wall-HP HUD panel is hidden, and the hero can walk up to 72% of the width while fighting.
  - Flow: defend → clear → advance (road events, "TOVÁBB A FOLYOSÓN") → `arriveAtGate()` (new screen, save, resupply, story card) → after 1.6 s the next day starts on its own (no slider). FOLYTATÁS from a later save does the same.
  - Smoke step "kapu nélkül (v28.5)".
- v28.6 **no day markings, smooth progress** (owner request: "day markings are not needed, just progress"):
  - No day number in play: the HUD day panel (`#hud-wave-txt`) is hidden, wave-start banners show only the Leviathan alert (and HORDA-ÉJSZAKA), the story line has no "N. NAP:" prefix, the story card subtitle, biome banner, FOLYTATÁS banner and continue tiles show only the biome name. `state.wave` still drives difficulty, bosses, biomes, saves and records (main-menu Napló/Rekordok and the game-over screen still show it).
  - On gate-less screens (`state.gate > 1`) `dayCleared()` does not stop: no `clear` phase, it goes straight to `advance`, and the monsters still alive become road monsters (`e.adv`, they block the exit). The next day starts 0.15 s after the screen change.
  - Smoke step "sima haladás (v28.6)".
- v29.0 **MENEDÉK – M1: expedition in meters from the shelter gate** (owner decision, spec `docs/superpowers/specs/2026-12-10-menedek-design.md`, plan `docs/superpowers/plans/2026-12-10-menedek.md`; supersedes the v28.5 "one gate only" and v28.6 "smooth progress" flow, the day-number HUD is now the meter):
  - `state.exp = { i, best, nests, beacon }` (null until the first wave on the wreck is over). Screen `i = 0` is the **KAPU screen**: the wreck + ramp + the shelter gate (`homeScreen()`, `shelterGate()`), drawn by the old gate code at 1.4× height, blood-rust wings (HD: multiply `#c0402a`; LOW: red gradient), red-white hazard stripes, amber lamps, white `MENEDÉK` header text. `gateOn()` = `state.exp ? state.exp.i === 0 : state.gate === 1`.
  - Flow: day 1 on the deck (unchanged, tutorial included) → `descend` → `expStart()` (phase `home`, gate closed, slider, siege trickle via `waitAtGate`). Out of the gate → `expGo(1)`: `EXP_M = 40` m per screen, phase `advance` (`advStart` road events + a pack of `min(14, 6 + zoneLevel())` `e.adv` monsters that block the right exit). Left edge → `expGo(-1)`: `EXP_BACK = 2` screens (80 m), phase `retreat` with frenzied chasers and left arrows, never blocked. Back at `i = 0` → `expArriveHome()`: the gate waits open, close it behind you (crush/pinch as before), checkpoint.
  - Difficulty: `state.wave = zoneLevel() = 1 + floor(m / 80)` on every screen change (all old `state.wave` rules keep working); biome `floor(m / 400) % 7`, corruption `floor(m / 2800)`. `dayCleared()` and the `wave % 5` boss are off during an expedition.
  - `isNest(i)` (every 200 m): one Leviathan instead of the pack; killed nests go to `state.exp.nests` and stay empty. `isBeacon(i)` (the screen after a nest): radio mast `drawBeacon`, stand 1 s next to it → `state.exp.beacon`, save, "JELADÓ AKTÍV".
  - HUD: `#hud-wave-txt` shows `▶ N m` during an expedition; the wall-HP panel only on the KAPU screen. Records: `bestM` ("LEGMESSZEBB").
  - Save `v: 2` (`exp`, `scr` = screen of the save, 0 = shelter gate); `v: 1` saves continue at the KAPU screen with credits/weapons/upgrades. FOLYTATÁS tile: "MENEDÉK" / "JELADÓ • N m".
  - Tests: `node tests/expedition.mjs` (fast, phone) + smoke step "kiruccanás (v29)"; the v28.5/v28.6 smoke steps were removed. Debug: `__c1k.expStart/expGo/expArriveHome/expMeters/zoneLevel/homeScreen/isNest/isBeacon`.
  - Not yet (next steps M2–M6): shelter interior, siege simulation, deck/turrets on the KAPU screen, meat/backpack/generator, furniture, trophy room, cart rail.
- v29.0.1 (fixes from the M1 review):
  - `resizeCanvas` clamps the hero to the deck only in `onDeckPhase()`; on the floor he stays where he was (AUTO quality changes no longer teleport him through the gate).
  - `expStart()` saves; closing the shop and hiding the app save in `home` too.
  - Homecoming (`expArriveHome(chase)`): +25% ammo, +1 flare, a story card (`exp.homes` counter), the daily modifier is cleared; the broken gate stays broken (repair in the shop); after a retreat 2–4 frenzied chasers arrive outside the open gate. Leaving home (`i = 1`) rolls a daily modifier from the best-meter zone (`pickDayMod`).
  - `newScreen()` clears boss hazards (`bfx` tents/hz/roar/dark).
  - `updateAlert`: no HORDA-ÉJSZAKA during an expedition, RONCS alerts only on the KAPU screen.
  - Debug: `__c1k.heroFloorY/bfx/updateAlert`; test step "végső-ellenőrzés javításai (v29.0.1)" in `tests/expedition.mjs`.
- v29.1 **MENEDÉK – M2: shelter interior, siege, breach** (plan `docs/superpowers/plans/2026-12-10-menedek-m2.md`):
  - **Entry / exit:** on the KAPU screen, at the wreck's airlock (`player.x ≤ getBarricadeX() + 60`, phase `home`), with the gate closed and unbroken, **E** or the action shield `#btn-act` enters the shelter (`enterShelter`). The shield is the first one in `#bottom-act` and is visible only when there is an action; its short state is BE / KI / ZÁRVA. R. Voss climbs up through the hall's floor trapdoor (`SHEL_CLIMB` 0.9 s, `SHEL_DEPTH` 78 px). At the trapdoor (±40 px), E climbs back down and `exitShelter()` puts him at the wreck in front of the gate. Exit is blocked while any monster is inside.
  - **Shelter screen (owner's art):** phase `shelter` (`inShelter()`). `homeScreen()` and `gateOn()` are false inside.
    - **Background:** the owner's image is the background. `tools/build_shelter.py` takes `assets/concept/shelter_src_dark.jpg` / `_lit.jpg`, replaces the English plates with Hungarian ones in HollowMary (HÚSGENERÁTOR, DÍZEL AGGREGÁTOR, CSAPÓAJTÓ, MUNKAPAD, BIO-ISZAP, METÁN, DARÁLÓ, VÍZ, ÉLJ TÚL, ALKATR., KÉSZLET; ISV HOLLOW MARY stays) and crops it, giving `shelter_dark.jpg` / `shelter_lit.jpg`. These are in the `BG` group (`bg_shelter_dark`, `bg_shelter_lit`, width 1600, q70).
    - **Which image:** `shelterBg()` picks dark unless `state.shelLit` (the aggregator, M3).
    - **Placement:** `shelterRect()` fits the image to the screen width with its floor line (`SHEL_IMG.floor` 0.69) on `laneFootY()`. `shelterGeom()` gives `hallY`, `trapX` (0.681 w), `x0`/`x1` (the walls).
    - **Fallbacks:** without HD data `drawShelterCode` draws a simple code-drawn hall. In LOW the image is drawn into the pixel buffer, so it looks pixelated.
    - **Light:** HD fog, the ceiling-lamp glows and `drawMood` are skipped inside. The darkness base is 0.55 (0.22 when lit), and the image's own signal lights cut faint holes.
    - The HUD meter shows `MENEDÉK`.
  - **Siege:** `state.siege = { t, n, acc, kAcc, z, thudT }` exists only inside; `siegeTick(dt)` runs from `update`, so pause and the shop stop it.
    - Entering takes the monsters alive in front of the gate as `n`; `z = zoneLevel(best m)`.
    - Arrivals: `siegeRate(t, z) = (3 + z) × 1/2/3/5` per minute (0–60 s / –180 s / –300 s / later), capped at `siegeCap(z) = 10 + 2z`.
    - Turrets thin it out at `0.5 × turretPower()` per minute (`turretPower()` = the sum of the slot levels).
    - Gate damage: `n × SIEGE_DPS (2) / GATE_HP_MULT` per second.
    - Leaving spawns `min(n, cap)` monsters in front of the gate.
    - `#gate-mon` (top right, only inside): gate HP bar, `KINT: n`, `ÁTTÖRÉSIG ~m:ss` from `siegeEta()` (1 s projection, ≤ 900 s) or `TARTJA` / `A KAPU ÁTSZAKADT`; distant thuds while `n > 0`.
  - **Breach** (`siegeCheckBreach`): when the gate HP hits 0 inside:
    - the gate breaks (`doorBroken`) and the banner reads `ÁTTÖRÉS! // A RAJ BENT VAN`;
    - a smashed vent appears on the hall's right wall, and `min(n, 4 + z)` monsters burst in through it (`shelterIntruder`);
    - while the gate stays broken, new arrivals come inside too (at most `SHEL_INSIDE_MAX` 12 alive).
    - They come from the right because R. Voss can only aim right. Monsters coming up the trapdoor would need a hero who can turn around (not built).
  - Debug: `__c1k.inShelter/shelterBg/shelterGeom/shelterAction/doShelterAction/enterShelter/exitShelter/siegeRate/siegeTick/siegeEta/turretPower/setPause/getBarricadeX`.
  - Tests: three new steps in `tests/expedition.mjs`; smoke step "menedék (v29.1)".
  - Not yet: turrets drawn/firing on the KAPU screen, aggregator/light/power, meat/hunger/sleep, death in bed (M3+).
- v29.1.1 (fixes from the M2 review):
  - Entering the shelter is blocked ("ELŐBB TISZTÍTSD MEG") while a monster is alive on the near side of the gate or in its gap, so none can vanish.
  - A gate repaired or upgraded in the shop while inside ends the breach (`siegeTick`: above 25% HP, `doorBroken` is cleared and the gate closes).
  - The corridor foreground layers (dust, water, fg decor) are off in the shelter (`fgLayersOn(hd)`).
  - The save keeps the gate's HP, its broken state and the siege (`gateHp`, `gateBroken`, `siege {n, z}`). FOLYTATÁS at the KAPU screen restores them and spawns `min(n, cap)` monsters outside the gate.
  - Test step "végső ellenőrzés javításai (v29.1.1)" in `tests/expedition.mjs`.
