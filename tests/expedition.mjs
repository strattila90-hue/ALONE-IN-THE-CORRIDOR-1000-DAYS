// Kiruccanás (v29) célzott teszt: node tests/expedition.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch (_) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOT_DIR = process.env.SHOT_DIR || '/tmp/claude-0/-home-user/dfd1bb18-2e33-5187-b3ec-249d234f784d/scratchpad';
fs.mkdirSync(SHOT_DIR, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.normalize(path.join(ROOT, p));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const URL_ = `http://127.0.0.1:${server.address().port}/index.html?debug&notut&nointro`;

const sleep = ms => new Promise(r => setTimeout(r, ms));
const prof = { name: 'telefon-fekvo', opts: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } };
const results = [];
const browser = await chromium.launch();
const ctx = await browser.newContext({ ...prof.opts, serviceWorkers: 'block' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const rec = (name, ok, info = '') => results.push({ name, ok: !!ok, info: String(info) });
const step = async (name, fn) => { if (process.env.ONLY && !name.includes(process.env.ONLY)) return; try { const r = await fn(); rec(name, r.ok, r.info); } catch (e) { rec(name, false, 'kivétel: ' + e.message.split('\n')[0]); } };
const S = f => page.evaluate(f);
const shot = n => page.screenshot({ path: path.join(SHOT_DIR, `exp_${n}.png`) }).catch(() => {});

await page.goto(URL_, { waitUntil: 'load' });
await page.waitForFunction(() => window.__c1k && window.__c1k.HD && window.__c1k.HD.ready === true, null, { timeout: 12000 });
await S(() => { localStorage.removeItem('c1k_save'); document.getElementById('btn-start').click(); });
// a menet-teszt nem harc-teszt: a hős életerejét feltöltjük (a betörés-lépés ezt kikapcsolja a sebzés-ellenőrzéshez)
await sleep(300); await S(() => { const c = window.__c1k; c.__god = setInterval(() => { if (!c.__godOff && c.state.running && !c.state.devouring) c.state.hp = c.state.maxHp; }, 100); });
await sleep(1500);

// ---- STEPS ----
await step('méter-HUD: kiruccanás előtt rejtve, utána "▶ 40 m"', async () => {
  const r = await S(() => { const c = window.__c1k, s = c.state, el = document.getElementById('hud-wave-txt');
    const before = getComputedStyle(el.parentElement).display;
    s.exp = { i: 1, best: 1, nests: [], beacon: 0 };
    return { before, m: c.expMeters(), z: c.zoneLevel(), z5: c.zoneLevel(330), home: c.homeScreen(), gate: c.gateOn() }; });
  await sleep(300);
  const t = await S(() => { const el = document.getElementById('hud-wave-txt'); return { txt: el.textContent, d: getComputedStyle(el.parentElement).display }; });
  return { ok: r.before === 'none' && r.m === 40 && r.z === 1 && r.z5 === 5 && !r.home && !r.gate && t.txt === '▶ 40 m' && t.d !== 'none', info: JSON.stringify({ r, t }) };
});
await step('expGo: előre 40 m, szakasz-raj zárja a kijáratot, balra mindig vissza lehet', async () => {
  const r = await S(() => { const c = window.__c1k, s = c.state; for (const e of s.enemies) e.hp = 0;
    s.exp = { i: 0, best: 0, nests: [], beacon: 0 }; c.expGo(1);
    const a = { i: s.exp.i, ph: s.phase, w: s.wave, foes: s.enemies.filter(e => e.adv && e.hp > 0).length, x: s.player.x };
    s.player.x = 12; s.keys.add('KeyA'); return a; });
  await sleep(500);
  const b = await S(() => { const s = window.__c1k.state; s.keys.delete('KeyA'); return { i: s.exp.i, ph: s.phase, x: s.player.x }; });
  return { ok: r.i === 1 && r.ph === 'advance' && r.w === 1 && r.foes >= 7 && b.i === 0, info: JSON.stringify({ r, b }) };
});
await step('exitLeftWhileFoes + retreat 80 m-es lépés + helyszín a méterből', async () => {
  const r = await S(() => { const c = window.__c1k, s = c.state; for (const e of s.enemies) e.hp = 0;
    s.exp = { i: 12, best: 12, nests: [], beacon: 0 }; c.expGo(1);
    const fwd = { m: c.expMeters(), w: s.wave, biome: s.biome, ph: s.phase };
    c.expGo(-1); const back = { i: s.exp.i, ph: s.phase, x: Math.round(s.player.x), chase: s.enemies.filter(e => e.frenzy > 0).length, adv: s.enemies.filter(e => e.adv).length, best: s.exp.best };
    return { fwd, back, w: s.width }; });
  return { ok: r.fwd.m === 520 && r.fwd.w === 7 && r.fwd.biome === 1 && r.back.i === 11 && r.back.ph === 'retreat' && r.back.x === r.w - 46 && r.back.chase >= 2 && r.back.adv === 0 && r.back.best === 13, info: JSON.stringify(r) };
});
await step('expStart: KAPU-képernyő, zárt menedék-kapu (1,4×), szivárgás dörömböl', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state; for (const e of s.enemies) e.hp = 0;
    s.exp = null; s.gate = 1; const H0 = c.gateGeom().H; c.expStart(); const H1 = c.gateGeom().H; s.enemyProjectiles.length = 0; s.player.x = c.gateGeom().x0 - 60; /* a játékban a rámpa aljáról, a kapu mögül indul – az előző lépés a jobb szélen hagyta */
    await new Promise(r => setTimeout(r, 6000));
    return { ph: s.phase, home: c.homeScreen(), gate: c.gateOn(), bl: c.doorBlocked(), ratio: +(H1 / H0).toFixed(2), foes: s.enemies.filter(e => e.hp > 0).length, inside: s.enemies.filter(e => e.hp > 0 && e.x < c.gateGeom().x0).length, slider: getComputedStyle(document.getElementById('gate-slider')).display !== 'none' }; });
  await shot('home_hd');
  return { ok: r.ph === 'home' && r.home && r.gate && r.bl && r.ratio === 1.4 && r.foes >= 1 && r.inside === 0 && r.slider, info: JSON.stringify(r) };
});
await step('retreat → home: nyitott kapu, a csúszkával zárva a résben lévő összezúzódik, a többi kint marad', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state; for (const e of s.enemies) e.hp = 0;
    localStorage.removeItem('c1k_save');
    s.exp.i = 2; s.phase = 'retreat'; c.expGo(-1);
    const a = { ph: s.phase, door: s.door, x: Math.round(s.player.x) };
    s.enemies.length = 0; // a hazaérő üldözőket külön lépés vizsgálja (v29.0.1)
    const G = c.gateGeom(); s.player.x = G.x0 - 60;
    const gap = c.spawnEnemy('swarmer'); gap.x = G.gx; gap.stun = 5; const out = c.spawnEnemy('brute'); out.x = G.x1 + 140;
    c.setGateTarget(0); await new Promise(r => setTimeout(r, 2500));
    return { a, gapDead: gap.hp <= 0, outAlive: out.hp > 0, outX: out.x > G.x1, door: s.door, saved: !!c.loadCheckpoint() }; });
  return { ok: r.a.ph === 'home' && r.a.door === 1 && r.gapDead && r.outAlive && r.outX && r.door < 0.05 && r.saved, info: JSON.stringify(r) };
});
await step('KAPU-képernyő LOW módban hiba nélkül', async () => {
  await S(() => window.__c1k.setQuality('low')); await sleep(800); await shot('home_low');
  await S(() => window.__c1k.setQuality('auto')); await sleep(500);
  return { ok: true, info: 'képek: exp_home_hd.png, exp_home_low.png' };
});
await step('fészek: 200 m-en boss, megölése után újralátogatva nincs; wave%5 nem hoz bosst', async () => {
  const r = await S(() => { const c = window.__c1k, s = c.state; for (const e of s.enemies) e.hp = 0;
    s.exp = { i: 4, best: 4, nests: [], beacon: 0 }; c.expGo(1);
    const boss = s.enemies.find(e => e.isBoss); const a = { m: c.expMeters(), boss: !!boss, adv: !!(boss && boss.adv), n: s.enemies.length };
    if (boss) c.damageEnemy(boss, 1e9, true, {}); const nests = s.exp.nests.slice();
    for (const e of s.enemies) e.hp = 0; c.expGo(-1); c.expGo(1); c.expGo(1);
    const again = s.enemies.some(e => e.isBoss && e.hp > 0);
    s.wave = 5; s.bossSpawnedForWave = 0; const t = c.pickEnemyTypeForWave();
    return { a, nests, again, t, i: s.exp.i, nest5: c.isNest(5), nest4: c.isNest(4) }; });
  return { ok: r.a.m === 200 && r.a.boss && r.a.adv && r.nests.includes(5) && !r.again && r.t !== 'boss' && r.nest5 && !r.nest4, info: JSON.stringify(r) };
});
await step('jeladó 240 m: állás 1 s → aktív, mentés v2 at=6; FOLYTATÁS oda', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state; for (const e of s.enemies) e.hp = 0;
    localStorage.removeItem('c1k_save');
    s.exp = { i: 5, best: 5, nests: [5], beacon: 0 }; c.expGo(1); for (const e of s.enemies) e.hp = 0;
    const b = s.adv && s.adv.beacon; if (!b) return { nob: true };
    const kill = setInterval(() => { for (const e of s.enemies) e.hp = 0; s.player.x = b.x; }, 50); await new Promise(r => setTimeout(r, 2500)); clearInterval(kill);
    const dbg = { prog: b.prog, on: b.on, ph: s.phase, go: s.gameOver, run: s.running, dev: s.devouring, hp: s.hp, adv: !!s.adv, same: s.adv && s.adv.beacon === b, px: s.player.x };
    const d = c.loadCheckpoint(); if (!d) return { dbg }; const real = d.coins; s.coins = 7; c.continueGame(); // a mentett kredit jön vissza (a mentés utáni ölések nem számítanak)
    return { isB: c.isBeacon(6), on: s.exp.beacon, v: d && d.v, at: d && d.scr, i: s.exp.i, ph: s.phase, coins: s.coins === real, foes: s.enemies.filter(e => e.adv).length, px: Math.round(s.player.x), bx: b.x }; });
  return { ok: r.isB && r.on === 6 && r.v === 2 && r.at === 6 && r.i === 6 && r.ph === 'advance' && r.coins && r.foes === 0, info: JSON.stringify(r) };
});
await step('migrateV1: régi v1 mentés → KAPU-képernyő, kreditek megmaradnak', async () => {
  const r = await S(() => { const c = window.__c1k, s = c.state;
    localStorage.setItem('c1k_save', JSON.stringify({ v: 1, wave: 7, gate: 4, biome: 0, biomeCyc: 0, coins: 999, unlockedWeapons: ['pipe_shotgun', 'smg_9mm'], currentWeaponId: 'smg_9mm', armorTier: 1, wUp: {}, aUp: {}, barricadeLevel: 2, barricadeMaxHp: 500 }));
    c.continueGame(); const tile = document.querySelector('#btn-continue .ts');
    return { run: s.running, home: c.homeScreen(), ph: s.phase, coins: s.coins, w: s.unlockedWeapons.length, door: s.door, tile: tile && tile.textContent }; });
  return { ok: r.run && r.home && r.ph === 'home' && r.coins === 999 && r.w === 2 && r.door === 0 && r.tile === 'MENEDÉK', info: JSON.stringify(r) };
});
await step('legmesszebb-rekord: bestM a statisztikában', async () => {
  const r = await S(() => { const c = window.__c1k, s = c.state; s.exp = { i: 30, best: 30, nests: [], beacon: 0 }; c.expGo(1); for (const e of s.enemies) e.hp = 0;
    const st = c.loadStats(); return { bestM: st.bestM }; });
  return { ok: r.bestM >= 1240, info: JSON.stringify(r) };
});
await step('végső-ellenőrzés javításai (v29.0.1)', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {};
    for (const e of s.enemies) e.hp = 0;
    // (a) átméretezés kint: a katona marad a padlón, ugyanott
    s.exp = { i: 2, best: 2, nests: [], beacon: 0 }; c.expGo(1); for (const e of s.enemies) e.hp = 0;
    s.player.x = 500; window.dispatchEvent(new Event('resize'));
    o.resizeX = Math.round(s.player.x); o.resizeFloor = Math.abs(s.player.y - c.heroFloorY()) < 1;
    // (b) expStart ment (v2, scr 0)
    localStorage.removeItem('c1k_save'); c.expStart(); const d = c.loadCheckpoint(); o.saveStart = !!d && d.v === 2 && d.scr === 0;
    // (d) képernyőváltás törli a boss-veszélyeket
    const B = c.bfx(); B.hz.push({ k: 'oil', x: 100, t: 5 }); B.tents.push({ x: 100, t: 1 }); B.dark = 1;
    s.exp = { i: 3, best: 3, nests: [], beacon: 0 }; c.expGo(1); for (const e of s.enemies) e.hp = 0;
    o.bfxClear = B.hz.length === 0 && B.tents.length === 0 && !B.dark;
    // (e) nincs hamis HORDA / RONCS a folyosón
    s.wave = 9; s.barricadeHp = 0; c.updateAlert(); o.alert = document.getElementById('alert-txt').textContent;
    s.barricadeHp = s.barricadeMaxHp;
    // (c)(f)(g) hazaérés visszavonulásból: utánpótlás, fáklya, napló, átszakadt kapu marad, üldözők a kapu előtt
    s.exp = { i: 2, best: 6, nests: [], beacon: 0 }; s.dayMod = 'vaksotet'; s.flareN = 1; s.card = null;
    s.doorBroken = true; s.barricadeHp = 0; c.expGo(-1);
    const G = c.gateGeom();
    o.home = c.homeScreen(); o.flare = s.flareN; o.card = !!s.card; o.dayMod = s.dayMod; o.broken = s.doorBroken;
    o.chasers = s.enemies.filter(e => e.hp > 0 && e.x > G.x1).length;
    s.doorBroken = false; s.barricadeHp = s.barricadeMaxHp; for (const e of s.enemies) e.hp = 0;
    // (c) indulás otthonról: napi módosító sorsolása a legjobb táv zónájával
    let picked = 0; for (let k = 0; k < 40; k++) { s.exp = { i: 0, best: 20, nests: [], beacon: 0 }; c.expGo(1); for (const e of s.enemies) e.hp = 0; if (s.dayMod) picked++; }
    o.picked = picked;
    return o; });
  const ok = r.resizeX === 500 && r.resizeFloor && r.saveStart && r.bfxClear && r.alert === '' && r.home && r.flare === 2 && r.card && r.dayMod === null && r.broken && r.chasers >= 2 && r.picked > 0;
  return { ok, info: JSON.stringify(r) };
});
await step('menedék: csapóajtón fel és le, a tulajdonos képe a háttér (v29.1)', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    for (const e of s.enemies) e.hp = 0;
    c.expStart(); s.enemies.length = 0; s.player.x = c.getBarricadeX() + 40;
    s.door = 1; s.doorTarget = 1; let a = c.shelterAction(); o.openBlocked = a && a.k === 'enter' && !a.ok && /ZÁRD BE/.test(a.why || '');
    s.door = 0; s.doorTarget = 0; a = c.shelterAction(); o.enterOk = a && a.k === 'enter' && a.ok;
    c.doShelterAction(); const g = c.shelterGeom();
    o.inside = c.inShelter() && !c.homeScreen() && !c.gateOn() && s.shel.cl > 0 && Math.round(s.player.x) === g.trapX;
    o.bg = c.shelterBg();
    await wait(1300); o.up = !(s.shel.cl > 0) && Math.abs(s.player.y - g.hallY) < 1;
    s.player.x = 150; await wait(400); o.btnHidden = getComputedStyle(document.getElementById('btn-act')).display === 'none';
    const y0 = s.player.y; window.dispatchEvent(new Event('resize')); o.resizeY = Math.abs(s.player.y - y0) < 1;
    s.player.x = g.trapX + 20; a = c.shelterAction(); o.exitK = a && a.k; o.exitOk = a && a.ok;
    c.doShelterAction(); o.climbDown = c.inShelter() && s.shel.cl > 0;
    await wait(1300); o.out = c.homeScreen() && s.phase === 'home' && s.player.x > c.getBarricadeX();
    return o; });
  const ok = r.openBlocked && r.enterOk && r.inside && r.bg === 'shelter_dark' && r.up && r.btnHidden && r.resizeY && r.exitK === 'exit' && r.exitOk && r.climbDown && r.out;
  return { ok, info: JSON.stringify(r) };
});
await step('menedék képei HD/LOW hiba nélkül (v29.1)', async () => {
  await S(() => { const c = window.__c1k, s = c.state; c.expStart(); s.enemies.length = 0; s.player.x = c.getBarricadeX() + 40; s.door = 0; s.doorTarget = 0; c.doShelterAction(); s.player.x = 150; });
  await sleep(700); await shot('shelter_hd');
  await S(() => window.__c1k.setQuality('low')); await sleep(800); await shot('shelter_low');
  await S(() => { window.__c1k.setQuality('auto'); window.__c1k.exitShelter(); }); await sleep(400);
  return { ok: true, info: 'képek: exp_shelter_hd.png, exp_shelter_low.png' };
});
await step('ostrom: HP fogy, szünet/bolt megállítja, kilépéskor kint várnak (v29.1)', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    for (const e of s.enemies) e.hp = 0;
    o.rates = [c.siegeRate(30, 1), c.siegeRate(200, 1), c.siegeRate(400, 2)];
    c.expStart(); s.enemies.length = 0; s.barricadeHp = s.barricadeMaxHp;
    const G = c.gateGeom(); for (let k = 0; k < 3; k++) { const e = c.spawnEnemy('swarmer'); e.x = G.x1 + 60 + k * 30; }
    s.player.x = c.getBarricadeX() + 40; s.door = 0; s.doorTarget = 0; c.doShelterAction();
    o.n0 = s.siege && s.siege.n;
    const hp0 = s.barricadeHp; for (let k = 0; k < 60; k++) c.siegeTick(1);
    o.hpDrop = s.barricadeHp < hp0; o.capOk = s.siege.n <= 10 + 2 * s.siege.z;
    await wait(350); const mon = document.getElementById('gate-mon'); o.monVis = !!mon && getComputedStyle(mon).display !== 'none' && /KINT/.test(mon.textContent);
    const hp1 = s.barricadeHp, n1 = s.siege.n; c.setPause(true); await wait(1500); o.pauseHold = s.barricadeHp === hp1 && s.siege.n === n1; c.setPause(false);
    const nOut = Math.min(s.siege.n, 10 + 2 * s.siege.z); c.exitShelter();
    o.siegeNull = s.siege === null; o.outside = s.enemies.filter(e => e.hp > 0 && e.x > G.x1).length; o.nOut = nOut;
    await wait(350); o.monHidden = getComputedStyle(mon).display === 'none';
    for (const e of s.enemies) e.hp = 0; s.barricadeHp = s.barricadeMaxHp;
    return o; });
  const ok = r.rates.join() === '4,12,25' && r.n0 === 3 && r.hpDrop && r.capOk && r.monVis && r.pauseHold && r.siegeNull && r.outside === r.nOut && r.monHidden;
  return { ok, info: JSON.stringify(r) };
});
await step('áttörés: a jobb falon betörnek, kilépés tiltva, tisztítás után szabad (v29.1)', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    for (const e of s.enemies) e.hp = 0;
    c.expStart(); s.enemies.length = 0; s.barricadeHp = s.barricadeMaxHp; s.player.x = c.getBarricadeX() + 40; s.door = 0; s.doorTarget = 0; c.doShelterAction();
    await wait(1100); const g = c.shelterGeom(); s.barricadeHp = 1; s.siege.n = 8; c.siegeTick(1);
    const alive = () => s.enemies.filter(e => e.hp > 0);
    o.broken = s.doorBroken; o.inN = alive().length; o.fromRight = alive().every(e => e.x > s.width - 10);
    s.player.x = g.trapX; let a = c.shelterAction(); o.exitBlocked = a && a.k === 'exit' && a.ok === false;
    s.siege.acc = -1e9; for (const e of s.enemies) e.hp = 0; await wait(200);
    a = c.shelterAction(); o.exitOk = a && a.k === 'exit' && a.ok === true;
    c.exitShelter(); s.doorBroken = false; s.barricadeHp = s.barricadeMaxHp; for (const e of s.enemies) e.hp = 0;
    return o; });
  const ok = r.broken && r.inN >= 4 && r.fromRight && r.exitBlocked && r.exitOk;
  return { ok, info: JSON.stringify(r) };
});
await step('végső ellenőrzés javításai (v29.1.1): belépés tisztítás nélkül tiltva, bent javított kapu, előtér-rétegek, mentett ostrom', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    for (const e of s.enemies) e.hp = 0;
    c.expStart(); s.enemies.length = 0; s.barricadeHp = s.barricadeMaxHp; s.doorBroken = false; s.door = 0; s.doorTarget = 0;
    const G = c.gateGeom(); s.player.x = c.getBarricadeX() + 40;
    const inner = c.spawnEnemy('swarmer'); inner.x = G.x0 - 40; // a kapu innenső oldalán
    let a = c.shelterAction(); o.enterBlocked = !!a && a.k === 'enter' && a.ok === false;
    inner.hp = 0; s.enemies.length = 0;
    a = c.shelterAction(); o.enterOk = !!a && a.ok === true;
    o.fgOut = typeof c.fgLayersOn === 'function' && c.fgLayersOn(true) === true;
    c.doShelterAction(); await wait(1100);
    o.fgIn = typeof c.fgLayersOn === 'function' && c.fgLayersOn(true) === false;
    s.barricadeHp = 1; s.siege.n = 6; c.siegeTick(1); o.broken = s.doorBroken;
    for (const e of s.enemies) e.hp = 0; s.enemies.length = 0;
    s.barricadeHp = s.barricadeMaxHp; s.siege.acc = -1e9; c.siegeTick(0.1); // a boltban megjavítva
    o.repaired = s.doorBroken === false;
    s.barricadeHp = Math.round(s.barricadeMaxHp * 0.3); s.siege.n = 5; const hpSaved = s.barricadeHp, z = s.siege.z;
    c.saveCheckpoint(); c.continueGame(); await wait(200);
    o.hpKept = s.barricadeHp === hpSaved; o.phase = s.phase;
    o.outside = s.enemies.filter(e => e.hp > 0 && e.x > c.gateGeom().x1).length; o.want = Math.min(5, 10 + 2 * z);
    for (const e of s.enemies) e.hp = 0; s.barricadeHp = s.barricadeMaxHp; s.doorBroken = false;
    return o; });
  const ok = r.enterBlocked && r.enterOk && r.fgOut && r.fgIn && r.broken && r.repaired && r.hpKept && r.phase === 'home' && r.outside === r.want;
  return { ok, info: JSON.stringify(r) };
});
await step('hús és hátizsák, éhség/szomj (v29.2)', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    for (const e of s.enemies) e.hp = 0;
    c.expStart(); s.enemies.length = 0; c.expGo(1); for (const e of s.enemies) e.hp = 0; s.enemies.length = 0;
    o.hasRes = !!s.res && typeof s.res.food === 'number' && s.res.meat === 0; s.res.food = 100; s.res.water = 100;
    o.cap0 = c.packCap(); o.add = c.addMeat(5); o.m5 = s.res.meat; c.addMeat(50); o.full = s.res.meat;
    o.mod = !!c.ARMOR_MODS && c.ARMOR_MODS.some(m => m.k === 'b'); s.aUp.b = 2; o.cap2 = c.packCap(); s.aUp.b = 0;
    c.needsTick(60); o.drain = s.res.food < 100 && s.res.water < 100;
    c.setPause(true); const f0 = s.res.food; await wait(600); o.pauseHold = s.res.food === f0; c.setPause(false);
    s.res.food = 10; s.hp = s.maxHp; c.needsTick(0.1); o.hungryCap = s.hp <= Math.ceil(s.maxHp * 0.8);
    await wait(400); const el = document.getElementById('hud-needs'); o.hud = !!el && getComputedStyle(el).display !== 'none' && /HÚS/.test(el.textContent);
    s.res.food = 80; s.res.water = 70; s.res.meat = 7; s.res.day = 3; c.saveCheckpoint();
    c.continueGame(); await wait(200);
    o.kept = s.res.meat === 7 && Math.abs(s.res.food - 80) < 1 && Math.abs(s.res.water - 70) < 1 && s.res.day === 3;
    const d = JSON.parse(localStorage.getItem('c1k_save')); delete d.res; localStorage.setItem('c1k_save', JSON.stringify(d));
    c.continueGame(); await wait(200); o.oldSave = s.res.food > 99 && s.res.meat === 0 && s.res.day === 1;
    for (const e of s.enemies) e.hp = 0; s.barricadeHp = s.barricadeMaxHp;
    return o; });
  const ok = r.hasRes && r.cap0 === 10 && r.add === 5 && r.m5 === 5 && r.full === 10 && r.mod && r.cap2 === 20 && r.drain && r.pauseHold && r.hungryCap && r.hud && r.kept && r.oldSave;
  return { ok, info: JSON.stringify(r) };
});
await step('aggregátor, generátor, evés-ivás (v29.2)', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    for (const e of s.enemies) e.hp = 0;
    c.expStart(); s.enemies.length = 0; s.barricadeHp = s.barricadeMaxHp; s.doorBroken = false; s.door = 0; s.doorTarget = 0;
    s.player.x = c.getBarricadeX() + 40; c.doShelterAction(); await wait(1100);
    const R = s.res, g = c.shelterGeom(), at = k => { s.player.x = c.shelterSpotX(k); return c.shelterAction(); };
    R.fuel = 0; R.gen.on = false; let a = at('gen'); o.genSpot = !!a && a.k === 'gen';
    c.genCrank(); c.genCrank(); c.genCrank(); o.noFuel = !R.gen.on && !s.shelLit;
    R.fuel = 2; c.genCrank(); c.genCrank(); o.two = !R.gen.on; c.genCrank(); o.on = R.gen.on && s.shelLit;
    await wait(300); o.btnShort = c.shelterAction().s; o.btnHiddenInside = !document.getElementById('btn-act').classList.contains('on'); /* v29.9: bent a gépekre koppintani kell */
    R.meat = 6; a = at('load'); o.loadSpot = !!a && a.k === 'load' && a.ok;
    o.loaded = c.mgLoad(10); o.mgMeat = R.mg.meat; o.packMeat = R.meat;
    R.meals = 0; R.wat = 0; for (let k = 0; k < 25; k++) c.shelTick(1); o.meals = R.meals; o.wat = R.wat;
    R.gen.on = false; s.shelLit = false; R.mg.meat = 3; R.mg.t = 0; for (let k = 0; k < 20; k++) c.shelTick(1); o.noPower = R.mg.meat === 3;
    R.meat = 5; R.mg.meat = 0; at('load'); s.actBtnHeld = true; for (let k = 0; k < 10; k++) c.shelTick(0.1); s.actBtnHeld = false; const m1 = R.mg.meat; for (let k = 0; k < 10; k++) c.shelTick(0.1);
    o.holdLoaded = m1 > 0; o.holdStops = R.mg.meat === m1;
    R.food = 40; R.water = 50; R.meals = 2; R.wat = 3; R.fullT = 0;
    a = at('eat'); o.eatSpot = !!a && a.k === 'eat' && a.ok; c.doShelterAction(); o.ate = R.meals === 1 && Math.round(R.food) === 80;
    a = at('drink'); o.drinkSpot = !!a && a.k === 'drink' && a.ok; c.doShelterAction(); o.drank = R.wat === 2 && Math.round(R.water) === 80;
    c.doShelterAction(); c.doShelterAction(); at('eat'); c.doShelterAction(); o.full = R.fullT > 0;
    s.player.x = g.trapX; a = c.shelterAction(); o.trap = !!a && a.k === 'exit';
    c.exitShelter(); o.offOnExit = !R.gen.on && !s.shelLit;
    for (const e of s.enemies) e.hp = 0; s.barricadeHp = s.barricadeMaxHp;
    return o; });
  const ok = r.genSpot && r.noFuel && r.two && r.on && r.btnShort === 'LEÁLL' && r.btnHiddenInside && r.loadSpot && r.loaded === 6 && r.mgMeat === 6 && r.packMeat === 0
    && r.meals === 2 && r.wat === 4 && r.noPower && r.holdLoaded && r.holdStops && r.eatSpot && r.ate && r.drinkSpot && r.drank && r.full && r.trap && r.offOnExit;
  return { ok, info: JSON.stringify(r) };
});
await step('alvás: tiltva szörnnyel, +1 nap, gyorsított ostrom, áttörés felébreszt (v29.2)', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    for (const e of s.enemies) e.hp = 0;
    c.expStart(); s.enemies.length = 0; s.barricadeHp = s.barricadeMaxHp; s.doorBroken = false; s.door = 0; s.doorTarget = 0;
    s.player.x = c.getBarricadeX() + 40; c.doShelterAction(); await wait(1100);
    const R = s.res; s.player.x = c.shelterSpotX('sleep');
    const m = c.spawnEnemy('swarmer'); m.x = s.width + 20; let a = c.shelterAction(); o.blocked = !!a && a.k === 'sleep' && !a.ok;
    m.hp = 0; s.enemies.length = 0; a = c.shelterAction(); o.ok = !!a && a.k === 'sleep' && a.ok;
    await wait(300); o.hudDay = /NAP/.test(document.getElementById('hud-wave-txt').textContent);
    s.siege.n = 0; s.siege.acc = 0; const t0 = s.siege.t, d0 = R.day; R.food = 60; R.water = 60; s.hp = 10;
    c.doShelterAction(); o.sleeping = !!s.sleep; await wait(3000);
    o.day = R.day === d0 + 1; o.hp = s.hp === s.maxHp; o.food = Math.round(R.food) === 45 && Math.round(R.water) === 40; o.siegeT = s.siege.t - t0 >= 60; o.awake = !s.sleep;
    o.saved = JSON.parse(localStorage.getItem('c1k_save')).res.day === R.day;
    s.barricadeHp = 2; s.siege.n = 8; s.doorBroken = false; c.doShelterAction(); await wait(1600);
    o.breachWake = s.doorBroken && !s.sleep;
    for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; s.barricadeHp = s.barricadeMaxHp; s.doorBroken = false; s.player.x = c.shelterGeom().trapX; c.exitShelter();
    for (const e of s.enemies) e.hp = 0;
    return o; });
  const ok = r.blocked && r.ok && r.hudDay && r.sleeping && r.day && r.hp && r.food && r.siegeT && r.awake && r.saved && r.breachWake;
  return { ok, info: JSON.stringify(r) };
});
await step('végső ellenőrzés javításai (v29.2.1): a földön maradt hús nem lesz kredit; törött kapunál nincs alvás', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    for (const e of s.enemies) e.hp = 0;
    c.expStart(); s.enemies.length = 0; c.expGo(1); for (const e of s.enemies) e.hp = 0; s.enemies.length = 0;
    s.res.meat = c.packCap(); s.pickups.length = 0; s.pickups.push({ x: s.width * 0.8, y: 200, vx: 0, vy: 0, kind: 'meat', value: 50, bob: 0, life: 16 });
    const cr0 = s.coins; c.expGo(-1); o.noCoins = s.coins === cr0;
    for (const e of s.enemies) e.hp = 0; s.enemies.length = 0;
    c.expArriveHome(); for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; s.barricadeHp = s.barricadeMaxHp; s.doorBroken = false; s.door = 0; s.doorTarget = 0;
    s.player.x = c.getBarricadeX() + 40; c.doShelterAction(); await wait(1100);
    s.doorBroken = true; s.player.x = c.shelterSpotX('sleep'); const a = c.shelterAction(); o.sleepBlocked = !!a && a.k === 'sleep' && !a.ok;
    s.doorBroken = false; s.barricadeHp = s.barricadeMaxHp; s.player.x = c.shelterGeom().trapX; c.exitShelter(); for (const e of s.enemies) e.hp = 0;
    return o; });
  return { ok: r.noCoins && r.sleepBlocked, info: JSON.stringify(r) };
});
await step('berendezés: katalógus a munkapadnál, kapacitás, állvány, szekrény (v29.3)', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    for (const e of s.enemies) e.hp = 0;
    c.expStart(); s.enemies.length = 0; s.barricadeHp = s.barricadeMaxHp; s.doorBroken = false; s.door = 0; s.doorTarget = 0;
    s.player.x = c.getBarricadeX() + 40; c.doShelterAction(); await wait(1100);
    const R = s.res, F = R.furn; F.dmg = {}; o.hasFurn = !!F && F.tank === 1 && F.shelf === 1 && F.crate === 1 && F.rack === 0 && F.cab === 0;
    s.player.x = c.shelterSpotX('bench'); const a = c.shelterAction(); o.benchSpot = !!a && a.k === 'bench' && a.ok;
    c.doShelterAction(); await wait(250);
    o.open = document.getElementById('menu-modal').classList.contains('active') && s.paused && document.getElementById('modal-items').dataset.tab === 'furn';
    o.noRefillBtn = !document.querySelector('#modal-items [data-act="refill"]');
    s.coins = 5000; const c0 = s.coins; o.buy = c.furnBuy('rack') && F.rack === 1 && s.coins < c0;
    c.furnBuy('crate'); o.fuel12 = c.fuelMax() === 12;
    c.furnBuy('cab'); o.cab = F.cab === 1;
    await wait(200); o.refillBtn = !!document.querySelector('#modal-items [data-act="refill"]');
    for (const w of c.ownedWeapons()) if (isFinite(c.ammoMax(w.id))) c.ammoSet(w.id, 0);
    const full = c.ammoRefillAllCost(); o.cheap = full > 0 && c.rackRefillCost() === Math.ceil(full * 0.6);
    document.getElementById('btn-back-game').click(); await wait(200); o.tabReset = document.querySelector('.tab-btn.active') && document.querySelector('.tab-btn.active').dataset.tab === 'weapons' && !s.paused;
    R.wat = 0; R.meals = 0; R.gen.on = true; s.shelLit = true; R.mg.meat = 30; R.fuel = 5;
    for (let k = 0; k < 200; k++) c.shelTick(1);
    o.watCap = R.wat <= c.watCap() && c.watCap() === 10; o.mealCap = R.meals === c.mealsCap() && c.mealsCap() === 4 && R.mg.meat > 0;
    R.gen.on = false; s.shelLit = false;
    s.hp = s.maxHp; R.furn.meds = 0; c.medkitToCab(); o.medIn = R.furn.meds === 1;
    s.hp = 10; c.furnUseMed(); o.medUse = R.furn.meds === 0 && s.hp >= 70;
    c.saveCheckpoint(); c.continueGame(); await wait(200);
    o.kept = s.res.furn.rack === 1 && s.res.furn.crate === 2 && s.res.furn.cab === 1;
    const d = JSON.parse(localStorage.getItem('c1k_save')); delete d.res.furn; localStorage.setItem('c1k_save', JSON.stringify(d));
    c.continueGame(); await wait(150); o.oldSave = s.res.furn && s.res.furn.tank === 1 && s.res.furn.rack === 0;
    for (const e of s.enemies) e.hp = 0; s.barricadeHp = s.barricadeMaxHp;
    return o; });
  const ok = Object.values(r).every(v => v === true);
  return { ok, info: JSON.stringify(r) };
});
await step('berendezés: áttörés megrongálja, javítás (v29.3)', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    for (const e of s.enemies) e.hp = 0;
    c.expStart(); s.enemies.length = 0; s.barricadeHp = s.barricadeMaxHp; s.doorBroken = false; s.door = 0; s.doorTarget = 0;
    s.player.x = c.getBarricadeX() + 40; c.doShelterAction(); await wait(1100);
    const F = s.res.furn; F.dmg = {}; s.siege.n = 6; s.barricadeHp = 0; c.siegeTick(0.05);
    const n = Object.keys(F.dmg).filter(k => F.dmg[k]).length; o.broke = s.doorBroken && n >= 1 && n <= 2;
    for (const e of s.enemies) e.hp = 0; s.enemies.length = 0;
    s.barricadeHp = s.barricadeMaxHp; c.siegeTick(0.05); s.siege.n = 0;
    F.dmg = { tank: true, mg: true }; s.res.wat = 5;
    s.player.x = c.shelterSpotX('drink'); const a = c.shelterAction(); o.noDrink = !!a && a.k === 'drink' && !a.ok && /SÉRÜLT/.test(a.why);
    const R = s.res; R.gen.on = true; R.mg.meat = 9; R.meals = 0; R.fuel = 5; for (let k = 0; k < 30; k++) c.shelTick(1); o.mgStops = R.meals === 0;
    s.coins = 1000; const c0 = s.coins; o.fix = c.furnRepair('tank') && !F.dmg.tank && s.coins === c0 - c.furnRepairCost('tank');
    o.drinkOk = c.shelterAction().ok === true;
    c.saveCheckpoint(); c.continueGame(); await wait(150); o.dmgKept = !!s.res.furn.dmg.mg && !s.res.furn.dmg.tank;
    R.gen.on = false;
    for (const e of s.enemies) e.hp = 0; s.barricadeHp = s.barricadeMaxHp; s.doorBroken = false;
    return o; });
  const ok = Object.values(r).every(v => v === true);
  return { ok, info: JSON.stringify(r) };
});
await step('végső ellenőrzés javításai (v29.3.1): egy elsősegély teli HP-nál pontosan 1-et tesz a szekrénybe', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, wait = ms => new Promise(r => setTimeout(r, ms));
    for (const e of s.enemies) e.hp = 0; c.expStart(); s.enemies.length = 0; s.pickups.length = 0;
    const F = s.res.furn; F.cab = 3; F.meds = 0; F.dmg = {}; s.hp = s.maxHp;
    s.pickups.push({ x: s.player.x, y: s.player.y, vx: 0, vy: 0, kind: 'medkit', value: 40, bob: 0, life: 16 });
    await wait(600); return { meds: F.meds, left: s.pickups.filter(p => p.kind === 'medkit').length }; });
  return { ok: r.meds === 1 && r.left === 0, info: JSON.stringify(r) };
});
await step('v29.4: lövés a menedékben csak betörésnél, 2× pajzs és kapu, gépek mozognak', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    for (const e of s.enemies) e.hp = 0;
    c.expStart(); s.enemies.length = 0; s.barricadeHp = s.barricadeMaxHp; s.doorBroken = false; s.door = 0; s.doorTarget = 0;
    s.player.x = c.getBarricadeX() + 40; c.doShelterAction(); await wait(1100);
    s.res.furn.dmg = {}; c.selectWeapon('pipe_shotgun');
    s.projectiles.length = 0; s.fireCooldown = 0; s.weaponHeat = 0; c.fireWeapon(); o.blocked = s.projectiles.length === 0;
    const e = c.spawnEnemy('swarmer'); e.x = s.player.x + 200; s.fireCooldown = 0; c.fireWeapon(); o.firesOnIntruder = s.projectiles.length > 0;
    e.hp = 0; s.enemies.length = 0; s.projectiles.length = 0;
    o.gate10 = c.GATE_HP_MULT === 10;
    const t0 = s.armorTier; s.armorTier = 2; c.applyArmorStats(true); o.shield2x = s.maxShield === Math.round(c.getArmorConfig().maxShield * 2 * (1 + 0.08 * s.aUp.s) + 12 * s.aUp.s);
    s.armorTier = t0; c.applyArmorStats(true);
    const R = s.res; R.fuel = 5; R.gen.on = true; s.shelLit = true; R.mg.meat = 9; await wait(1200);
    o.smoke = !!s.machFx && s.machFx.smoke.length > 0; o.grind = !!s.machFx && s.machFx.grind > 0;
    R.gen.on = false; s.shelLit = false;
    return o; });
  const ok = Object.values(r).every(v => v === true);
  return { ok, info: JSON.stringify(r) };
});
await step('végső ellenőrzés javításai (v29.4.1): a BÁZIS fül a kapu 10× szorzóját írja', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, wait = ms => new Promise(r => setTimeout(r, ms));
    for (const e of s.enemies) e.hp = 0; c.expStart(); s.enemies.length = 0;
    document.querySelector('.tab-btn[data-tab="barricade"]').click(); document.getElementById('btn-open-shop').click(); await wait(300);
    const txt = document.getElementById('modal-items').textContent; document.getElementById('btn-back-game').click(); await wait(100);
    return { has10: /kapu: 10×/.test(txt), has5: /kapu: 5×/.test(txt) }; });
  return { ok: r.has10 && !r.has5, info: JSON.stringify(r) };
});
await step('folyamatos haladás (v29.5): görgetés, szakaszhatár, blokkolás', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    for (const e of s.enemies) e.hp = 0;
    c.expStart(); s.enemies.length = 0; s.exp.i = 0; c.expGo(1); for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; s.adv = null; s.phase = 'advance'; s.adv = { t: 99, ev: [], vents: [], warned: 0 };
    const w = s.width, X = s.exp; o.px0 = X.px === 0;
    const mk = (x, adv) => { const e = c.spawnEnemy('swarmer'); e.x = x; e.speed = 0; e.adv = adv; return e; };
    const e1 = mk(w * 0.9, false); const x1 = e1.x;
    s.player.x = w * 0.5; const p0 = X.px;
    for (let k = 0; k < 30; k++) c.phaseMove(1 / 60, 1, 300);
    const moved = X.px - p0; o.band = s.player.x <= w * 0.55 + 2; o.scrolls = moved > 20; o.enemyShift = Math.abs((x1 - e1.x) - moved) < 2;
    const blk = mk(w * 0.95, true); const pb = X.px; for (let k = 0; k < 30; k++) c.phaseMove(1 / 60, 1, 300); o.blocked = X.px > pb; /* v29.8: már nem blokkol */
    blk.hp = 0; s.enemies = s.enemies.filter(e => e.hp > 0);
    e1.x = w * 0.7; const keep = e1; X.px = w - 5; c.phaseMove(1 / 60, 1, 600);
    o.stage2 = X.i === 2 && s.phase === 'advance' && s.enemies.includes(keep) && s.enemies.some(e => e.adv && e.x > w);
    for (const e of s.enemies) e.hp = 0; s.enemies = []; s.player.x = w * 0.3;
    for (let k = 0; k < 120 && X.i === 2; k++) c.phaseMove(1 / 60, -1, 600);
    o.back = X.i === 1 && s.phase === 'retreat' && s.enemies.some(e => e.frenzy > 0);
    for (const e of s.enemies) e.hp = 0; s.enemies = [];
    for (let k = 0; k < 400 && X.i > 0; k++) c.phaseMove(1 / 60, -1, 600);
    o.home = X.i === 0 && s.phase === 'home';
    for (const e of s.enemies) e.hp = 0;
    return o; });
  const ok = Object.values(r).every(v => v === true);
  return { ok, info: JSON.stringify(r) };
});
await step('folyamatos haladás (v29.5): háttér, pásztázás, mentés', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    for (const e of s.enemies) e.hp = 0;
    c.expStart(); s.enemies.length = 0; s.door = 1; s.doorTarget = 1; const w = s.width;
    s.player.x = w - 20; c.phaseMove(1 / 60, 1, 600); o.leave = s.exp.i === 1 && !!s.pan && s.pan.dir === 1;
    for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; s.adv = { t: 99, ev: [], vents: [], warned: 0 };
    const b0 = c.bgScrollX(); s.player.x = w * 0.55; for (let k = 0; k < 20; k++) c.phaseMove(1 / 60, 1, 300); o.bg = c.bgScrollX() - b0 > 50;
    await wait(900); o.panEnds = !s.pan;
    s.player.x = w * 0.3; for (let k = 0; k < 400 && s.exp.i > 0; k++) c.phaseMove(1 / 60, -1, 600);
    o.homePan = s.exp.i === 0 && !!s.pan && s.pan.dir === -1;
    for (const e of s.enemies) e.hp = 0; s.enemies.length = 0;
    s.exp.i = 5; s.exp.best = 6; c.expGo(1); for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; c.saveCheckpoint();
    c.continueGame(); await wait(200); o.cont = s.exp.i === 6 && s.exp.px === 5 * s.width && s.phase === 'advance';
    for (const e of s.enemies) e.hp = 0;
    return o; });
  const ok = Object.values(r).every(v => v === true);
  return { ok, info: JSON.stringify(r) };
});
await step('végső ellenőrzés javításai (v29.5.1): átméretezés, rövid hátralépés, újra-belépés, lámpafények, les', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    clean(); c.expStart(); clean(); s.exp.i = 2; c.expGo(1); clean(); s.adv = { t: 99, ev: [], vents: [], warned: 0 }; // 3. szakasz eleje
    const X = s.exp, w = s.width; X.px = 2 * w + 5; s.player.x = w * 0.3;
    for (let k = 0; k < 10; k++) c.phaseMove(1 / 60, -1, 300);
    o.shortBack = X.i === 3 && s.phase === 'advance';
    for (let k = 0; k < 200 && X.i === 3; k++) c.phaseMove(1 / 60, -1, 600);
    o.retreated = X.i === 2 && s.phase === 'retreat'; clean();
    s.player.x = w * 0.55; for (let k = 0; k < 400 && X.i === 2; k++) c.phaseMove(1 / 60, 1, 600);
    o.noRespawn = X.i === 3 && !s.enemies.some(e => e.adv && e.hp > 0); clean();
    const root = document.getElementById('game-root'), i0 = X.i; X.px = (X.i - 1) * w + w * 0.5;
    root.style.width = Math.round(root.getBoundingClientRect().width * 0.7) + 'px'; c.resizeCanvas();
    s.player.x = s.width * 0.55; c.phaseMove(1 / 60, 1, 60); o.resizeKeeps = X.i === i0;
    root.style.width = ''; c.resizeCanvas(); s.player.x = s.width * 0.55; c.phaseMove(1 / 60, 1, 60); o.resizeBack = X.i === i0; clean();
    o.lights = !!c.midXs; if (c.midXs) { const a = c.midXs(300)[0]; X.scr += 100; const b = c.midXs(300)[0]; X.scr -= 100; o.lights = Math.abs((a - b) - 100 * 0.35) < 1.5 || c.midXs(300).length > 1; }
    s.wave = 5; c.advStart(); s.player.x = s.width * 0.55; X.px = (X.i - 1) * s.width + 4; c.advUpdate(0.016); o.noInstantAmbush = !s.adv.ev.some(e => e.k === 'ambush' && e.done);
    clean(); return o; });
  const ok = Object.values(r).every(v => v === true);
  return { ok, info: JSON.stringify(r) };
});
await step('trófeaterem (v29.6): fejek, elit, bónusz, szoba, áttörés, mentés, fészek-figyelmeztetés', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    clean(); c.expStart(); clean();
    o.empty = !!s.tro && Object.keys(s.tro.heads).length === 0 && Object.keys(s.tro.elites).length === 0;
    const kill = e => c.damageEnemy(e, 1e9, true, {});
    s.exp.i = 7; s.biome = 2; s.biomeCyc = 0; kill(c.spawnEnemy('boss')); o.head2 = s.tro.heads[2] === 280;
    s.exp.i = 12; kill(c.spawnEnemy('boss')); o.keepFirst = s.tro.heads[2] === 280;
    s.exp.i = 75; s.biomeCyc = 1; kill(c.spawnEnemy('boss')); o.rot = s.tro.heads.rot === 3000 && s.tro.heads[2] === 280;
    const X = s.exp; s.exp = null; const n0 = Object.keys(s.tro.heads).length; s.biome = 4; kill(c.spawnEnemy('boss')); s.exp = X; o.noExpNoHead = Object.keys(s.tro.heads).length === n0 && s.tro.heads[4] == null;
    s.exp.i = 9; s.biomeCyc = 0; const el = c.spawnEnemy('swarmer'); el.elite = 'armor'; kill(el); o.elite = !!s.tro.elites.swarmer && s.tro.elites.swarmer.m === 360;
    o.meat = Math.abs(c.troMeatMult('swarmer') - 1.05) < 1e-9 && c.troMeatMult('brute') === 1;
    s.biome = 2; o.dmg2 = Math.abs(c.troDmgMult() - 1.03) < 1e-9; s.biome = 3; o.dmg3 = c.troDmgMult() === 1;
    o.dmgBoss = Math.abs(c.troDmgMult({ isBoss: true }) - 1.02) < 1e-9;
    clean(); s.exp.i = 0; s.player.x = c.getBarricadeX() + 40; s.door = 0; s.doorTarget = 0; s.barricadeHp = s.barricadeMaxHp; c.doShelterAction(); await wait(1100);
    for (let k = 0; k < 50 && s.shel && s.shel.cl > 0; k++) await wait(100); // a boss-halál lassítása után is felér
    s.player.x = c.shelterSpotX('trophy'); let a = c.shelterAction(); o.spot = !!a && a.k === 'trophy' && a.ok;
    c.doShelterAction(); o.inRoom = s.shelRoom === 'trophy';
    s.player.x = c.shelterSpotX('back') + 10; a = c.shelterAction(); o.onlyBack = !!a && a.k === 'back';
    s.player.x = c.shelterSpotX('load'); a = c.shelterAction(); o.noHallInRoom = !a || a.k === 'back';
    s.player.x = c.shelterSpotX('back'); c.doShelterAction(); o.backHall = !s.shelRoom;
    s.player.x = c.shelterSpotX('trophy'); c.doShelterAction(); o.again = s.shelRoom === 'trophy';
    s.barricadeHp = 1; s.siege.n = 8; c.siegeTick(1); o.breachBack = !s.shelRoom && s.enemies.some(e => e.hp > 0);
    s.player.x = c.shelterSpotX('trophy'); a = c.shelterAction(); o.roomBlocked = !!a && a.k === 'trophy' && a.ok === false;
    s.siege.acc = -1e9; clean(); c.exitShelter(); s.doorBroken = false; s.door = 0; s.doorTarget = 0; s.barricadeHp = s.barricadeMaxHp; clean();
    c.saveCheckpoint(); const d = JSON.parse(localStorage.getItem('c1k_save')); o.saved = d.tro && d.tro.heads[2] === 280 && d.tro.elites.swarmer.m === 360;
    c.continueGame(); o.contKeeps = s.tro.heads[2] === 280 && s.tro.heads.rot === 3000;
    delete d.tro; localStorage.setItem('c1k_save', JSON.stringify(d)); c.continueGame(); o.oldEmpty = !!s.tro && Object.keys(s.tro.heads).length === 0;
    clean(); s.nestWarn = null; s.exp.i = 3; s.exp.far = 0; s.exp.nests = []; c.expStage(1); o.warn = !!s.nestWarn && s.exp.i === 4; clean();
    s.nestWarn = null; s.exp.i = 3; s.exp.far = 0; s.exp.nests = [5]; c.expStage(1); o.noWarnKilled = !s.nestWarn; clean();
    c.expGo(-1); clean(); return o; });
  const ok = Object.values(r).every(v => v === true);
  return { ok, info: JSON.stringify(r) };
});
await step('végső ellenőrzés javításai (v29.6.1): a táblák szövege nincs összenyomva, a csarnok sava nem jön át a terembe', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    clean(); c.expStart(); clean(); s.player.x = c.getBarricadeX() + 40; s.door = 0; s.doorTarget = 0; s.barricadeHp = s.barricadeMaxHp; c.doShelterAction();
    for (let k = 0; k < 50 && (!s.shel || s.shel.cl > 0); k++) await wait(100);
    s.tro.heads = { 0: 120, 1: 440, 2: 600, 3: 1240, 4: 1600, 5: 2000, 6: 2400, rot: 3000 };
    s.acidPools.push({ x: c.shelterSpotX('trophy'), y: c.laneFootY(), r: 60, life: 5, max: 5, dps: 12 });
    s.pickups.push({ x: c.shelterSpotX('trophy'), y: c.laneFootY() - 6, type: 'coin', value: 1, life: 30 });
    s.player.x = c.shelterSpotX('trophy'); c.doShelterAction(); o.room = s.shelRoom === 'trophy';
    o.noAcid = s.acidPools.length === 0; o.noPickups = s.pickups.length === 0;
    const P = CanvasRenderingContext2D.prototype, orig = P.fillText, bad = [];
    P.fillText = function (t, x, y, mw) { if (mw != null && this.measureText(t).width > mw + 0.5) bad.push(t); return orig.apply(this, arguments); };
    await wait(400); P.fillText = orig;
    o.squashed = bad.slice(0, 4); o.noSquash = bad.length === 0;
    s.player.x = c.shelterSpotX('back'); c.doShelterAction(); s.player.x = c.shelterGeom().trapX; c.exitShelter(); clean();
    return o; });
  const ok = r.room && r.noAcid && r.noPickups && r.noSquash;
  return { ok, info: JSON.stringify(r) };
});
await step('ágyban ébredés + holttest (v29.7)', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    const die = async () => { c.__godOff = true; s.hp = 1; s.shield = 0; c.damagePlayer(1e9); for (let k = 0; k < 120 && (s.devouring || s.dc); k++) await wait(100); c.__godOff = false; };
    clean(); c.expStart(); clean(); s.exp.i = 4; c.expGo(1); clean(); s.res.meat = 12; const day0 = s.res.day;
    await die();
    o.shelter = c.inShelter() && !s.gameOver && s.running && !document.getElementById('gameover-screen').classList.contains('active');
    o.full = s.hp === s.maxHp && s.res.meat === 0 && s.res.day === day0 + 1 && s.exp.i === 0;
    o.corpse = !!s.exp.corpse && s.exp.corpse.i === 5 && s.exp.corpse.meat === 12;
    for (let k = 0; k < 40 && s.wake; k++) await wait(100);
    s.player.x = c.shelterSpotX('trophy'); c.doShelterAction(); s.sleep = null; await die();
    o.cleanWake = c.inShelter() && !s.shelRoom && !s.sleep && !s.gameOver && s.exp.corpse && s.exp.corpse.i === 5 && s.exp.corpse.meat === 12; // bent halt: a zsák marad, a holttest is
    for (let k = 0; k < 40 && s.wake; k++) await wait(100);
    clean(); s.player.x = c.shelterGeom().trapX; c.exitShelter(); clean(); s.res.meat = 0;
    for (let k = 0; k < 5; k++) { c.expGo(1); clean(); }
    o.atCorpse = s.exp.i === 5 && !!(s.adv && s.adv.corpse);
    if (s.adv && s.adv.corpse) { s.player.x = s.adv.corpse.x; for (let k = 0; k < 15; k++) { c.advUpdate(0.1); } }
    o.recovered = s.res.meat === Math.min(12, c.packCap()) && !s.exp.corpse; // ami nem fér a zsákba, elvész
    s.exp.corpse = { i: 7, m: 280, meat: 3 }; c.saveCheckpoint(); const d = JSON.parse(localStorage.getItem('c1k_save'));
    c.continueGame(); o.saveKeeps = !!s.exp.corpse && s.exp.corpse.i === 7;
    delete d.exp.corpse; localStorage.setItem('c1k_save', JSON.stringify(d)); c.continueGame(); o.oldNone = !s.exp.corpse;
    clean(); return o; });
  const ok = Object.values(r).every(v => v === true);
  return { ok, info: JSON.stringify(r) };
});
await step('csillesín (v29.7)', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {};
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    clean(); c.expStart(); clean(); s.door = 1; s.doorTarget = 1; s.exp.beacon = 6; s.exp.best = Math.max(s.exp.best, 6);
    s.player.x = c.cartX(); s.coins = 1000; let a = c.shelterAction();
    o.cart = !!a && a.k === 'cart' && a.ok && a.label.includes('240 m') && a.label.includes(c.cartCost() + ' Cr');
    s.coins = 0; a = c.shelterAction(); o.poor = !!a && a.k === 'cart' && !a.ok && a.why === 'NINCS ELÉG KREDIT';
    s.coins = 1000; s.exp.beacon = 0; a = c.shelterAction(); o.noBeacon = !a || a.k !== 'cart';
    s.exp.beacon = 6; const cost = c.cartCost(); c.doShelterAction(); clean();
    o.ride = s.exp.i === 6 && s.phase === 'advance' && !!(s.adv && s.adv.beacon && s.adv.beacon.on) && s.coins === 1000 - cost;
    o.px = Math.abs(s.exp.px - 5 * s.width) < 1;
    c.expGo(-1); clean(); for (let k = 0; k < 6 && s.exp.i > 0; k++) { c.expGo(-1); clean(); }
    return o; });
  const ok = Object.values(r).every(v => v === true);
  return { ok, info: JSON.stringify(r) };
});
await step('felfedezések (v29.7): rádiónapló, hegesztett ajtó, tervrajzok, mérföldkő, kártya', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    const stand = (obj, secs) => { s.player.x = obj.x; for (let k = 0; k < secs * 10; k++) { s.player.x = obj.x; c.advUpdate(0.1); } };
    clean(); c.expStart(); clean(); s.exp.logs = []; s.exp.sealed = []; s.exp.miles = []; s.res.bp = {};
    s.exp.i = 2; c.expGo(1); clean(); o.radio = !!(s.adv && s.adv.radio);
    if (o.radio) { stand(s.adv.radio, 1); o.log = s.exp.logs.includes(3) && !!s.card; await wait(1000); o.cardStays = !!s.card && s.phase === 'advance'; }
    c.expGo(1); clean(); o.seal = !!(s.adv && s.adv.seal);
    if (o.seal) { stand(s.adv.seal, 2); o.lockedNoCutter = !s.exp.sealed.includes(4);
      s.res.bp.cutter = 2; stand(s.adv.seal, 2); o.opened = s.exp.sealed.includes(4) && Object.values(s.res.bp).some(v => v === 1); }
    const k = Object.keys(c.BLUEPRINTS).find(q => q !== 'cutter' && s.res.bp[q] === 1) || 'bag'; s.res.bp[k] = 1; s.coins = 99999;
    const pc0 = c.packCap(); s.res.bp.bag = 1; c.furnBuy('bp_bag'); o.built = s.res.bp.bag === 2 && c.packCap() === pc0 + 10;
    s.exp.i = 0; c.expGo(-1); clean(); const m0 = c.barMult(); s.res.bp.plate = 1; c.furnBuy('bp_plate'); o.plate = s.res.bp.plate === 2 && Math.abs(c.barMult() - m0 * 1.25) < 1e-9;
    s.exp.miles = []; s.exp.best = 2; const cr0 = s.coins; c.mileCheck(); o.noMile = s.coins === cr0;
    s.exp.best = 3; c.mileCheck(); o.mile = s.coins === cr0 + 150 && s.exp.miles.includes(100); c.mileCheck(); o.mileOnce = s.coins === cr0 + 150;
    s.card = null; s.exp.i = 2; c.expGo(-1); clean(); await wait(1000); o.homeCard = !!s.card;
    c.saveCheckpoint(); c.continueGame(); o.save = s.exp.logs.includes(3) && s.exp.sealed.includes(4) && s.exp.miles.includes(100) && s.res.bp.bag === 2 && s.res.bp.plate === 2;
    s.res.bp.plate = 0; clean(); return o; });
  const ok = Object.values(r).every(v => v === true);
  return { ok, info: JSON.stringify(r) };
});
await step('végső ellenőrzés javításai (v29.7.1): ébredés-kép, leletek a szakaszhatáron, tervrajz-kártya, rekordok, csille, folytatás, padlós hús, roundRect', async () => {
  const e0 = errors.length;
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    const die = async () => { c.__godOff = true; s.hp = 1; s.shield = 0; c.damagePlayer(1e9); for (let k = 0; k < 120 && (s.devouring || s.dc); k++) await wait(100); c.__godOff = false; };
    const P = CanvasRenderingContext2D.prototype, ft = P.fillText, seen = []; P.fillText = function (t, ...a) { seen.push(String(t)); return ft.call(this, t, ...a); };
    // 1) az ébredés felirata kirajzolódik; 2) a padlón hagyott hús nem kerül a kiürített zsákba; rekordok frissülnek
    clean(); c.expStart(); clean(); s.exp.i = 4; c.expGo(1); clean(); s.res.meat = 6; s.exp.corpse = null;
    s.pickups.push({ kind: 'meat', value: 5, x: s.player.x + 30, y: s.player.y, vx: 0, vy: 0, life: 99 });
    const st0 = JSON.parse(localStorage.getItem('c1k_stats') || '{}'), k0 = s.kills; s.kills += 7;
    await die(); await wait(400);
    o.wakeDrawn = seen.some(t => t.includes('KI HOZOTT KI'));
    o.floorMeat = s.res.meat === 0 && !!s.exp.corpse && s.exp.corpse.meat === 6;
    const st1 = JSON.parse(localStorage.getItem('c1k_stats') || '{}');
    o.records = (st1.totalKills | 0) >= (st0.totalKills | 0) + 7 && (st1.games | 0) === (st0.games | 0) + 1;
    s.kills += 2; c.wakeInBed(); const st2 = JSON.parse(localStorage.getItem('c1k_stats') || '{}');
    o.noDouble = (st2.totalKills | 0) === (st1.totalKills | 0) + 2;
    for (let k = 0; k < 40 && s.wake; k++) await wait(100);
    P.fillText = ft;
    // 3) leletek a szakaszhatáron: a rádió és a hegesztett ajtó megmarad, a saját szakaszát könyveli
    s.exp.corpse = null; s.exp.logs = []; s.exp.sealed = []; s.res.bp = { cutter: 2 };
    clean(); s.player.x = c.shelterGeom().trapX; c.exitShelter(); clean();
    s.exp.i = 2; c.expGo(1); clean(); s.exp.far = 99; c.expStage(1); clean();
    const A1 = s.adv, sealX = A1.seal && A1.seal.x;
    o.sealAt4 = s.exp.i === 4 && !!A1.seal;
    c.scrollWorld(-s.width); c.expStage(1); clean();
    o.carried = s.exp.i === 5 && !!(s.adv && s.adv.seal) && Math.abs(s.adv.seal.x - (sealX - s.width)) < 1;
    if (o.carried) { const Sl = s.adv.seal; for (let k = 0; k < 20; k++) { s.player.x = Sl.x; c.advUpdate(0.1); } o.sealIdx = s.exp.sealed.includes(4) && !s.exp.sealed.includes(5); }
    // 4) csille: átszakadt kapunál vagy élő szörnnyel nem indul
    for (let k = 0; k < 8 && s.exp.i > 0; k++) { c.expGo(-1); clean(); }
    clean(); c.expStart(); clean(); s.exp.beacon = 6; s.exp.best = Math.max(s.exp.best, 6); s.coins = 5000; s.door = 1; s.doorTarget = 1; s.player.x = c.cartX();
    s.doorBroken = true; let a = c.shelterAction(); o.cartBroken = !!a && a.k === 'cart' && !a.ok && a.why === 'A KAPU ÁTSZAKADT';
    s.doorBroken = false; const m = c.spawnEnemy ? c.spawnEnemy('swarmer') : null; if (m) m.x = c.cartX() + 200;
    a = c.shelterAction(); o.cartFoes = !m || (!!a && a.k === 'cart' && !a.ok && a.why === 'ELŐBB TISZTÍTSD MEG');
    clean(); a = c.shelterAction(); o.cartOk = !!a && a.k === 'cart' && a.ok;
    // 5) FOLYTATÁS a jeladónál: a holttest ott van
    c.doShelterAction(); clean(); s.exp.corpse = { i: 6, m: 240, meat: 4 }; c.saveCheckpoint(); c.continueGame(); clean();
    o.contCorpse = s.exp.i === 6 && !!(s.adv && s.adv.corpse);
    // 6) roundRect nélküli WebView: a holttest rajza nem dob hibát
    const rr = P.roundRect; P.roundRect = undefined; await wait(500); P.roundRect = rr;
    for (let k = 0; k < 8 && s.exp.i > 0; k++) { c.expGo(-1); clean(); }
    s.exp.corpse = null; clean(); return o; });
  r.noErr = errors.length === e0; if (!r.noErr) r.err = errors.slice(e0, e0 + 2).join(' | ');
  // 7) a tervrajz-kártya (4 megtalált + sérült húsgenerátor) nem lóg ki a görgetés nélküli katalógusból
  const f = await S(async () => { const c = window.__c1k, s = c.state, wait = ms => new Promise(r => setTimeout(r, ms));
    s.res.bp = { plate: 1, still: 1, bag: 1, cutter: 1 }; const F = s.res.furn; F.rack = 1; F.cab = 1; F.dmg = { mg: 1 }; s.coins = 99999;
    c.openFurn(); await wait(300);
    const box = document.getElementById('modal-items').getBoundingClientRect(), bad = [];
    for (const b of document.querySelectorAll('#modal-items .up-btn')) { const r = b.getBoundingClientRect(), cr = b.closest('.shop-item').getBoundingClientRect();
      if (r.bottom > cr.bottom + 1 || r.bottom > box.bottom + 1 || r.right > cr.right + 1 || r.height < 30) bad.push(b.textContent.trim().slice(0, 20)); }
    const n = document.querySelectorAll('#modal-items .up-btn[data-act="bp"]').length;
    const more = [...document.querySelectorAll('#modal-items .item-stats')].some(e => e.textContent.includes('még 2 vár'));
    return { bad, n, more }; });
  await shot('furn_v2971'); await S(() => { window.__c1k.closeMenu && window.__c1k.closeMenu(); document.getElementById('menu-modal').classList.remove('active'); const s = window.__c1k.state; s.res.furn.dmg = {}; s.paused = false; });
  r.furnFit = f.bad.length === 0 && f.n === 2 && f.more; r.furn = f;
  const ok = ['wakeDrawn', 'floorMeat', 'records', 'noDouble', 'sealAt4', 'carried', 'sealIdx', 'cartBroken', 'cartFoes', 'cartOk', 'contCorpse', 'noErr', 'furnFit'].every(k => r[k] === true);
  return { ok, info: JSON.stringify(r) };
});
await step('hús (v29.8): ívben repül, a padlóra csapódik, ott remeg, csak utána húzódik be', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    clean(); c.expStart(); clean(); s.exp.i = 2; c.expGo(1); clean(); s.res.meat = 0; s.pickups.length = 0;
    s.player.x = 120; const e = c.spawnEnemy('brute'); e.x = s.width * 0.6; e.y = c.clampEnemyY(e, e.y); s.enemies = [];
    for (let k = 0; k < 20 && !s.pickups.some(p => p.kind === 'meat'); k++) c.meatDrop(e);
    const pk = s.pickups.find(p => p.kind === 'meat'); o.spawned = !!pk; if (!pk) return o;
    o.arc = pk.vy < 0;
    await wait(350); o.notYet = s.pickups.includes(pk) && s.res.meat === 0;
    for (let k = 0; k < 30 && !(pk.splat > 0) && s.pickups.includes(pk); k++) await wait(50);
    o.landed = pk.splat > 0 && Math.abs(pk.y - c.laneFootY()) <= 8;
    for (let k = 0; k < 60 && s.pickups.includes(pk); k++) await wait(50);
    o.collected = !s.pickups.includes(pk) && s.res.meat > 0;
    o.draw = typeof c.drawMeat === 'function';
    return o; });
  return { ok: Object.values(r).every(v => v === true), info: JSON.stringify(r) };
});
await step('nincs felbukkanás (v29.8): minden szörny a képen kívül születik, a les a mennyezetről / jobbról jön', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms)), w = s.width;
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    const off = e => e.x - c.hdFront(e) >= w - 0.5;
    clean(); o.allTypes = Object.keys(c.ENEMY_TYPES).filter(k => k !== 'boss').every(k => { const e = c.spawnEnemy(k); const ok = off(e); s.enemies = []; return ok; });
    const bs = c.spawnEnemy('boss'); o.boss = off(bs); clean(); document.getElementById('boss-hud').classList.remove('active');
    c.expStart(); clean(); s.exp.i = 2; c.expGo(1); o.pack = s.enemies.length > 0 && s.enemies.every(off);
    clean(); c.expGo(-1); o.chasers = s.enemies.length > 0 && s.enemies.every(off);
    clean(); s.exp.i = 2; c.expGo(1); clean();
    const A = s.adv; A.ev = [{ k: 'wander', at: 0, n: 3 }]; c.advUpdate(0.01); o.wander = s.enemies.length === 3 && s.enemies.every(off);
    clean(); A.ev = [{ k: 'ambush', n: 6 }]; s.player.x = w * 0.5; s.exp.px = (s.exp.i - 1) * w + w * 0.6; c.advUpdate(0.01);
    o.ambushNoPop = s.enemies.every(e => off(e) || (e.dropZ || 0) > 0) && (s.enemies.length > 0 || A.vents.some(v => !v.done));
    o.ambushTelegraph = A.vents.some(v => !v.done && v.t <= 0.6);
    for (let k = 0; k < 10; k++) c.advUpdate(0.1);
    o.ambushDrops = s.enemies.some(e => (e.dropZ || 0) > 0) && s.enemies.some(off);
    clean(); const i1 = c.shelterIntruder(0); o.intruder = off(i1); clean();
    return o; });
  return { ok: Object.values(r).every(v => v === true), info: JSON.stringify(r) };
});
await step('radar-vonal (v29.8): halvány vonal felül, rekord-jel, piros pontok, nem takar HUD-ot, a menedékben nincs', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    clean(); c.expStart(); clean(); s.exp.best = 7; c.expGo(1); await wait(300);
    let G = c.radarGeom(); o.shown = !!G && G.x1 - G.x0 >= 120;
    o.rec = !!G && G.rec === 280 && s.recM === 280;
    const els = [...document.querySelectorAll('#hud-top .hud-panel, #btn-pause, #boss-hud, #gate-mon, #hud-needs')].filter(el => el.offsetParent && getComputedStyle(el).visibility !== 'hidden' && +getComputedStyle(el).opacity > 0.05);
    o.noOverlap = !!G && els.every(el => { const b = el.getBoundingClientRect(); return b.width < 3 || b.right <= G.x0 - 2 || b.left >= G.x1 + 2 || b.bottom <= G.y - 10 || b.top >= G.y + 18; });
    clean(); for (let k = 0; k < 5; k++) c.spawnEnemy('swarmer'); G = c.radarGeom(); o.dots = G.dots === 5;
    o.draw = typeof c.drawRadar === 'function';
    c.expGo(-1); clean(); s.exp.i = 0; c.expArriveHome(false); clean(); c.enterShelter(); await wait(1200); o.noShelter = c.radarGeom() === null;
    c.exitShelter(); clean();
    return o; });
  return { ok: Object.values(r).every(v => v === true), info: JSON.stringify(r) };
});
await step('szabad haladás (v29.8): élő útszörnyekkel is korlátlanul előre lehet menni, a raj legfeljebb 60', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms)), w = s.width;
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    clean(); c.expStart(); clean(); c.expGo(1); for (const e of s.enemies) { e.speed = 0; e.dmg = 0; }
    s.player.hp = s.player.maxHp = 99999; const px0 = s.exp.px, i0 = s.exp.i;
    for (let k = 0; k < 400; k++) { c.phaseMove(1 / 60, 1, 600); for (const e of s.enemies) { e.speed = 0; e.dmg = 0; } }
    o.walked = s.exp.px > px0 + w * 2 && s.exp.i >= i0 + 2;
    o.liveAdv = s.enemies.some(e => e.hp > 0 && e.adv);
    s.player.x = w - 60; c.phaseMove(1 / 60, 1, 0); o.exitFree = s.player.x > w - 150;
    clean(); for (let j = 0; j < 45; j++) { const e = c.spawnEnemy('swarmer'); e.adv = true; } const n0 = s.enemies.length; s.exp.far = 0; c.expStage(1);
    o.cap = s.enemies.length === n0;
    clean(); for (let j = 0; j < 36; j++) { const e = c.spawnEnemy('swarmer'); e.adv = true; } s.exp.far = 0; c.expStage(1); o.cap60 = s.enemies.filter(e => e.hp > 0).length <= 60 && s.enemies.length > 36;
    clean(); s.exp.far = 0; o.small = (() => { c.expStage(1); return s.enemies.filter(e => e.hp > 0).length > 0; })();
    clean(); s.player.hp = 100; s.player.maxHp = 100;
    return o; });
  return { ok: Object.values(r).every(v => v === true), info: JSON.stringify(r) };
});
await step('boss-fej és ikonok (v29.8): a trófeafej a valódi boss-rajzból, az ikonok saját házistílusban', async () => {
  const r = await S(async () => { const c = window.__c1k, o = {};
    const a = c.bossHeadImg('#ff7a2a', false), b = c.bossHeadImg('#ff7a2a', false), rr = c.bossHeadImg(null, true);
    o.head = !!a && a instanceof HTMLCanvasElement && a.width > 20 && a === b && !!rr && rr !== a;
    o.used = /bossHeadImg\(/.test(c.drawBossHead.toString());
    const OK = new Set(['#f4efe4', '#120a08', '#160d0a', '#3b4652', '#4ade80', '#facc15', '#ef4444', '#e11d48', 'none']);
    const bad = [];
    for (const sy of document.querySelectorAll('#ico-sprite symbol')) {
      const id = sy.id; if (/^i-(sh-|h-|frame)/.test(id)) continue;
      const g = sy.querySelector(':scope > g');
      const house = g && g.getAttribute('stroke') === '#120a08' && !!sy.querySelector('[fill="#f4efe4"],[stroke="#f4efe4"]');
      const cols = [...sy.querySelectorAll('[fill],[stroke]')].flatMap(el => [el.getAttribute('fill'), el.getAttribute('stroke')]).filter(Boolean);
      if (!house || cols.some(x => !OK.has(x.toLowerCase()))) bad.push(id);
    }
    o.icons = bad.length === 0; if (bad.length) o.bad = bad.join(',');
    return o; });
  return { ok: Object.values(r).every(v => v === true), info: JSON.stringify(r) };
});
await step('végső ellenőrzés javításai (v29.8.1): túlhaladt fészek is kiürül, nincs második élő fészek-boss, radar nem a riasztás alatt', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; document.getElementById('boss-hud').classList.remove('active'); };
    clean(); c.expStart(); clean(); s.exp.nests = []; let n = 1; while (!c.isNest(n)) n++;
    s.exp.i = n - 1; c.expGo(1); const boss = s.enemies.find(e => e.isBoss); o.spawned = !!boss;
    s.exp.i = n + 2; // a hős már túlment a fészken
    c.damageEnemy(boss, 1e9, false); await wait(200); o.booked = s.exp.nests.includes(n);
    clean(); s.exp.nests = []; s.exp.i = n - 1; c.expGo(1); const b1 = s.enemies.find(e => e.isBoss);
    let m = n + 1; while (!c.isNest(m)) m++; s.exp.i = m - 1; s.exp.far = 0; c.expStage(1); o.noSecond = s.enemies.filter(e => e.isBoss && e.hp > 0).length === 1;
    clean(); s.exp.nests = []; c.expGo(-1); clean();
    s.exp.i = 2; c.expGo(1); clean(); const ab = document.getElementById('alert-banner'); ab.classList.add('show'); document.getElementById('alert-txt').textContent = 'LEVIATHAN'; await wait(700);
    const G = c.radarGeom(), b = ab.getBoundingClientRect();
    o.radarFree = !!G && (b.width < 3 || b.right <= G.x0 - 2 || b.left >= G.x1 + 2 || b.bottom <= G.y - 10 || b.top >= G.y + 18);
    ab.classList.remove('show'); document.getElementById('alert-txt').textContent = '';
    return o; });
  return { ok: Object.values(r).every(v => v === true), info: JSON.stringify(r) };
});
await step('kattintás a bázisban (v29.9): megállásra semmi, kattintásra odamegy és végrehajtja, visszajelzés csak a kattintásnál', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    clean(); if (c.inShelter()) c.exitShelter(); clean(); c.expStart(); clean(); s.door = 0; s.doorTarget = 0; s.player.x = c.getBarricadeX() + 60; c.enterShelter(); clean();
    await wait(1300); const R = s.res; R.gen.on = false; R.gen.crank = 0; R.fuel = 3; s.tapFx = null;
    s.player.x = c.shelterSpotX('gen'); await wait(1000);
    o.noStandAct = R.gen.crank === 0 && !s.tapFx;
    o.btnHidden = !document.getElementById('btn-act').classList.contains('on');
    const fl = c.laneFootY();
    o.emptyTap = c.shelterTap((c.shelterSpotX('load') + c.shelterSpotX('gen')) / 2, fl - 60) === false && !s.tapFx;
    s.player.x = c.shelterSpotX('load');
    o.tap = c.shelterTap(c.shelterSpotX('gen'), fl - 60) === true && !!s.tapFx && s.tapFx.k === 'gen' && !!s.shelGo;
    for (let k = 0; k < 80 && s.shelGo; k++) await wait(50);
    o.walkedAndActed = Math.abs(s.player.x - c.shelterSpotX('gen')) < 8 && R.gen.crank === 1;
    // valódi koppintás a vásznon: nem lő, hanem odamegy
    s.player.x = c.shelterSpotX('load'); const cv = document.getElementById('gameCanvas'); const b = cv.getBoundingClientRect();
    const X = c.shelterSpotX('drink'), Y = fl - 60, hint0 = s.floatingTexts.length;
    cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: b.left + X * b.width / s.width, clientY: b.top + Y * b.height / s.height, pointerType: 'touch', pointerId: 77, isPrimary: true }));
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', pointerId: 77 }));
    o.realTap = !!s.shelGo && s.shelGo.k === 'drink' && !s.firingManual;
    s.keys.add('KeyD'); await wait(150); s.keys.delete('KeyD'); o.cancel = !s.shelGo;
    c.exitShelter(); clean();
    return o; });
  return { ok: Object.values(r).every(v => v === true), info: JSON.stringify(r) };
});
await step('lámpa (v29.8): a fegyveren / a t3 sisaklámpán ül, a fénykúp onnan indul', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    clean(); c.expStart(); clean(); s.exp.i = 2; c.expGo(1); clean(); s.player.x = 260; s.aimAngle = 0.2; s.fear = 0; s.flickT = 0; s.flashlight = 1;
    const t0 = s.armorTier; s.armorTier = 0; c.applyArmorStats(true); await wait(100);
    let L = c.getLamp(), m = c.muzzlePoint(), g = c.heroGeom();
    o.onGun = Math.hypot(L.x - m.x, L.y - m.y) < 0.5 * g.Hh && L.x < m.x && L.x > g.sx - 4;
    const far = { x: L.x + Math.cos(s.aimAngle) * 300, y: L.y + Math.sin(s.aimAngle) * 300 }; o.cone = c.inFlashlight(far.x, far.y);
    s.armorTier = 3; c.applyArmorStats(true); await wait(100); g = c.heroGeom(); L = c.getLamp();
    const M = g.M; o.hasLamp = !!M.lamp;
    if (M.lamp) { const ex = g.footX + (M.lamp[0] - M.foot[0]) * g.k, ey = g.footY + (M.lamp[1] - M.foot[1]) * g.k; o.helmet = Math.hypot(L.x - ex, L.y - ey) < 3; }
    s.armorTier = t0; c.applyArmorStats(true);
    return o; });
  return { ok: Object.values(r).every(v => v === true) && Object.keys(r).length === 4, info: JSON.stringify(r) };
});
await step('páncélgolyó (v29.12): dühben összegömbölyödik, alig sebezhető, áll, kibomlik', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    clean(); c.expStart(); clean(); s.exp.i = 2; c.expGo(1); clean(); s.player.x = 120;
    const e = c.spawnEnemy('boss'); e.x = s.width * 0.75; s.bfx && (s.bfx.arrive = 0); await wait(200);
    e.hp = e.maxHp * 0.49; await wait(200);
    o.curled = e.enraged && e.curlT > 0;
    const M = c.hdMon('boss'); o.anim = !M || (M.frames.curl && c.enemyAnimHD(e, M)[0] === 'curl');
    const h0 = e.hp; c.damageEnemy(e, 500, false, { vx: 1 }); o.armor = h0 - e.hp > 0 && h0 - e.hp <= 500 * 0.3; // 20% (+ JÓLLAKOTT / trófea-bónusz)
    const x0 = e.x; await wait(600); o.still = Math.abs(e.x - x0) < 0.5;
    await wait(2600); o.open = !(e.curlT > 0) && e.ablT > 0;
    clean(); return o; });
  return { ok: Object.values(r).every(v => v === true) && Object.keys(r).length === 5, info: JSON.stringify(r) };
});
await step('élet a menedékben (v29.13): leengedett fegyver, látható tevékenység, élő környezet, betörésre felkapja', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    clean(); c.expStart(); clean(); s.player.x = c.getBarricadeX() + 40; s.door = 0; s.doorTarget = 0; s.doorBroken = false; s.barricadeHp = s.barricadeMaxHp;
    c.doShelterAction(); await wait(1400); o.inside = c.inShelter();
    await wait(600); o.lowered = c.calmLowered() && s.aimAngle > 0.8;
    s.res.meals = 2; s.player.x = c.shelterSpotX('eat'); c.doShelterAction(); o.act = !!s.heroAct && s.heroAct.k === 'eat';
    await wait(1800); o.actEnd = !s.heroAct;
    o.life = !!s.life && Array.isArray(s.life.rats) && c.lampFlick() >= 0;
    c.shelterIntruder(); await wait(700); o.raised = !c.calmLowered() && Math.abs(s.aimAngle) < 0.6;
    clean(); return o; });
  return { ok: Object.values(r).every(v => v === true) && Object.keys(r).length === 6, info: JSON.stringify(r) };
});
await step('fali kapcsolók (v29.14): kattintásra odamegy és átbillenti – áram, világítás, daráló; mentésben megmarad', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    clean(); c.expStart(); clean(); s.player.x = c.getBarricadeX() + 40; s.door = 0; s.doorTarget = 0; s.doorBroken = false; s.barricadeHp = s.barricadeMaxHp;
    c.doShelterAction(); await wait(1400); s.res.gen.on = false; s.shelLit = false; s.res.fuel = 2; s.res.sw = { mg: 1, light: 1 };
    const tap = async k => { const g = c.swGeom(c.SHEL_SW.find(q => q.k === k)); o['hit_' + k] = c.shelterTap(g.x, g.y); for (let i = 0; i < 80 && s.shelGo; i++) await wait(100); await wait(150); };
    await tap('sw_gen'); o.genOn = s.res.gen.on && c.shelLight() && c.shelterBg() === 'shelter_lit';
    await tap('sw_light'); o.dark = s.res.gen.on && !c.shelLight() && c.shelterBg() === 'shelter_dark';
    s.res.mg.meat = 6; s.res.mg.t = 0; s.res.meals = 0; await tap('sw_mg'); const t0 = s.res.mg.t; await wait(400); o.mgStop = !c.swState('sw_mg') && s.res.mg.t === t0;
    c.saveCheckpoint(); const sv = JSON.parse(localStorage.getItem('c1k_save')); o.saved = sv.res.sw.mg === 0 && sv.res.sw.light === 0;
    await tap('sw_mg'); await tap('sw_light'); await tap('sw_gen'); o.genOff = !s.res.gen.on && !c.shelLight();
    s.res.fuel = 0; await tap('sw_gen'); o.noFuel = !s.res.gen.on;
    return o; });
  const vals = Object.values(r); return { ok: vals.length === 9 && vals.every(v => v === true), info: JSON.stringify(r) };
});
await step('v29.15: munkapad előtér, rövid LEVIATHAN-sáv', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    clean(); c.expStart(); clean(); s.player.x = c.getBarricadeX() + 40; s.door = 0; s.doorTarget = 0; s.doorBroken = false; s.barricadeHp = s.barricadeMaxHp;
    c.doShelterAction(); await wait(1400);
    const R = c.shelterRect(); s.player.x = c.shelterSpotX('bench'); await wait(100); o.occBench = c.benchOcc();
    s.player.x = c.shelterSpotX('gen'); await wait(100); o.noOccGen = !c.benchOcc();
    s.player.x = c.getBarricadeX(); c.exitShelter && c.exitShelter(); await wait(1200); clean();
    s.exp.i = 2; c.expGo(1); await wait(800); clean();
    const e = c.spawnEnemy('boss'); e.x = s.width * 0.7; s.bfx.arrive = 0; e.ablT = 99; await wait(600); c.updateAlert();
    o.alertOn = document.getElementById('alert-txt').textContent === 'LEVIATHAN';
    await wait(4300); c.updateAlert(); o.alertOff = document.getElementById('alert-txt').textContent === '' && document.getElementById('boss-hud').classList.contains('active');
    e.hp = 0; clean(); await wait(300);
    return o; });
  const vals = Object.values(r); return { ok: vals.length === 4 && vals.every(v => v === true), info: JSON.stringify(r) };
});
await step('kezelőpult (v29.16): bent a pajzsok helyett gépkapcsolók; szivattyú tölti a tartályt; betörésnél vissza a harci sáv', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    const vis = sel => { const el = document.querySelector(sel); return !!el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0; };
    const tap = k => { const b = document.querySelector(`#shel-panel .spb[data-k="${k}"]`); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); };
    clean(); c.expStart(); clean(); s.player.x = c.getBarricadeX() + 40; s.door = 0; s.doorTarget = 0; s.doorBroken = false; s.barricadeHp = s.barricadeMaxHp;
    o.outsideShields = vis('#bottom-act') && !vis('#shel-panel');
    c.doShelterAction(); await wait(1400); s.res.gen.on = false; s.shelLit = false; s.res.fuel = 3; s.res.wat = 0; s.res.sw = { mg: 1, light: 1, pump: 0 };
    o.panel = vis('#shel-panel') && !vis('#bottom-act') && !vis('#weapon-strip') && document.querySelectorAll('#shel-panel .spb').length === 4;
    const x0 = s.player.x; tap('sw_gen'); o.gen = s.res.gen.on && c.shelLight() && s.player.x === x0 && !s.shelGo;
    tap('sw_pump'); o.pumpOn = c.swState('sw_pump') && c.pumpRun();
    s.res.pumpT = c.PUMP_T - 0.05; c.pumpTick(0.1); o.pumped = s.res.wat === 1;
    c.syncShelPanel(true); o.label = /1\/\d+ L/.test(document.querySelector('#shel-panel .spb[data-k="sw_pump"] .sps').textContent) && document.querySelector('#shel-panel .spb[data-k="sw_pump"]').classList.contains('run');
    tap('sw_light'); o.light = !c.shelLight(); tap('sw_light');
    tap('sw_mg'); o.mg = !c.swState('sw_mg'); tap('sw_mg');
    c.saveCheckpoint(); const sv = JSON.parse(localStorage.getItem('c1k_save')); o.saved = sv.res.sw.pump === 1;
    c.shelterIntruder(); await wait(300); c.syncShelPanel(); o.breach = !vis('#shel-panel') && vis('#bottom-act');
    clean(); await wait(300); c.syncShelPanel(); o.back = vis('#shel-panel');
    tap('sw_pump'); tap('sw_gen'); o.off = !s.res.gen.on && !c.pumpRun();
    return o; });
  const vals = Object.values(r); return { ok: vals.length === 12 && vals.every(v => v === true), info: JSON.stringify(r) };
});
await step('pálya-elemek (v29.17): nincs fekete doboz – a kiesett szellőző elhalványul és eltűnik, a rajzok hiba nélkül futnak', async () => {
  const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies = []; };
    clean(); c.expStart(); clean(); c.expGo(1); clean(); const w = s.width;
    s.adv = { t: 99, ev: [], vents: [{ x: w * 0.6, t: 0.05, n: 0, done: 0 }], warned: 0, room: { x: w * 0.7, prog: 0, open: false, t: 0 }, radio: { x: w * 0.8, prog: 0, read: 0 }, seal: { x: w * 0.9, prog: 0, open: false } };
    c.advUpdate(0.1); o.dropped = s.adv.vents.length === 1 && s.adv.vents[0].done === 1;
    let err = ''; try { c.drawAdvFx(w, s.height); c.drawRoom(s.adv.room, s.height); s.adv.room.open = true; c.drawRoom(s.adv.room, s.height); c.drawSeal(s.adv.seal, s.height); s.adv.seal.open = true; c.drawSeal(s.adv.seal, s.height); c.drawRadio(s.adv.radio, s.height); c.drawAmmoBox(w / 2, s.height / 2); s.vents = [{ x: w / 2, t: -1, n: 0 }]; c.drawVents(); s.vents = []; } catch (e) { err = String(e); }
    o.draws = err === '' || err;
    for (let k = 0; k < 50 && s.adv && s.adv.vents.length; k++) c.advUpdate(0.1);
    o.gone = !!s.adv && s.adv.vents.length === 0 && c.VENT_FADE <= 5;
    o.decor = c.HD_BACK_DECOR.every(d => d[0] !== 11 && d[0] !== 12) && c.HD_BACK_DECOR.find(d => d[0] === 6)[2] >= 0.12;
    clean(); s.adv = null; return o; });
  const vals = Object.values(r); return { ok: vals.length === 4 && vals.every(v => v === true), info: JSON.stringify(r) };
});
// ---- END STEPS ----

rec('nincs oldalhiba', errors.length === 0, errors.slice(0, 2).join(' | '));
await browser.close(); server.close();
let fail = 0;
for (const r of results) { if (!r.ok) fail++; console.log(`${r.ok ? 'PASS' : 'FAIL'} | ${r.name} | ${r.info}`); }
console.log(fail ? `ÖSSZESÍTÉS: FAIL (${fail} hiba)` : 'ÖSSZESÍTÉS: PASS');
process.exit(fail ? 1 : 0);
