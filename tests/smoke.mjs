// Önálló füstteszt: node tests/smoke.mjs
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
const URL_ = `http://127.0.0.1:${server.address().port}/index.html?debug&notut`; // &notut: a v28 bevezető külön lépésben fut // ?debug -> window.__c1k.state

const sleep = ms => new Promise(r => setTimeout(r, ms));
const profiles = [
  { name: 'telefon-fekvo', opts: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } },
  { name: 'asztali', opts: { viewport: { width: 1366, height: 768 } } },
];
const results = []; // {profile, name, ok, info}
const benign = /service.?worker|sw\.js|ServiceWorker/i;

async function run(browser, prof) {
  const rec = (name, ok, info = '') => results.push({ profile: prof.name, name, ok: !!ok, info: String(info) });
  const step = async (name, fn) => { try { const r = await fn(); if (r !== undefined) rec(name, r.ok, r.info); } catch (e) { rec(name, false, 'kivétel: ' + e.message.split('\n')[0]); } };
  const ctx = await browser.newContext({ ...prof.opts, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' && !benign.test(m.text())) errors.push('console: ' + m.text()); });
  page.on('pageerror', e => { if (!benign.test(e.message)) errors.push('pageerror: ' + e.message); });
  const shot = n => page.screenshot({ path: path.join(SHOT_DIR, `test_${prof.name}_${n}.png`) }).catch(() => {});
  const S = f => page.evaluate(f);
  const touch = prof.opts.hasTouch;

  await step('oldal betöltés + főmenü látható', async () => {
    await page.goto(URL_, { waitUntil: 'load' });
    await page.waitForSelector('#btn-start', { state: 'visible', timeout: 10000 });
    await shot('1_menu');
    return { ok: true };
  });
  await step('hd betöltve (HD.ready <= 6 s, spitter walk frame)', async () => {
    const t0 = Date.now();
    await page.waitForFunction(() => window.__c1k && window.__c1k.HD && window.__c1k.HD.ready === true, null, { timeout: 6000 });
    const fr = await S(() => window.__c1k.HD.frame('monsters', 'spitter', 'walk', 0));
    return { ok: Array.isArray(fr) && fr.length === 5, info: `${Date.now() - t0} ms, frame ${JSON.stringify(fr)}` };
  });
  await step('főmenü háttér: a koncepciókép a #title-bg canvason (nem üres)', async () => {
    await page.waitForFunction(() => document.getElementById('title-bg').classList.contains('on'), null, { timeout: 3000 });
    const r = await S(() => {
      const c = document.getElementById('title-bg'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let sum = 0, n = 0; for (let i = 0; i < d.length; i += 400) { sum += d[i] + d[i + 1] + d[i + 2]; n++; }
      return { w: c.width, h: c.height, avg: sum / n / 3, art: !!document.getElementById('title-art').getBoundingClientRect().width };
    });
    return { ok: r.w > 0 && r.avg > 4 && r.art, info: `${r.w}x${r.h}, átlagfény ${r.avg.toFixed(1)}, #title-art megvan: ${r.art}` };
  });
  await step('v20 bevezető: első indításkor elindul, képet rajzol, a KIHAGYÁS bezárja', async () => {
    await page.waitForFunction(() => window.__c1k.Intro.on, null, { timeout: 4000 });
    await sleep(900);
    const r = await S(() => {
      const c = document.getElementById('intro-cv'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let sum = 0, n = 0; for (let i = 0; i < d.length; i += 400) { sum += d[i] + d[i + 1] + d[i + 2]; n++; }
      return { avg: sum / n / 3, cap: document.querySelector('#intro-cap .ic-main').textContent };
    });
    await shot('1b_intro');
    await page.click('#btn-intro-skip');
    const st = await S(() => ({ on: window.__c1k.Intro.on, seen: localStorage.getItem('c1k_intro_v20'), vis: getComputedStyle(document.getElementById('intro-screen')).display }));
    return { ok: r.avg > 4 && !st.on && st.seen === '1' && st.vis === 'none', info: `átlagfény ${r.avg.toFixed(1)}, felirat "${r.cap}", bezárva: ${!st.on}` };
  });
  await step('v20 főmenü: nagy csempék (≥ 48 px), INTRÓ és APK csempe', async () => {
    const r = await S(() => {
      const t = [...document.querySelectorAll('#mv-main .tile')].filter(b => b.offsetParent).map(b => b.getBoundingClientRect().height);
      const apk = document.getElementById('btn-apk');
      return { n: t.length, min: Math.min(...t), apk: apk && /\.apk$/.test(apk.href), intro: !!document.getElementById('btn-intro') };
    });
    return { ok: r.n >= 6 && r.min >= 48 && r.apk && r.intro, info: `${r.n} csempe, legkisebb ${r.min.toFixed(0)} px` };
  });
  await step('játék indítása (#btn-start)', async () => {
    await page.click('#btn-start');
    await page.waitForFunction(() => window.__c1k && window.__c1k.state.running, null, { timeout: 8000 });
    await S(() => { window.__c1k.state.waveTargetKills = 1e9; }); // v21: a teszt alatt a nap ne érjen véget magától (a napvéget külön lépés vizsgálja)
    return { ok: true };
  });
  await step('hullám + szörnyek megjelennek', async () => {
    await page.waitForFunction(() => window.__c1k.state.enemies.length > 0, null, { timeout: 20000 });
    const n = await S(() => `${window.__c1k.state.enemies.length} szörny, hullám ${window.__c1k.state.wave}`);
    await shot('2_wave');
    return { ok: true, info: n };
  });
  await step('víztükör: HD módban az alsó 8% zöldebb, mint vörös', async () => {
    await S(() => window.__c1k.setQuality('high')); // determinisztikusan HD (a szoftveres headless telefonnézetben az AUTO pixelesre válthat)
    await sleep(800);
    const r = await S(() => {
      const c = document.getElementById('gameBuf'), x = c.getContext('2d');
      const y0 = Math.floor(c.height * 0.92), d = x.getImageData(0, y0, c.width, c.height - y0).data;
      let R = 0, G = 0, n = 0;
      for (let i = 0; i < d.length; i += 16) { R += d[i]; G += d[i + 1]; n++; }
      return { hd: window.__c1k.useHD(), R: R / n, G: G / n, w: c.width, h: c.height };
    });
    await shot('2b_water');
    await S(() => window.__c1k.setQuality('auto'));
    return { ok: r.hd && r.G > r.R, info: `useHD=${r.hd} puffer ${r.w}x${r.h} átlag R=${r.R.toFixed(1)} G=${r.G.toFixed(1)}` };
  });

  await step('felső HUD gombok: >=40x40, nem fednek át, képernyőn belül', async () => {
    const r = await page.evaluate(() => {
      const vw = innerWidth, vh = innerHeight;
      const bs = [...document.querySelectorAll('#hud-top button')].filter(b => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return c.display !== 'none' && c.visibility !== 'hidden' && r.width > 0 && r.height > 0; })
        .map(b => { const r = b.getBoundingClientRect(); return { id: b.id, x: r.left, y: r.top, w: r.width, h: r.height }; });
      const probs = [];
      for (const b of bs) {
        if (b.w < 39.5 || b.h < 39.5) probs.push(`${b.id} ${b.w.toFixed(0)}x${b.h.toFixed(0)}`);
        if (b.x < -0.5 || b.y < -0.5 || b.x + b.w > vw + 0.5 || b.y + b.h > vh + 0.5) probs.push(`${b.id} képernyőn kívül`);
      }
      for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
        const a = bs[i], c = bs[j];
        if (a.x < c.x + c.w - 0.5 && c.x < a.x + a.w - 0.5 && a.y < c.y + c.h - 0.5 && c.y < a.y + a.h - 0.5) probs.push(`${a.id} átfed ${c.id}`);
      }
      return { n: bs.length, probs };
    });
    return { ok: r.n > 0 && r.probs.length === 0, info: `${r.n} gomb` + (r.probs.length ? '; ' + r.probs.join(', ') : '') };
  });

  // v19: betűméret – HUD-értékek >= 13 px telefonon, >= 15 px asztalon; címkék (.hud-label/.lbl/.k) >= 12 px
  const minFont = sel => page.evaluate(sel => {
    const LBL = /(^|\s)(hud-label|lbl|k|ulv)(\s|$)/; const out = [];
    for (const el of document.querySelectorAll(sel)) {
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || !el.getClientRects().length) continue;
      let lab = false; for (let p = el; p && p !== document.body; p = p.parentElement) if (LBL.test(p.className && p.className.baseVal === undefined ? p.className : '') || (p.closest && p.closest('.wtags'))) { lab = true; break; }
      out.push({ t: (el.id ? '#' + el.id : el.className || el.tagName) + ' "' + el.textContent.trim().slice(0, 12) + '"', fs: parseFloat(cs.fontSize), lab });
    }
    return out;
  }, sel);
  await step(`betűméret: HUD >= ${touch ? 13 : 15} px, címkék >= 12 px`, async () => {
    const lim = touch ? 13 : 15;
    const els = await minFont('#hud-top *, #bottom-bar *, #alert-banner *, #combo-box *');
    const bad = els.filter(e => e.fs < (e.lab ? 12 : lim));
    const mn = els.length ? Math.min(...els.filter(e => !e.lab).map(e => e.fs)) : 0;
    return { ok: els.length > 5 && bad.length === 0, info: `${els.length} szöveg, legkisebb érték ${mn} px` + (bad.length ? '; ' + bad.slice(0, 4).map(b => b.t + ' ' + b.fs).join(', ') : '') };
  });
  await step('riasztás: kritikus roncsnál látszik a RONCS sáv', async () => {
    const hp0 = await S(() => window.__c1k.state.barricadeHp);
    await S(() => { window.__c1k.state.barricadeHp = 1; });
    await sleep(300);
    const r = await S(() => { const b = document.getElementById('alert-banner'); return { vis: getComputedStyle(b).display !== 'none' && b.getBoundingClientRect().width > 0, t: b.textContent.trim() }; });
    await shot('2c_alert');
    await page.evaluate(hp => { window.__c1k.state.barricadeHp = hp; }, hp0);
    await sleep(200);
    const off = await S(() => getComputedStyle(document.getElementById('alert-banner')).display === 'none');
    return { ok: r.vis && /RONCS/.test(r.t) && off, info: `"${r.t}", eltűnik javítás után: ${off}` };
  });
  await step('fedélzet: W/S nem mozdít függőlegesen (player.y === deckY), D jobbra visz', async () => {
    const y0 = await S(() => ({ y: window.__c1k.state.player.y, d: window.__c1k.deckY(), x: window.__c1k.state.player.x }));
    await page.keyboard.down('KeyW'); await sleep(500); await page.keyboard.up('KeyW');
    const yW = await S(() => window.__c1k.state.player.y);
    await page.keyboard.down('KeyS'); await sleep(500); await page.keyboard.up('KeyS');
    const yS = await S(() => window.__c1k.state.player.y);
    await S(() => { window.__c1k.state.player.x = 60; });
    await page.keyboard.down('KeyD'); await sleep(400); await page.keyboard.up('KeyD');
    const r = await S(() => ({ x: window.__c1k.state.player.x, d: window.__c1k.deckY() }));
    return { ok: y0.y === y0.d && yW === r.d && yS === r.d && r.x > 60, info: `deckY ${r.d}, y: ${y0.y} / W ${yW} / S ${yS}, x 60->${Math.round(r.x)}` };
  });
  await step('célzás határ: egér jobb felül / jobb alul -> AIM_MIN..AIM_MAX, alul < 0,5 rad', async () => {
    const vp = prof.opts.viewport, lim = await S(() => [window.__c1k.AIM_MIN, window.__c1k.AIM_MAX]);
    const aimAt = async (x, y) => { await page.mouse.move(x, y); await sleep(250); await page.mouse.move(x - 1, y); await sleep(250); return S(() => window.__c1k.state.aimAngle); };
    const up = await aimAt(vp.width - 5, 5), down = await aimAt(vp.width - 5, vp.height - 5);
    const inR = a => a >= lim[0] - 1e-6 && a <= lim[1] + 1e-6;
    return { ok: inR(up) && inR(down) && down < 0.5 && down > up, info: `fent ${up.toFixed(2)}, lent ${down.toFixed(2)} rad, határ [${lim[0].toFixed(2)}, ${lim[1].toFixed(2)}]` };
  });
  await step('felmászás: áttört roncsnál a falhoz érő swarmer 2 s alatt a fedélzetre kerül', async () => {
    const hp0 = await S(() => window.__c1k.state.barricadeHp);
    await S(() => { const c = window.__c1k, s = c.state; s.barricadeHp = 0; const e = c.spawnEnemy('swarmer'); e.x = c.getBarricadeX() + 30; e.hp = e.maxHp = 1e7; e.y = c.floorBotY() - 40; window.__climb = e; });
    await sleep(2000);
    const r = await S(() => { const c = window.__c1k, e = window.__climb; return { on: !!e.onDeck, foot: Math.round(e.y + e.foot), deck: c.deckFootY(), y: Math.round(e.y), dy: c.deckY() }; });
    await shot('2d_climb');
    await page.evaluate(hp => { const s = window.__c1k.state; s.barricadeHp = hp; const e = window.__climb; if (e) e.hp = 0; s.enemies = s.enemies.filter(x => x !== e); }, hp0);
    return { ok: r.on && Math.abs(r.foot - r.deck) <= 2 && r.y <= r.deck, info: `fedélzeten: ${r.on}, talp ${r.foot} (fedélzet ${r.deck}), y ${r.y}, deckY ${r.dy}` };
  });
  await step('hud átfedés: a panelek nem fedik egymást, a gombokat és a TŰZ gombot', async () => {
    const r = await S(() => {
      const vis = el => { const c = getComputedStyle(el), b = el.getBoundingClientRect(); return c.display !== 'none' && c.visibility !== 'hidden' && b.width > 0 && b.height > 0; };
      const box = el => { const b = el.getBoundingClientRect(); return { id: el.id || el.querySelector('.hud-value')?.id || el.className, x: b.left, y: b.top, w: b.width, h: b.height }; };
      const items = [...document.querySelectorAll('#hud-top .hud-panel, #hud-top button, #btn-fire, #alert-banner')].filter(vis).map(box);
      const vw = innerWidth, vh = innerHeight, probs = [];
      for (const a of items) if (a.x < -0.5 || a.y < -0.5 || a.x + a.w > vw + 0.5 || a.y + a.h > vh + 0.5) probs.push(a.id + ' kilóg');
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
        const a = items[i], c = items[j];
        if (a.x < c.x + c.w - 0.5 && c.x < a.x + a.w - 0.5 && a.y < c.y + c.h - 0.5 && c.y < a.y + a.h - 0.5) probs.push(`${a.id} × ${c.id}`);
      }
      return { n: items.length, probs };
    });
    return { ok: r.n > 4 && r.probs.length === 0, info: `${r.n} elem` + (r.probs.length ? '; ' + r.probs.slice(0, 4).join(', ') : '') };
  });

  await step('tüzelés: ölés/kredit/pontszám nő vagy szörny HP csökken', async () => {
    const before = await S(() => { const s = window.__c1k.state; return { k: s.kills, c: s.totalEarned, sc: s.score, hp: s.enemies.reduce((a, e) => a + e.hp, 0), proj: 0 }; });
    let maxProj = 0;
    if (touch) { // jobb oldali érintés = tűz; a gombot is nyomva tartjuk
      const vp = prof.opts.viewport;
      await page.evaluate(() => document.getElementById('btn-fire').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7, pointerType: 'touch' })));
    }
    await page.keyboard.down('Space');
    let ok = false, after;
    for (let i = 0; i < 40 && !ok; i++) {
      await sleep(500);
      after = await S(() => { const s = window.__c1k.state; return { k: s.kills, c: s.totalEarned, sc: s.score, hp: s.enemies.reduce((a, e) => a + e.hp, 0), n: s.enemies.length, proj: s.projectiles.length }; });
      maxProj = Math.max(maxProj, after.proj);
      ok = after.k > before.k || after.c > before.c || after.sc > before.sc || after.hp < before.hp - 0.01 && after.n >= 0 && (after.k > before.k || after.hp < before.hp);
    }
    await shot('3_fire');
    await page.keyboard.up('Space');
    if (touch) await page.evaluate(() => document.getElementById('btn-fire').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7, pointerType: 'touch' })));
    return { ok, info: `ölés ${before.k}->${after.k}, pont ${before.sc}->${after.sc}, kredit(összes) ${before.c}->${after.c}, lövedék max ${maxProj}` };
  });

  await step('régi mentés: turretLevel 3, slots nélkül -> slots[0] = Géppuska 3. szint', async () => {
    const r = await S(() => { const o = window.__c1k.migrateTurrets({ turretLevel: 3 }); return { t: o.slots[0].type, l: o.slots[0].lvl, n: o.slots.length, rest: o.slots.slice(1).every(x => !x.type) }; });
    return { ok: r.t === 'mg' && r.l === 3 && r.n === 4 && r.rest, info: `slots[0] = ${r.t} ${r.l}, ${r.n} hely` };
  });
  await step('torony vásárlás: tesla az 1. helyre + fejlesztés -> 2. szint, pontosan 320 + 520 Cr', async () => {
    const r = await S(() => { const c = window.__c1k, s = c.state; c.sellSlot(1); s.coins = 5000; const a = c.buySlot(1, 'tesla'), b = c.upgradeSlot(1); return { a, b, lvl: s.slots[1].lvl, spent: 5000 - s.coins }; });
    return { ok: r.a && r.b && r.lvl === 2 && r.spent === 840, info: `vásárlás ${r.a}, fejlesztés ${r.b}, szint ${r.lvl}, költés ${r.spent} Cr` };
  });
  await step('torony lő: 4 típus a 4 helyen, 5 swarmer HP-ja 3 s alatt csökken', async () => {
    const before = await S(() => { const c = window.__c1k, s = c.state; for (let i = 0; i < 4; i++) c.sellSlot(i); s.coins = 99999; ['mg', 'laser', 'tesla', 'flame'].forEach((t, i) => c.buySlot(i, t)); s.autoFire = false;
      for (const e of s.enemies) e.hp = 0; window.__tw = []; for (let i = 0; i < 5; i++) { const e = c.spawnEnemy('swarmer'); e.x = c.getBarricadeX() + 60 + i * 40; e.hp = e.maxHp = 5000; e.speed = 0; window.__tw.push(e); }
      return window.__tw.reduce((a, e) => a + e.hp, 0); });
    await sleep(3000);
    const r = await S(() => ({ hp: window.__tw.reduce((a, e) => a + Math.max(0, e.hp), 0), types: window.__c1k.state.slots.map(x => x.type).join(',') }));
    await shot('4b_turrets');
    await S(() => { const c = window.__c1k, s = c.state; for (const e of window.__tw) e.hp = 0; for (let i = 0; i < 4; i++) c.sellSlot(i); s.autoFire = true; });
    return { ok: r.hp < before - 1, info: `HP ${before} -> ${Math.round(r.hp)}, helyek: ${r.types}` };
  });
  await step('bolt fül: #tab-build kattintásra 4 helykártya', async () => {
    await page.click('#btn-open-shop');
    await page.waitForSelector('#menu-modal.active', { timeout: 3000 });
    await page.click('#tab-build');
    await sleep(200);
    const n = await S(() => document.querySelectorAll('#modal-items .slot-card').length);
    await shot('4c_build');
    await page.click('.tab-btn[data-tab="weapons"]');
    await page.click('#btn-back-game');
    await page.waitForFunction(() => !document.getElementById('menu-modal').classList.contains('active'), null, { timeout: 3000 });
    return { ok: n === 4, info: `${n} helykártya` };
  });
  await step('csapda lerakás: tüske a padlóra -> true, pontosan 120 Cr', async () => {
    const r = await S(() => { const c = window.__c1k, s = c.state; s.traps = []; s.unlockedTraps.add('spike'); s.coins = 1000;
      const mid = (s.height * 0.2 + c.floorBotY()) / 2, ok = c.placeTrap('spike', c.getBarricadeX() + 100, mid); return { ok, spent: 1000 - s.coins, n: s.traps.length }; });
    return { ok: r.ok && r.spent === 120 && r.n === 1, info: `lerakva ${r.ok}, költés ${r.spent} Cr, ${r.n} csapda` };
  });
  await step('csapda limit: a 7. lerakás false', async () => {
    const r = await S(() => { const c = window.__c1k, s = c.state; s.coins = 5000; const bx = c.getBarricadeX(), y0 = s.height * 0.2 + 40, y1 = c.floorBotY() - 30, res = [];
      const spots = [[bx + 35, y0], [bx + 145, y1], [bx + 190, y0], [bx + 235, y1], [bx + 280, y1], [bx + 325, y0]]; // egysávos: csak x számít
      for (const [x, y] of spots) res.push(c.placeTrap('spike', x, y)); return { res, n: s.traps.length }; });
    return { ok: r.n === 6 && r.res.slice(0, 5).every(Boolean) && r.res[5] === false, info: `eredmények ${r.res.join(',')}, ${r.n} csapda` };
  });
  await step('csapda tiltott hely: x = 10 és a roncs mögé -> false', async () => {
    const r = await S(() => { const c = window.__c1k, s = c.state; s.traps = []; s.coins = 5000; const mid = (s.height * 0.2 + c.floorBotY()) / 2;
      return { a: c.placeTrap('spike', 10, mid), b: c.placeTrap('spike', c.getBarricadeX() - 20, mid), c: c.placeTrap('spike', s.width * 0.9, mid), n: s.traps.length }; });
    return { ok: !r.a && !r.b && !r.c && r.n === 0, info: `x=10: ${r.a}, roncs mögött: ${r.b}, túl messze: ${r.c}` };
  });
  await step('kerítés megállít: a swarmer a kerítésnél áll, a kerítés életereje csökken', async () => {
    await S(() => { const c = window.__c1k, s = c.state; s.autoFire = false; for (const e of s.enemies) e.hp = 0; s.enemies = []; s.traps = []; s.unlockedTraps.add('fence'); s.coins = 5000;
      const mid = Math.round((s.height * 0.2 + c.floorBotY()) / 2); c.placeTrap('fence', c.getBarricadeX() + 200, mid);
      const f = s.traps[0], e = c.spawnEnemy('swarmer'); e.x = f.x + 90; e.y = f.y - e.foot; e.vy = 0; e.hp = e.maxHp = 1e6; e.attackCooldown = 0.2; window.__fe = e; });
    await sleep(3500); // a zaj-alapú tempó miatt lövés nélkül lassabban ér oda
    const r = await S(() => { const s = window.__c1k.state, f = s.traps[0], e = window.__fe; return { ex: Math.round(e.x - e.hw), fx: f ? f.x : null, hp: f ? f.hp : 0, max: f ? f.maxHp : 0 }; });
    await shot('4d_fence');
    await S(() => { const s = window.__c1k.state; if (window.__fe) window.__fe.hp = 0; s.traps = []; });
    return { ok: r.fx != null && r.ex <= r.fx + 30 && r.hp < r.max, info: `szörny eleje ${r.ex}, kerítés x ${r.fx}, kerítés HP ${r.hp}/${r.max}` };
  });
  await step('akna: a rálépő swarmer meghal, az akna eltűnik', async () => {
    await S(() => { const c = window.__c1k, s = c.state; s.enemies = []; s.traps = []; s.unlockedTraps.add('mine'); s.coins = 5000;
      const mid = Math.round((s.height * 0.2 + c.floorBotY()) / 2); c.placeTrap('mine', c.getBarricadeX() + 220, mid);
      const m = s.traps[0], e = c.spawnEnemy('swarmer'); e.x = m.x + 4; e.y = m.y - e.foot; e.vy = 0; window.__me = e; });
    await sleep(600);
    const r = await S(() => ({ hp: window.__me.hp, n: window.__c1k.state.traps.length }));
    await S(() => { window.__c1k.state.autoFire = true; });
    return { ok: r.hp <= 0 && r.n === 0, info: `swarmer HP ${Math.round(r.hp)}, maradt akna: ${r.n}` };
  });
  await step('v20 főellenség-csend: a kisebbek visszahúzódnak és várnak, nincs új szörny; 60 mp után vagy a boss halálakor rohamoznak', async () => {
    await S(() => { const c = window.__c1k, s = c.state; s.autoFire = false; for (const e of s.enemies) e.hp = 0; s.enemies = []; s.traps = []; s.barricadeHp = s.barricadeMaxHp;
      window.__mins = []; for (let i = 0; i < 4; i++) { const e = c.spawnEnemy('swarmer'); e.x = s.width * 0.55 + i * 40; e.hp = e.maxHp = 1e6; window.__mins.push(e); }
      const b = c.spawnEnemy('boss'); b.x = s.width - 60; b.hp = b.maxHp = 1e7; window.__boss = b; });
    await sleep(300);
    const x1 = await S(() => window.__mins.map(e => e.x));
    await sleep(1500);
    const r = await S(() => { const s = window.__c1k.state; return { hush: !!s.hush, held: window.__mins.every(e => e.held), x: window.__mins.map(e => e.x), n: s.enemies.length }; });
    const still = r.x.every((x, i) => x >= x1[i] - 6); // balra (a roncs felé) nem léptek: séta 1,5 s alatt ≥ 90 px lenne; a tornyok/robbanások csak jobbra lökik
    const back = r.x.some((x, i) => x > x1[i] + 20); // visszahúzódnak a jobb szélre (nem állnak beragadva)
    // időkorlát: 60 mp után a raj akkor is támad, és a csend nem indul újra ugyanarra a bossra
    const rt = await S(() => { const s = window.__c1k.state; s.hushT = s.time - 61; return new Promise(res => setTimeout(() => res({ hush: !!s.hush, fr: window.__mins.every(e => e.frenzy > 0 && !e.held) }), 400)); });
    await S(() => { window.__boss.hp = 0; });
    await sleep(400);
    const r2 = await S(() => ({ hush: !!window.__c1k.state.hush, fr: window.__mins.every(e => e.frenzy > 0) }));
    await S(() => { const s = window.__c1k.state; for (const e of s.enemies) e.hp = 0; s.autoFire = true; });
    return { ok: r.hush && r.held && still && back && r.n === 5 && !rt.hush && rt.fr && !r2.hush && r2.fr, info: `csend: ${r.hush}, dermedt: ${r.held && still}, visszahúzódtak: ${back}, 60 mp után támadnak: ${!rt.hush && rt.fr}, szörnyek: ${r.n}, a boss halála után roham: ${r2.fr}` };
  });
  await step('v20 rakéta-sorozatvető: töltődik, R/gomb indítja, a raktér kinyílik, a rakéták becsapódnak, újratöltés', async () => {
    const b0 = await S(() => { const r = document.getElementById('btn-salvo').getBoundingClientRect(); return { w: r.width, h: r.height, vis: getComputedStyle(document.getElementById('btn-salvo')).display !== 'none' }; });
    const early = await S(() => { const c = window.__c1k, S0 = c.salvoState(); S0.cd = 10; return c.fireSalvo(); });
    await S(() => { const c = window.__c1k, s = c.state; s.autoFire = false; for (const e of s.enemies) e.hp = 0; s.enemies = [];
      window.__sv = []; for (let i = 0; i < 6; i++) { const e = c.spawnEnemy('brute'); e.x = s.width * 0.6 + i * 40; e.hp = e.maxHp = 5000; e.speed = 0; window.__sv.push(e); }
      c.salvoState().cd = 0; });
    await page.keyboard.press('KeyR');
    await sleep(900);
    const ph = await S(() => window.__c1k.salvoState().phase);
    await shot('4e_salvo');
    await sleep(3200);
    const r = await S(() => { const S0 = window.__c1k.salvoState(); return { hurt: window.__sv.filter(e => e.hp < 5000).length, cd: S0.cd, phase: S0.phase, left: S0.ms.length }; });
    await S(() => { const s = window.__c1k.state; for (const e of s.enemies) e.hp = 0; s.autoFire = true; });
    return { ok: b0.vis && b0.w >= 44 && b0.h >= 44 && !early && !!ph && r.hurt >= 4 && r.cd > 0 && r.left === 0, info: `gomb ${Math.round(b0.w)}x${Math.round(b0.h)}, töltés közben nem indul: ${!early}, fázis: ${ph}, sebzett: ${r.hurt}/6, újratöltés: ${r.cd.toFixed(1)} s, vége: ${r.phase}` };
  });
  await step('építési mód szünetben: P -> buildMode null, timeScale 1', async () => {
    const on = await S(() => { const c = window.__c1k, s = c.state; s.unlockedTraps.add('spike'); return c.enterBuild('spike') && s.timeScale < 0.5; });
    await page.keyboard.press('KeyP'); await sleep(300);
    const r = await S(() => ({ b: window.__c1k.state.buildMode, ts: window.__c1k.state.timeScale, p: window.__c1k.state.paused }));
    await page.keyboard.press('KeyP'); await sleep(200);
    return { ok: on && r.b === null && r.ts === 1 && r.p, info: `bekapcsolt: ${on}, szünetben buildMode=${JSON.stringify(r.b)}, timeScale=${r.ts}` };
  });
  await step('ÉPÍT gomb: látható, >= 44x44, nem fedi a TŰZ gombot és a HUD-ot', async () => {
    const r = await S(() => {
      const box = el => { const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
      const vis = el => el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0;
      const bb = document.getElementById('btn-build'); if (!vis(bb)) return { vis: false };
      const B = box(bb), hit = [];
      for (const el of document.querySelectorAll('#btn-fire, #left-action-pad .pad-btn, #bottom-bar, #hud-top .hud-panel, #hud-top button, #alert-banner')) {
        if (!vis(el)) continue; const o = box(el);
        if (B.x < o.r && B.r > o.x && B.y < o.b && B.b > o.y) hit.push(el.id || el.className);
      }
      return { vis: true, w: Math.round(B.w), h: Math.round(B.h), hit, inView: B.r <= innerWidth && B.b <= innerHeight };
    });
    return { ok: r.vis && r.w >= 44 && r.h >= 44 && r.inView && !r.hit.length, info: r.vis ? `${r.w}x${r.h}` + (r.hit.length ? ', átfedés: ' + r.hit.join(',') : '') : 'nem látható' };
  });
  await step('bolt megnyitás/zárás (#btn-open-shop / #btn-back-game)', async () => {
    await page.click('#btn-open-shop');
    await page.waitForSelector('#menu-modal.active', { timeout: 3000 });
    const paused = await S(() => window.__c1k.state.paused);
    await shot('4_shop');
    const els = await minFont('#menu-modal *');
    const bad = els.filter(e => e.fs < (e.lab ? 12 : 13));
    rec('betűméret: bolt >= 13 px, címkék >= 12 px', els.length > 10 && bad.length === 0, `${els.length} szöveg` + (bad.length ? '; ' + bad.slice(0, 4).map(b => b.t + ' ' + b.fs).join(', ') : ''));
    await page.click('#btn-back-game');
    await page.waitForFunction(() => !document.getElementById('menu-modal').classList.contains('active') && !window.__c1k.state.paused, null, { timeout: 3000 });
    // ESC is
    await page.keyboard.press('Escape'); await page.waitForSelector('#menu-modal.active', { timeout: 3000 });
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.getElementById('menu-modal').classList.contains('active'), null, { timeout: 3000 });
    return { ok: paused, info: paused ? 'játék szünetel a boltban' : 'a bolt nem állította meg a játékot' };
  });

  await step('bolt (v22.2): gyorssáv + nyomva tartott fejlesztés + egykezes mód', async () => {
    await S(() => { window.__c1k.state.coins += 50000; });
    await page.click('#btn-open-shop'); await page.waitForSelector('#menu-modal.active', { timeout: 3000 });
    const lv = () => S(() => { const s = window.__c1k.state, u = s.wUp[s.currentWeaponId] || {}; return (u.r || 0) + (u.d || 0) + (u.h || 0) + (u.c || 0) + (u.o || 0); });
    const l0 = await lv();
    const bx = await page.locator('#shop-bar [data-hk="barup"]').boundingBox();
    await page.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await page.mouse.down(); await page.waitForTimeout(1500); await page.mouse.up();
    const l1 = await lv();
    await page.click('#btn-onehand'); const oh = await S(() => document.getElementById('menu-modal').classList.contains('onehand'));
    await shot('4b_shop_onehand');
    await page.click('#btn-onehand'); await page.click('#btn-onehand');
    const off = await S(() => !document.getElementById('menu-modal').classList.contains('onehand'));
    await page.click('#btn-back-game');
    await page.waitForFunction(() => !document.getElementById('menu-modal').classList.contains('active'), null, { timeout: 3000 });
    return { ok: l1 - l0 >= 3 && oh && off, info: `nyomva 1,5 s: +${l1 - l0} szint, egykezes ${oh}, ki ${off}` };
  });

  await step('szünet / folytatás (#btn-pause / #btn-resume)', async () => {
    await page.click('#btn-pause');
    await page.waitForSelector('#btn-resume', { state: 'visible', timeout: 3000 });
    const p1 = await S(() => window.__c1k.state.paused);
    const pos = () => S(() => window.__c1k.state.enemies.map(e => e.x.toFixed(2)).join(','));
    const t0 = await pos(); await sleep(800);
    const t1 = await pos();
    await shot('5_pause');
    await page.click('#btn-resume');
    await page.waitForFunction(() => !window.__c1k.state.paused, null, { timeout: 3000 });
    await page.keyboard.press('KeyP'); await page.waitForFunction(() => window.__c1k.state.paused, null, { timeout: 3000 });
    await page.keyboard.press('KeyP'); await page.waitForFunction(() => !window.__c1k.state.paused, null, { timeout: 3000 });
    return { ok: p1 && t1 === t0, info: t1 === t0 ? 'szörnyek állnak szünetben' : 'szörnyek mozognak szünet alatt' };
  });

  await step('low mód: 3 s játék hiba nélkül, useHD() hamis', async () => {
    const e0 = errors.length;
    await S(() => window.__c1k.setQuality('low'));
    await sleep(3000);
    const r = await S(() => ({ hd: window.__c1k.useHD(), run: window.__c1k.state.running, w: document.getElementById('gameBuf').width }));
    await shot('5b_low');
    await S(() => window.__c1k.setQuality('auto'));
    await page.waitForFunction(() => window.__c1k.useHD(), null, { timeout: 3000 }).catch(() => {});
    const errs = errors.slice(e0);
    return { ok: !r.hd && r.run && errs.length === 0, info: `useHD=${r.hd}, puffer szél. ${r.w}` + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });

  await step('hibakereső (F3) + stresszteszt + FPS', async () => {
    await page.keyboard.press('F3');
    await page.waitForSelector('#diag-box.show', { timeout: 3000 });
    const n0 = await S(() => window.__c1k.state.enemies.length);
    await page.click('#dg-stress');
    await sleep(500);
    const n1 = await S(() => window.__c1k.state.enemies.length);
    const fps = [];
    for (let i = 0; i < 6; i++) { await sleep(700); const t = await page.textContent('#fps-meter'); const m = /(\d+)\s*FPS/.exec(t); if (m) fps.push(+m[1]); }
    await shot('6_stress');
    const avg = fps.length ? Math.round(fps.reduce((a, b) => a + b, 0) / fps.length) : 0;
    const min = fps.length ? Math.min(...fps) : 0;
    rec('stresszteszt: szörnyek száma nő', n1 > n0, `${n0}->${n1}`);
    rec('FPS stressz alatt >= 10 (headless, szoftveres)', avg >= 10, `átlag ${avg}, min ${min} (minták: ${fps.join(',')})`);
    if (!touch) { // a stresszteszt UTÁN (az AUTO minőség beállta után) mért FPS, a nyitott hibakereső nélkül
      await page.click('#dg-close');
      await sleep(1500);
      const f2 = [];
      for (let i = 0; i < 6; i++) { await sleep(700); const t = await page.textContent('#fps-meter'); const m = /(\d+)\s*FPS/.exec(t); if (m) f2.push(+m[1]); }
      const a2 = f2.length ? Math.round(f2.reduce((a, b) => a + b, 0) / f2.length) : 0;
      const hd = await S(() => window.__c1k.useHD()), res = await S(() => window.__c1k.hdRes()), n = await S(() => window.__c1k.state.enemies.length);
      rec('asztali stressz-FPS >= 50 HD módban', hd && a2 >= 50, `useHD=${hd} (belső felbontás ${Math.round(res * 100)}%), ${n} szörny, átlag ${a2}, min ${Math.min(...f2)} (minták: ${f2.join(',')})`);
      await page.keyboard.press('F3'); await page.waitForSelector('#diag-box.show', { timeout: 3000 });
    }
    const log = await page.evaluate(() => [...document.querySelectorAll('#dg-log .dg-row b')].map(b => b.textContent.trim()));
    const bad = log.filter(c => /^E[1-6]\d\d$/.test(c));
    rec('nincs E100-E600 hibakód a naplóban', bad.length === 0, bad.length ? bad.join(',') : 'napló tiszta' + (log.length ? ` (${log.join(',')})` : ''));
  });

  await step('minden szörny: HD képkocka, spawn, 1 s futás, megölés -> gibek, hiba nélkül', async () => {
    const e0 = errors.length;
    await S(() => { const b = document.getElementById('dg-close'); if (document.getElementById('diag-box').classList.contains('show')) b.click(); });
    await S(() => window.__c1k.setQuality('high'));
    await sleep(300);
    const r0 = await S(() => {
      const c = window.__c1k, s = c.state, keys = Object.keys(c.ENEMY_TYPES);
      const miss = keys.filter(k => !c.HD.frame('monsters', k, 'walk', 0));
      s.enemies.length = 0;
      keys.forEach((k, i) => { const e = c.spawnEnemy(k); e.x = s.width * 0.45 + (i % 7) * s.width * 0.07; e.y = Math.max(e.y, s.height * 0.45); });
      return { keys: keys.length, miss, n: s.enemies.length };
    });
    await sleep(1000);
    await shot('5c_monsters');
    const r1 = await S(() => {
      const c = window.__c1k, s = c.state, g0 = s.gibs.length + s.corpses.length, k0 = s.kills, live = s.enemies.filter(e => e.hp > 0);
      for (const e of live) c.damageEnemy(e, 1e6, false);
      return { g0, k0, live: live.length, g1: s.gibs.length + s.corpses.length, k1: s.kills };
    });
    await sleep(500);
    const bad = await S(() => window.__c1k.Dbg.log.filter(x => x.code[0] === 'E').map(x => x.code + ' ' + x.msg));
    const errs = errors.slice(e0);
    return { ok: r0.miss.length === 0 && r0.n >= r0.keys && r1.g1 > r1.g0 && r1.live > 0 && r1.k1 - r1.k0 >= r1.live && errs.length === 0 && bad.length === 0,
      info: `${r0.keys} típus, hiányzó frame: ${r0.miss.join(',') || '-'}, ölés +${r1.k1 - r1.k0}/${r1.live} élő, gib/tetem ${r1.g0}->${r1.g1}` + (errs.length ? '; ' + errs[0].slice(0, 160) : '') + (bad.length ? '; ' + bad[0] : '') };
  });
  await step('darabolás: swarmer + spitter dismember HD sprite-tal hiba nélkül', async () => {
    const e0 = errors.length;
    const r = await S(() => {
      const c = window.__c1k, out = [];
      for (const k of ['swarmer', 'spitter']) {
        const e = c.spawnEnemy(k), sp = c.hdDeathSprite(k);
        let ok = 0; for (let i = 0; i < 12; i++) if (c.dismember(e, sp, 1, '#8a0010')) ok++;
        out.push(`${k}: ${sp.width}x${sp.height}, ${sp._chunks.length} darab, ${ok} lefejezés/hasadás`);
        c.damageEnemy(e, 1e6, false);
      }
      return out.join('; ');
    });
    await sleep(600);
    await S(() => window.__c1k.setQuality('auto'));
    const errs = errors.slice(e0);
    return { ok: errs.length === 0, info: r + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });

  await step('torkolat: a pulse_rifle első lövedéke <= 12 px-re indul a muzzlePoint()-tól (HD)', async () => {
    await S(() => window.__c1k.setQuality('high'));
    await sleep(300);
    const r = await S(() => {
      const c = window.__c1k, s = c.state;
      s.enemies.length = 0; s.projectiles.length = 0;
      if (!s.unlockedWeapons.includes('pulse_rifle')) s.unlockedWeapons.push('pulse_rifle');
      c.selectWeapon('pulse_rifle'); s.fireCooldown = 0; s.weaponHeat = 0; s.aimAngle = -0.2;
      const m = c.muzzlePoint(); const n0 = s.projectiles.length; c.fireWeapon();
      const p = s.projectiles[n0]; if (!p) return { ok: false, info: 'nincs új lövedék' };
      const d = Math.hypot(p.x - m.x, p.y - m.y);
      return { ok: d <= 12 && c.useHD(), info: `távolság ${d.toFixed(1)} px, torkolat (${m.x.toFixed(0)},${m.y.toFixed(0)}), hős (${s.player.x.toFixed(0)},${s.player.y.toFixed(0)}), useHD=${c.useHD()}` };
    });
    return r;
  });
  await step('minden fegyver: 26 fegyver kiválasztása + lövés hiba nélkül, mind van HD képe', async () => {
    const e0 = errors.length;
    const r = await S(() => {
      const c = window.__c1k, s = c.state, miss = [], fired = [];
      s.unlockedWeapons = c.WEAPONS.map(w => w.id);
      for (const w of c.WEAPONS) {
        if (!c.HD.frame('weapons', w.id, 'main', 0)) miss.push(w.id);
        c.selectWeapon(w.id); s.fireCooldown = 0; s.weaponHeat = 0;
        const n0 = s.projectiles.length; c.fireWeapon(); c.drawPlayer();
        if (s.projectiles.length > n0 || s.muzzleFlash > 0) fired.push(w.id);
      }
      return { n: c.WEAPONS.length, miss, fired: fired.length };
    });
    await sleep(500);
    await shot('7_weapons');
    const errs = errors.slice(e0);
    return { ok: r.n >= 26 && r.miss.length === 0 && r.fired === r.n && errs.length === 0, info: `${r.n} fegyver, lőtt ${r.fired}, hiányzó HD kép: ${r.miss.join(',') || '-'}` + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });
  await step('páncélok: 0–7. armorTier -> drawPlayer hiba nélkül (HD)', async () => {
    const e0 = errors.length;
    const r = await S(() => {
      const c = window.__c1k, s = c.state, t0 = s.armorTier, out = [];
      for (let t = 0; t <= 7; t++) { s.armorTier = t; c.drawPlayer(); out.push(t + ':' + c.heroAnim().anim); }
      s.armorTier = t0; return out.join(' ');
    });
    await S(() => window.__c1k.setQuality('auto'));
    const errs = errors.slice(e0);
    return { ok: errs.length === 0, info: r + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });
  await step('átméretezés: 844x390 -> 1366x768 után player.y === deckY, a roncs alja === floorBotY', async () => {
    if (touch) return; // mobil emulációban a Playwright nem méretez ablakot; az asztali profil mindkét méretet lefedi
    const vp = prof.opts.viewport, out = [];
    for (const v of [{ width: 844, height: 390 }, { width: 1366, height: 768 }]) {
      await page.setViewportSize(v); await sleep(600);
      out.push(await S(() => { const c = window.__c1k; return { y: c.state.player.y, d: c.deckY(), wb: c.wreckRect().bottom, fb: c.floorBotY(), h: c.state.height }; }));
    }
    await page.setViewportSize(vp); await sleep(400);
    const ok = out.every(o => o.y === o.d && o.wb === o.fb) && out[0].d !== out[1].d;
    return { ok, info: out.map(o => `h${o.h}: y ${o.y}/deck ${o.d}, roncs alja ${o.wb}/${o.fb}`).join('; ') };
  });
  await step('biomok (v22.5): 7 helyszín 10 naponként, körben + romlás; háttér újraépül, nincs hiba', async () => {
    const r = await page.evaluate(async () => {
      const c = window.__c1k, keys = new Set(), errs0 = c.state.errors ? c.state.errors.length : 0;
      const map = [1, 10, 11, 21, 61, 70, 71, 141].map(d => { const b = c.biomeOf(d); return b.i + '.' + b.cyc; }).join(' ');
      for (let i = 0; i < c.BIOMES.length; i++) for (const cy of [0, 1]) { c.setBiome(i, cy); await new Promise(r => setTimeout(r, 120)); if (c.hdBg) keys.add(c.hdBg.key); }
      c.setBiome(0, 0); await new Promise(r => setTimeout(r, 150));
      return { map, n: c.BIOMES.length, keys: keys.size, err: (c.state.errors ? c.state.errors.length : 0) - errs0 };
    });
    return { ok: r.n === 7 && r.map === '0.0 0.0 1.0 2.0 6.0 6.0 0.1 0.2' && r.err <= 0, info: JSON.stringify(r) };
  });
  await step('kiruccanás (v29): napvég → rámpa → menedék-kapu → nyit → 40 m (szakasz-raj) → vissza → kapu bezár', async () => {
    const st = () => S(() => { const s = window.__c1k.state; return { ph: s.phase, i: s.exp ? s.exp.i : -1, x: s.player.x, door: s.door || 0, hud: document.getElementById('hud-wave-txt').textContent }; });
    const until = async (cond, ms) => { const t0 = Date.now(); let o; while (Date.now() - t0 < ms) { o = await st(); if (cond(o)) return o; await sleep(150); } return o; };
    await S(() => window.__c1k.endDay());
    const home = await until(o => o.ph === 'home', 12000);
    const slider = await S(() => getComputedStyle(document.getElementById('gate-slider')).display !== 'none');
    await S(() => window.__c1k.leverPull());
    const open = await until(o => o.door > 0.95, 6000);
    await S(() => { const c = window.__c1k; c.__advK = setInterval(() => { for (const e of c.state.enemies) if (e.hp > 0) c.damageEnemy(e, 1e9, false); }, 150); c.state.keys.add('KeyD'); });
    const out = await until(o => o.i === 1 && o.ph === 'advance', 20000);
    await sleep(400); const hud = (await st()).hud;
    await S(() => { const k = window.__c1k.state.keys; k.delete('KeyD'); k.add('KeyA'); });
    const back = await until(o => o.ph === 'home' && o.i === 0, 20000);
    await S(() => { const c = window.__c1k; c.state.keys.delete('KeyA'); clearInterval(c.__advK); c.state.player.x = c.gateGeom().x0 - 60; c.setGateTarget(0); });
    const shut = await until(o => o.door < 0.01, 8000);
    const ok = home.ph === 'home' && slider && open.door > 0.95 && out.i === 1 && hud === '▶ 40 m' && back.ph === 'home' && back.door > 0.9 && shut.door < 0.01;
    return { ok, info: `kapu ${home.ph}, csúszka ${slider}, nyitva ${open.door.toFixed(2)}, kint ${out.i}/${out.ph} "${hud}", vissza ${back.ph} ajtó ${back.door.toFixed(2)}, zárva ${shut.door.toFixed(2)}` };
  });
  await step('menedék (v29.1): a zsilipnél E → bent, kapu-monitor; a csapóajtónál E → kint a kapunál', async () => {
    const st = () => S(() => { const c = window.__c1k, s = c.state; const m = document.getElementById('gate-mon'); return { ph: s.phase, x: s.player.x, bx: c.getBarricadeX(), shel: c.inShelter(), mon: !!m && getComputedStyle(m).display !== 'none', act: (document.getElementById('btn-act') || {}).className || '' }; });
    const until = async (cond, ms) => { const t0 = Date.now(); let o; while (Date.now() - t0 < ms) { o = await st(); if (cond(o)) return o; await sleep(150); } return o; };
    await S(() => { const c = window.__c1k; for (const e of c.state.enemies) e.hp = 0; c.__k = setInterval(() => { for (const e of c.state.enemies) if (e.hp > 0) c.damageEnemy(e, 1e9, false); }, 150); c.state.keys.add('KeyA'); });
    const atLock = await until(o => o.x <= o.bx + 40, 10000);
    await S(() => window.__c1k.state.keys.delete('KeyA'));
    await sleep(300); const btn = (await st()).act;
    await page.keyboard.press('KeyE');
    const inside = await until(o => o.shel && o.mon, 4000); await sleep(1100); // felmászik a csapóajtón
    await S(() => { const c = window.__c1k; c.state.player.x = c.shelterGeom().trapX; });
    await sleep(200); await page.keyboard.press('KeyE');
    const out = await until(o => o.ph === 'home' && !o.shel && !o.mon, 4000);
    await S(() => clearInterval(window.__c1k.__k));
    const ok = /\bon\b/.test(btn) && inside.shel && inside.mon && out.ph === 'home' && !out.mon;
    return { ok, info: `zsilip x ${Math.round(atLock.x)}/${Math.round(atLock.bx)}, gomb "${btn}", bent ${inside.shel} monitor ${inside.mon}, kint ${out.ph}` };
  });
  await step('menedék-gazdaság (v29.2): 3 rántás → fény; E nyomva tartva tölti a húst; ÉTEL/VÍZ/HÚS a HUD-on', async () => {
    await S(() => { const c = window.__c1k, s = c.state; for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; if (!c.inShelter()) { c.expStart(); s.enemies.length = 0; s.barricadeHp = s.barricadeMaxHp; s.doorBroken = false; s.door = 0; s.doorTarget = 0; s.player.x = c.getBarricadeX() + 40; c.doShelterAction(); } });
    await sleep(1200);
    await S(() => { const c = window.__c1k, s = c.state; s.res.fuel = 2; s.res.gen.on = false; s.res.gen.crank = 0; s.player.x = c.shelterSpotX('gen'); });
    await sleep(150); for (let k = 0; k < 3; k++) { await page.keyboard.press('KeyE'); await sleep(150); }
    const lit = await S(() => window.__c1k.state.shelLit);
    await S(() => { const c = window.__c1k, s = c.state; s.res.meat = 8; s.res.mg.meat = 0; s.player.x = c.shelterSpotX('load'); });
    await sleep(200); await page.keyboard.down('KeyE'); await sleep(1200); await page.keyboard.up('KeyE'); await sleep(300);
    const r = await S(() => { const s = window.__c1k.state, el = document.getElementById('hud-needs'); return { mg: s.res.mg.meat, meat: s.res.meat, hud: !!el && getComputedStyle(el).display !== 'none' && /HÚS/.test(el.textContent), lbl: document.getElementById('hud-wave-txt').textContent }; });
    await shot('menedek_v292');
    await S(() => { const c = window.__c1k, s = c.state; s.player.x = c.shelterGeom().trapX; c.exitShelter(); for (const e of s.enemies) e.hp = 0; });
    const ok = lit && r.mg >= 3 && r.meat + r.mg === 8 && r.hud && /NAP/.test(r.lbl);
    return { ok, info: `fény ${lit}, gépben ${r.mg} kg, zsákban ${r.meat} kg, HUD ${r.hud}, "${r.lbl}"` };
  });
  await step('berendezés (v29.3): munkapad → katalógus (nem görget), állvány + szekrény a falon, SÉRÜLT jel, bezárás → FEGYVER fül', async () => {
    await S(() => { const c = window.__c1k, s = c.state; for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; if (!c.inShelter()) { c.expStart(); s.enemies.length = 0; s.barricadeHp = s.barricadeMaxHp; s.doorBroken = false; s.door = 0; s.doorTarget = 0; s.player.x = c.getBarricadeX() + 40; c.doShelterAction(); } });
    await sleep(1200);
    await S(() => { const c = window.__c1k, s = c.state, F = s.res.furn; s.coins = 3000; F.rack = 1; F.cab = 1; F.meds = 2; F.dmg = { tank: true, mg: true }; s.player.x = c.shelterSpotX('bench'); });
    await sleep(200); await page.keyboard.press('KeyE'); await sleep(400);
    const m = await S(() => { const el = document.getElementById('modal-items'); return { open: document.getElementById('menu-modal').classList.contains('active'), tab: el.dataset.tab, fit: el.scrollHeight <= el.clientHeight + 2, cards: el.querySelectorAll('.furn-card').length, clip: [...el.querySelectorAll('.furn-card')].filter(c => { const r = c.getBoundingClientRect(); return [...c.querySelectorAll('.up-btn')].some(b => { const q = b.getBoundingClientRect(); return q.right > r.right + 1 || q.bottom > r.bottom + 1; }); }).length, rep: el.querySelectorAll('[data-act="repair"]').length }; });
    await shot('berendezes_v293_katalogus');
    await S(() => document.getElementById('btn-back-game').click()); await sleep(300);
    await shot('berendezes_v293');
    const tab = await S(() => { const a = document.querySelector('.tab-btn.active'); return a && a.dataset.tab; });
    await S(() => { const c = window.__c1k, s = c.state; s.res.furn.dmg = {}; s.player.x = c.shelterGeom().trapX; c.exitShelter(); for (const e of s.enemies) e.hp = 0; });
    const ok = m.open && m.tab === 'furn' && m.fit && m.clip === 0 && m.cards === 6 && m.rep === 2 && tab === 'weapons';
    return { ok, info: JSON.stringify(m) + ' fül: ' + tab };
  });
  await step('gépek (v29.4): járó aggregátor füstöl, a daráló darál; üres menedékben nincs lövés', async () => {
    await S(() => { const c = window.__c1k, s = c.state; for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; if (!c.inShelter()) { c.expStart(); s.enemies.length = 0; s.barricadeHp = s.barricadeMaxHp; s.doorBroken = false; s.door = 0; s.doorTarget = 0; s.player.x = c.getBarricadeX() + 40; c.doShelterAction(); } });
    await sleep(1200);
    await S(() => { const c = window.__c1k, s = c.state, R = s.res; R.furn.dmg = {}; R.fuel = 5; R.meals = 0; R.gen.on = true; s.shelLit = true; R.mg.meat = 12; s.player.x = c.shelterSpotX('gen') + 60; });
    await sleep(1500);
    const r = await S(() => { const c = window.__c1k, s = c.state; s.projectiles.length = 0; s.fireCooldown = 0; c.fireWeapon(); return { smoke: s.machFx.smoke.length, grind: +s.machFx.grind.toFixed(2), shots: s.projectiles.length }; });
    await shot('gepek_v294');
    await S(() => { const c = window.__c1k, s = c.state; s.res.gen.on = false; s.shelLit = false; s.player.x = c.shelterGeom().trapX; c.exitShelter(); for (const e of s.enemies) e.hp = 0; });
    return { ok: r.smoke > 3 && r.grind > 0.5 && r.shots === 0, info: JSON.stringify(r) };
  });
  await step('trófeaterem (v29.6): a csarnokból ajtó a terembe, fejek a falon, elit a polcon, vissza', async () => {
    await S(() => { const c = window.__c1k, s = c.state; for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; if (!c.inShelter()) { c.expStart(); s.enemies.length = 0; s.barricadeHp = s.barricadeMaxHp; s.doorBroken = false; s.door = 0; s.doorTarget = 0; s.player.x = c.getBarricadeX() + 40; c.doShelterAction(); } });
    await sleep(1300);
    const r = await S(() => { const c = window.__c1k, s = c.state, o = {};
      s.tro.heads = Object.assign({ 1: 440, rot: 3000 }, s.tro.heads); s.tro.elites = Object.assign({ swarmer: { m: 360, el: 'armor' } }, s.tro.elites);
      s.player.x = c.shelterSpotX('trophy'); const a = c.shelterAction(); o.spot = !!a && a.k === 'trophy' && a.ok; c.doShelterAction(); o.room = s.shelRoom === 'trophy';
      s.player.x = s.width * 0.4; o.n = c.trophyPlaques().length; return o; });
    await sleep(1200); await shot('trofeaterem_v296');
    const b = await S(() => { const c = window.__c1k, s = c.state; s.player.x = c.shelterSpotX('back'); c.doShelterAction(); const back = !s.shelRoom;
      s.player.x = c.shelterGeom().trapX; c.exitShelter(); for (const e of s.enemies) e.hp = 0; return back; });
    return { ok: r.spot && r.room && r.n === 8 && b, info: JSON.stringify(r) + ' vissza: ' + b };
  });
  await step('M6 (v29.7): csillesín a kapu előtt, holttest és rádió az úton, ágyban ébredés', async () => {
    const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
      const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; };
      clean(); if (c.inShelter()) c.exitShelter(); clean(); c.expStart(); clean(); s.exp.beacon = 6; s.door = 1; s.doorTarget = 1; s.player.x = c.cartX(); s.coins = Math.max(s.coins, 500);
      const a = c.shelterAction(); o.cart = !!a && a.k === 'cart' && a.ok; return o; });
    await sleep(600); await shot('csillesin_v297');
    const b = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
      const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; };
      s.exp.corpse = { i: 3, m: 120, meat: 6 }; s.exp.logs = []; s.exp.i = 2; c.expGo(1); clean(); s.adv.t = 99; s.adv.ev = [];
      o.corpse = !!s.adv.corpse; o.radio = !!s.adv.radio; s.player.x = s.width * 0.35; return o; });
    await sleep(700); await shot('holttest_v297');
    const d = await S(async () => { const c = window.__c1k, s = c.state, wait = ms => new Promise(r => setTimeout(r, ms));
      s.exp.corpse = null; const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; }; clean();
      s.player.invulnTimer = 0; s.hp = 1; s.shield = 0; c.damagePlayer(1e9);
      for (let k = 0; k < 120 && (s.devouring || s.dc); k++) await wait(100);
      const ok = c.inShelter() && !s.gameOver && s.running && !document.getElementById('gameover-screen').classList.contains('active');
      for (let k = 0; k < 40 && s.wake; k++) await wait(100);
      s.player.x = c.shelterGeom().trapX; c.exitShelter(); clean(); s.door = 0; s.doorTarget = 0; s.player.x = c.getBarricadeX() + 60; return ok; });
    return { ok: r.cart && b.corpse && b.radio && d, info: JSON.stringify(r) + JSON.stringify(b) + ' ébredés: ' + d };
  });
  await step('v29.8: folyékony hús, lámpa, radar-vonal, szabad haladás, boss-fej, ikonok', async () => {
    const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
      const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; };
      clean(); if (c.inShelter()) c.exitShelter(); clean(); c.expStart(); clean(); s.exp.best = 6; c.expGo(1); clean(); s.adv = { t: 99, ev: [], vents: [], warned: 0 };
      for (let k = 0; k < 6; k++) { const e = c.spawnEnemy('swarmer'); o.off = (o.off !== false) && e.x - c.hdFront(e) >= s.width - 0.5; e.speed = 0; e.dmg = 0; }
      for (let k = 0; k < 4; k++) c.spawnPickup(s.width * (0.35 + k * 0.08), c.laneFootY() - 60, 'meat', 2 + k);
      o.radar = !!c.radarGeom(); o.lamp = !!c.getLamp(); o.head = !!c.bossHeadImg(null, false); return o; });
    await sleep(900); await shot('v298_hus_radar');
    const b = await S(async () => { const c = window.__c1k, s = c.state, px0 = s.exp.px; for (let k = 0; k < 200; k++) c.phaseMove(1 / 60, 1, 600); const ok = s.exp.px > px0 + 200;
      for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; s.pickups.length = 0; return ok; });
    return { ok: r.off && r.radar && r.lamp && r.head && b, info: JSON.stringify(r) + ' szabad: ' + b };
  });
  await step('v29.9: a bázisban kattintásra (nem megállásra) működnek a gépek', async () => {
    const r = await S(async () => { const c = window.__c1k, s = c.state, o = {}, wait = ms => new Promise(r => setTimeout(r, ms));
      const clean = () => { for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; };
      clean(); if (c.inShelter()) c.exitShelter(); clean(); c.expStart(); clean(); s.door = 0; s.doorTarget = 0; s.player.x = c.getBarricadeX() + 60; c.enterShelter(); clean(); await wait(1300);
      const R = s.res; R.gen.on = false; R.gen.crank = 0; s.tapFx = null; s.player.x = c.shelterSpotX('gen'); await wait(600);
      o.stand = R.gen.crank === 0 && !s.tapFx; s.player.x = c.shelterSpotX('load');
      o.tap = c.shelterTap(c.shelterSpotX('gen'), c.laneFootY() - 60); return o; });
    await sleep(250); await shot('v299_koppintas');
    const d = await S(async () => { const c = window.__c1k, s = c.state, wait = ms => new Promise(r => setTimeout(r, ms));
      for (let k = 0; k < 80 && s.shelGo; k++) await wait(50); const ok = s.res.gen.crank === 1; c.exitShelter(); for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; return ok; });
    return { ok: r.stand && r.tap && d, info: JSON.stringify(r) + ' végrehajtva: ' + d };
  });
  await step('folyamatos haladás (v29.5): jobbra tartva a világ görög, a katona a sávban marad (HD + LOW)', async () => {
    await S(() => { const c = window.__c1k, s = c.state; for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; c.expStart(); s.enemies.length = 0; c.expGo(1); for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; s.adv = { t: 99, ev: [], vents: [], warned: 0 };
      c.__sk = setInterval(() => { for (const e of s.enemies) if (e.hp > 0) c.damageEnemy(e, 1e9, false); }, 150); s.keys.add('KeyD'); });
    await sleep(2500); await shot('haladas_v295');
    const a = await S(() => { const s = window.__c1k.state; return { px: Math.round(s.exp.px), i: s.exp.i, x: Math.round(s.player.x), w: s.width, bg: window.__c1k.bgScrollX() }; });
    await S(() => window.__c1k.setQuality('low')); await sleep(1200); await shot('haladas_v295_low');
    const b = await S(() => { const s = window.__c1k.state; return { px: Math.round(s.exp.px) }; });
    await S(() => { const c = window.__c1k, s = c.state; s.keys.delete('KeyD'); clearInterval(c.__sk); c.setQuality('auto'); for (let k = 0; k < 20 && s.exp.i > 0; k++) c.expGo(-1); for (const e of s.enemies) e.hp = 0; s.enemies.length = 0; s.door = 0; s.doorTarget = 0; s.player.x = c.getBarricadeX() + 60; });
    const ok = a.px > 100 && a.x <= a.w * 0.55 + 3 && a.bg > 100 && b.px > a.px;
    return { ok, info: JSON.stringify(a) + ' low px ' + b.px };
  });
  await step('fegyver-látvány (v22.8): osztályonkénti torkolattűz, hüvely kirepül és a padlón pattog, visszarúgás', async () => {
    const r = await S(async () => {
      const c = window.__c1k, s = c.state, res = [];
      for (const id of ['pipe_shotgun', 'plasma_cannon']) { if (!s.unlockedWeapons.includes(id)) s.unlockedWeapons.push(id); c.selectWeapon(id); s.fireCooldown = 0; s.weaponHeat = 0; const n0 = s.casings.length; c.fireWeapon(); res.push({ fl: s.mzFx && s.mzFx.F.fl, cas: s.casings.length - n0, kick: s.gunKick }); }
      c.selectWeapon('pipe_shotgun'); s.fireCooldown = 0; c.fireWeapon();
      await new Promise(r => setTimeout(r, 1500));
      const landed = s.casings.filter(q => q.bounce >= 3).length;
      return { res, landed, err: s.errors ? s.errors.length : 0 };
    });
    const ok = r.res[0].fl === 'cone' && r.res[0].cas === 1 && r.res[0].kick > 0.2 && r.res[1].fl === 'ring' && r.res[1].cas === 0 && r.landed >= 1;
    return { ok, info: JSON.stringify(r) };
  });
  await step('saját betűk (v23): HollowMary + HollowMary Text betöltve, a felületen nincs rendszer-emoji', async () => {
    const r = await S(async () => {
      await document.fonts.ready;
      const ok1 = document.fonts.check('16px "HollowMary"'), ok2 = document.fonts.check('16px "HollowMary Text"');
      const txt = document.body.innerText;
      const own = '\u25B6\u25C0\u27A4\u2192\u2190\u2191\u2193\u21E7\u21E9'; // a saját betűkészletben megrajzolt nyilak
      const emo = [...txt].filter(ch => !own.includes(ch) && (/[\u2600-\u27BF\u2B00-\u2BFF]|[\uD83C-\uD83E][\uDC00-\uDFFF]/.test(ch) || /\p{Extended_Pictographic}/u.test(ch)));
      const fam = getComputedStyle(document.body).fontFamily;
      return { ok1, ok2, emo: [...new Set(emo)].join(''), fam };
    });
    return { ok: r.ok1 && r.ok2 && !r.emo && /HollowMary/.test(r.fam), info: JSON.stringify(r) };
  });
  await step('Leviathan (v23.1): kapus napon is feldühödik (50%), haláltusa (25%), üvöltés/csáp/ivadék hiba nélkül, lassított halál', async () => {
    const g0 = await S(() => { const s = window.__c1k.state, g = { gate: s.gate, phase: s.phase }; s.gate = Math.max(1, s.gate); return g; });
    await S(() => { const c = window.__c1k, s = c.state; const e = c.spawnEnemy('boss'); e.x = s.width * 0.75; e.hp = e.maxHp * 0.4; window.__bossT = e; });
    await new Promise(r => setTimeout(r, 400)); // a valódi játékhurok (padlós ág) futtatja
    const r = await S(() => {
      const c = window.__c1k, s = c.state, e = window.__bossT, out = { en: e.enraged, kinds: [] };
      const B = s.bfx; B.arrive = 0;
      for (let k = 0; k < 6; k++) { B.roar = null; e.ablT = 0; e.curlT = 0; /* v29.12: a páncélgolyót átugorja */ e.x = s.player.x + 200; e.stun = 0; const t0 = B.tents.length, l0 = s.enemies.length; c.bossUpdate(e, 0.016); out.kinds.push(B.roar ? 'roar' : B.tents.length > t0 ? 'slam' : s.enemies.length > l0 ? 'brood' : '-'); for (let j = 0; j < 40; j++) c.bossFxUpdate(0.05); }
      e.hp = e.maxHp * 0.2; c.bossUpdate(e, 0.016); out.th = !!e.throes; out.fear = Math.round(s.fear);
      c.damageEnemy(e, 1e9, true, {}); out.death = !!(s.bfx && s.bfx.death);
      for (let j = 0; j < 50; j++) c.bossFxUpdate(0.05); out.deathDone = !s.bfx.death;
      return out;
    });
    await page.evaluate(g => { const s = window.__c1k.state; for (const e of s.enemies) e.hp = 0; s.gate = g.gate; s.phase = g.phase; }, g0);
    const kinds = new Set(r.kinds);
    return { ok: r.en && r.th && r.death && r.deathDone && kinds.has('slam') && kinds.has('roar') && kinds.has('brood') && r.fear >= 60, info: JSON.stringify(r) };
  });
  await step('v24: boss-változatok, történet-kártya, napi csavar, elitek, drón, raktár, túlélő, hallucináció, rekordok – hiba nélkül', async () => {
    const r = await S(() => {
      const c = window.__c1k, s = c.state, out = {};
      const g0 = s.gate, w0 = s.wave, b0 = s.biome, cy0 = s.biomeCyc;
      c.storyCard(7); out.card = !!(s.card && s.card.title);
      s.wave = 6; let tries = 0; do { c.pickDayMod(6, false); tries++; } while (!s.dayMod && tries < 80); out.mod = s.dayMod;
      s.dayMod = 'blood'; let el = 0; for (let i = 0; i < 150; i++) { const e = c.spawnEnemy('swarmer'); if (e.elite) el++; e.x = s.width + 400; } out.elites = el;
      s.droneLevel = 2; s.drone = null; const t = c.spawnEnemy('swarmer'); t.x = s.player.x + 120; t.y = s.player.y; const hp0 = t.hp;
      for (let i = 0; i < 30; i++) c.droneUpdate(0.1); out.drone = t.hp < hp0;
      const A = { t: 5, ev: [], vents: [], room: { x: s.player.x, prog: 0, open: false, t: 0 }, surv: { x: s.player.x, st: 'wait', t: 0, bad: false, at: 0 } };
      for (let i = 0; i < 20; i++) c.sideUpdate(0.1, A); out.room = A.room.open; out.surv = A.surv.st;
      const kinds = []; s.gate = Math.max(1, s.gate);
      for (let bi = 1; bi < c.BOSS_VARS.length; bi++) { s.biome = bi; const e = c.spawnEnemy('boss'); kinds.push(e.bvar ? e.bvar.sp : '-'); c.bossSpecial(e); for (let j = 0; j < 30; j++) c.bossFxUpdate(0.05); c.damageEnemy(e, 1e9, true, {}); }
      out.vars = kinds.join(',');
      s.fear = 95; s.time += 10; c.halluUpdate(0.016); out.hallu = document.body.classList.contains('fear-hi'); s.fear = 0; c.halluUpdate(0.016);
      c.renderRecords(); out.rec = document.querySelectorAll('#rec-grid .rec-row').length; out.bossKills = c.loadStats().bossKills;
      for (const e of s.enemies) e.hp = 0; s.dayMod = null; s.droneLevel = 0; s.card = null; s.gate = g0; s.wave = w0; s.biome = b0; s.biomeCyc = cy0;
      return out;
    });
    return { ok: r.card && r.mod && r.elites >= 1 && r.drone && r.room && r.surv === 'leave' && r.vars === 'fire,ice,spore,shriek,acid,bolt' && r.hallu && r.rec >= 10 && r.bossKills >= 6, info: JSON.stringify(r) };
  });
  await step('v25: élő reakciók – falnak csapódás, hátrarándulás, végtagvesztés (csonk, sántítás), égés + szenes tetem – hiba nélkül', async () => {
    const r = await S(() => {
      const c = window.__c1k, s = c.state, out = {};
      const e = c.spawnEnemy('spitter'); e.x = s.player.x + 300; e.y = s.player.y;
      const d0 = e.dmg; c.loseLimb(e, 0, 1); c.loseLimb(e, 1, 1); out.lost = e.lost; out.weaker = e.dmg < d0; out.limp = !!e.limp;
      out.cut = !!(c.HD.ready ? c.limbCut(c.HD.scaled('monsters', 'spitter', 'walk', 0, 120), 'spitter', 3) : 1);
      c.reactHit(e, e.maxHp * 0.5, true, 1, {}); out.flinch = e.flinch > 0;
      c.wallImpact(e, e.x - e.hw); out.bump = e.bump > 0;
      e.burn = 3; for (let i = 0; i < 20; i++) c.damageEnemy(e, 0.0001, false, { dot: true });
      const n0 = s.corpses.length; e.hp = 1; c.damageEnemy(e, 2, false, {});
      out.dead = e.hp <= 0; out.ch = s.corpses.length > n0 ? !!s.corpses[s.corpses.length - 1].char : 'nocorpse';
      return out;
    });
    await new Promise(res => setTimeout(res, 400));
    return { ok: r.lost === 3 && r.weaker && r.limp && r.cut && r.flinch && r.bump && r.dead && r.ch !== false, info: JSON.stringify(r) };
  });
  await step('v26: alsó harci sáv (gránát/adrenalin/BOLT), nyomva tartott fegyverfejlesztés, görgetés nélküli bolt, nincs AUTO-tűz (v27.1)', async () => {
    const lay = await S(() => {
      const vis = el => el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0;
      const bb = document.getElementById('bottom-bar');
      return { pad: vis(document.getElementById('left-action-pad')), inBar: ['btn-grenade', 'btn-adren', 'btn-open-shop'].every(id => bb.contains(document.getElementById(id)) && vis(document.getElementById(id))), auto: !document.getElementById('btn-menu-auto') }; // v27.1: nincs automata tüzelés
    });
    await S(() => { const s = window.__c1k.state; s.coins += 100000; });
    const lv = () => S(() => { const s = window.__c1k.state, u = s.wUp[s.currentWeaponId] || {}; return (u.r || 0) + (u.d || 0) + (u.h || 0) + (u.c || 0) + (u.o || 0); });
    const l0 = await lv(); const w0 = await S(() => window.__c1k.state.currentWeaponId);
    const chip = page.locator(`#weapon-strip .wslot[data-wid="${w0}"]`); const bx = await chip.boundingBox();
    await page.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await page.mouse.down(); await page.waitForTimeout(1600); await page.mouse.up();
    const l1 = await lv();
    const cov = await S(() => { const b = document.getElementById('btn-open-shop'), r = b.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      const s = window.__c1k.state; return { r: [r.x, r.y, r.width, r.height].map(Math.round).join(','), top: t ? (t.id || t.className || t.tagName) : 'null', run: s.running, go: s.gameOver, pause: s.paused }; });
    try { await page.click('#btn-open-shop', { timeout: 5000 }); } catch (err) { return { ok: false, info: 'BOLT gomb nem kattintható: ' + JSON.stringify(cov) + ' ' + String(err).split('\n').filter(l => /intercept|stable|visible|retrying|waiting/.test(l)).slice(-4).join(' / ') }; }
    await page.waitForSelector('#menu-modal.active', { timeout: 3000 });
    const over = [];
    for (const t of ['weapons', 'armor', 'barricade', 'build']) {
      await page.click(`.tab-btn[data-tab="${t}"]`); await page.waitForTimeout(250);
      const o = await S(() => { const c = document.getElementById('modal-items'), bad = []; if (c.scrollHeight > c.clientHeight + 2) bad.push('test ' + c.scrollHeight + '/' + c.clientHeight);
        for (const el of c.querySelectorAll('.shop-item, .nsw-det')) if (el.scrollHeight > el.clientHeight + 2) bad.push((el.className || '').slice(0, 20));
        const r = c.getBoundingClientRect(); for (const b of c.querySelectorAll('button')) { const q = b.getBoundingClientRect(); if (q.width && (q.bottom > r.bottom + 1 || q.top < r.top - 1)) { bad.push('gomb kilóg'); break; } }
        return bad; });
      if (o.length) over.push(t + ': ' + o.slice(0, 2).join(','));
    }
    await page.click('.tab-btn[data-tab="weapons"]'); await page.click('#btn-back-game');
    await page.waitForFunction(() => !document.getElementById('menu-modal').classList.contains('active'), null, { timeout: 3000 });
    return { ok: !lay.pad && lay.inBar && lay.auto && l1 - l0 >= 3 && over.length === 0, info: `pajzssor ${lay.pad ? 'látszik' : 'nincs'}, alul ${lay.inBar}, nyomva 1,6 s: +${l1 - l0} szint` + (over.length ? '; túlcsordul: ' + over.join(' | ') : ', a bolt minden fülön görgetés nélkül elfér') };
  });
  await step('v26: zárt kapunál a szörnyek a kapu elé ütköznek, nem lógnak bele (keskeny kapu)', async () => {
    const r = await S(() => new Promise(res => {
      const c = window.__c1k, s = c.state, sv = { g: s.gate, d: s.door, dt: s.doorTarget, ph: s.phase, px: s.player.x, bh: s.barricadeHp };
      for (const e of s.enemies) e.hp = 0;
      s.gate = Math.max(1, s.gate); s.door = 0; s.doorTarget = 0; s.phase = 'defend'; s.doorBroken = false; s.barricadeHp = s.barricadeMaxHp * 50; s.hp = s.maxHp;
      const G = c.gateGeom(); s.player.x = G.leverX - 60;
      const es = ['spitter', 'brute', 'hound', 'stalker'].map((k, i) => { const e = c.spawnEnemy(k); e.x = G.x1 + 50 + i * 60; e.hp = e.maxHp = 1e6; return e; });
      setTimeout(() => {
        const out = es.map(e => ({ k: e.typeKey, gap: Math.round(e.x - c.frontOf(e) - G.x1), bar: !!e.atBar }));
        for (const e of es) e.hp = 0; Object.assign(s, { gate: sv.g, door: sv.d, doorTarget: sv.dt, phase: sv.ph, barricadeHp: Math.min(sv.bh, s.barricadeMaxHp) }); s.player.x = sv.px;
        res(out);
      }, 4500);
    }));
    const ok = r.filter(x => x.bar).length >= 2 && r.every(x => x.gap >= 0);
    return { ok, info: r.map(x => `${x.k} ${x.gap}px${x.bar ? ' (kapunál)' : ''}`).join(', ') };
  });
  await step('v27: véges lőszer (kifogy → csőpuska), felvétel, fáklya csalogat, kapucsúszka csíp, láncfűrész vág, csúszka látszik', async () => {
    const e0 = errors.length;
    const r = await S(() => new Promise(res => {
      const c = window.__c1k, s = c.state, out = {}, sv = { g: s.gate, d: s.door, dt: s.doorTarget, ph: s.phase, px: s.player.x, w: s.currentWeaponId, uw: s.unlockedWeapons.slice() };
      for (const e of s.enemies) e.hp = 0;
      s.gate = Math.max(1, s.gate); s.phase = 'defend'; s.door = 1; s.doorTarget = 1; s.doorBroken = false; s.hp = s.maxHp;
      const G = c.gateGeom(); s.player.x = G.leverX;
      // lőszer: kiürítés → automatikus váltás az alapfegyverre
      if (!s.unlockedWeapons.includes('smg_9mm')) s.unlockedWeapons.push('smg_9mm');
      if (!s.unlockedWeapons.includes('chainsaw')) s.unlockedWeapons.push('chainsaw');
      for (const id of s.unlockedWeapons) if (id !== 'pipe_shotgun') c.ammoSet(id, 0);
      c.selectWeapon('smg_9mm'); s.fireCooldown = 0; c.fireWeapon();
      // láncfűrész
      setTimeout(() => {
        out.switched = s.currentWeaponId;
        c.ammoPickup(true); out.picked = c.ammoOf('smg_9mm') > 0 || c.ammoOf('chainsaw') > 0;
        c.ammoSet('chainsaw', c.ammoMax('chainsaw')); c.selectWeapon('chainsaw');
        const t = c.spawnEnemy('brute'); t.x = s.player.x + 50; t.hp = t.maxHp = 5000; t.speed = 0;
        for (let i = 0; i < 15; i++) { s.fireCooldown = 0; s.weaponHeat = 0; c.fireWeapon(); }
        out.saw = 5000 - t.hp; t.hp = 0;
        // fáklya
        const fl = []; for (let i = 0; i < 3; i++) { const e = c.spawnEnemy('swarmer'); e.x = s.player.x + 200 + i * 40; e.hp = e.maxHp = 1e5; fl.push(e); }
        const n0 = s.flareN; c.throwFlare(); out.flareUsed = n0 - s.flareN;
        setTimeout(() => {
          out.lured = fl.filter(e => e.lure).length; if (!out.lured) out.dbg = { hush: s.hush, f: (s.flareObjs || []).map(f => [Math.round(f.x), f.landed, +f.life.toFixed(1), f.hp]), xs: fl.map(e => [Math.round(e.x), e.hp, e.held, e.flee, e.dropZ, e.onDeck]), px: Math.round(s.player.x), W: s.width, dev: s.devouring, go: s.gameOver }; for (const e of fl) e.hp = 0; s.flareObjs.length = 0;
          // kapucsúszka + csípés
          const b = c.spawnEnemy('brute'); b.x = G.gx; b.hp = b.maxHp = 1e5; s.door = 1; s.doorTarget = 1; s.player.x = G.leverX;
          out.setOk = c.setGateTarget(0.35);
          const sl = document.getElementById('gate-slider'); out.slider = !!sl && getComputedStyle(sl).display !== 'none' && sl.getBoundingClientRect().width > 60;
          setTimeout(() => {
            out.door = +s.door.toFixed(2); out.pinchDmg = Math.round(1e5 - b.hp); b.hp = 0;
            s.unlockedWeapons = sv.uw; for (const id of sv.uw) c.ammoSet(id, c.ammoMax(id)); c.selectWeapon(sv.w);
            Object.assign(s, { gate: sv.g, door: sv.d, doorTarget: sv.dt, phase: sv.ph, doorManual: false }); s.player.x = sv.px;
            res(out);
          }, 1300);
        }, 2200);
      }, 900);
    }));
    const errs = errors.slice(e0);
    const ok = r.switched === 'pipe_shotgun' && r.picked && r.saw > 0 && r.flareUsed === 1 && r.lured >= 2 && r.setOk && r.slider && r.door > 0.2 && r.door < 0.5 && r.pinchDmg > 0 && errs.length === 0;
    return { ok, info: JSON.stringify(r) + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });
  await step('mentés (v22.6): a kapunál ellenőrzőpont, FOLYTATÁS ugyanoda (nap, kapu, kredit, fegyverek), teljes életerővel', async () => {
    const r = await S(() => {
      const c = window.__c1k, s = c.state;
      s.phase = 'home'; s.coins = 4321; c.saveCheckpoint();
      const d = c.loadCheckpoint(); if (!d) return { ok: false, info: 'nincs mentés' };
      s.coins = 1; s.hp = 1;
      c.continueGame();
      const btn = getComputedStyle(document.getElementById('btn-continue')).display !== 'none';
      return { ok: s.running && s.phase === 'home' && c.homeScreen() && d.v === 2 && s.coins === 4321 && s.hp === s.maxHp && btn && s.unlockedWeapons.length === d.unlockedWeapons.length,
        info: `nap ${d.wave}, kapu ${d.gate}, kredit ${s.coins}, hp ${s.hp}/${s.maxHp}, menü-csempe ${btn}` };
    });
    return r;
  });
  await step('koppintás-tűz (v22.6): a cső azonnal az ujj felé fordul, és tüzel', async () => {
    const r = await S(() => {
      const c = window.__c1k, s = c.state, cv = document.getElementById('gameCanvas'), b = cv.getBoundingClientRect();
      const tx = s.width * 0.8, ty = s.height * 0.5, p0 = s.projectiles.length;
      s.fireCooldown = 0; s.weaponHeat = 0;
      cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 77, pointerType: 'touch', clientX: b.left + tx * b.width / s.width, clientY: b.top + ty * b.height / s.height }));
      const want = Math.atan2(ty - (s.player.y - 10), tx - s.player.x), got = s.aimAngle, fired = s.projectiles.length > p0 || s.muzzleFlash > 0;
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 77, pointerType: 'touch' }));
      return { ok: Math.abs(got - Math.max(-0.5, Math.min(0.5, want))) < 0.2 && fired, info: `cél ${want.toFixed(2)} rad, cső ${got.toFixed(2)} rad, lövés ${fired}` };
    });
    return r;
  });
  await step('v28: főmenü-kép, bevezető, köpés csak közelről, csáp-jelzés', async () => {
    const e0 = errors.length;
    const r = await S(() => new Promise(res => { const c = window.__c1k, s = c.state; for (const e of s.enemies) e.hp = 0; s.paused = false;
      const ka = !!c.drawKeyArt(performance.now() / 1000);
      c.tutStart(true); const t0 = s.tut ? s.tut.i : -1;
      const sp = c.spawnEnemy('spitter'); sp.x = s.player.x + 420; sp.hp = sp.maxHp = 1e5; sp.attackCooldown = 0; const n0 = s.enemyProjectiles.length;
      setTimeout(() => { const far = s.enemyProjectiles.length - n0; const box = document.getElementById('tut-box'); const tutOn = !!(box && box.classList.contains('on'));
        c.tutEnd(); sp.hp = 0; res({ ka, t0, tutOn, far }); }, 1200); }));
    const errs = errors.slice(e0);
    return { ok: r.ka && r.t0 === 0 && r.tutOn && r.far === 0 && errs.length === 0, info: `kulcskép ${r.ka}, bevezető ${r.t0}/${r.tutOn}, messziről köpés ${r.far}` + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });
  await step('v27 halál-mozi: a hős halálakor filmes kivégzés (lefejezés/szétszaggatás/raj), vér a képernyőn, majd game over hiba nélkül', async () => {
    const e0 = errors.length;
    await S(() => { const c = window.__c1k, s = c.state; for (const e of s.enemies) e.hp = 0; s.paused = false; if (c.inShelter()) c.exitShelter(); s.exp = null; /* v29.7: kiruccanáson az ágyban ébred – itt a kiruccanás nélküli game over-t nézzük */ const e = c.spawnEnemy('stalker'); e.x = s.player.x + 50; s.player.invulnTimer = 0; s.hp = 1; s.shield = 0; c.damagePlayer(80); });
    await sleep(1800);
    const mid = await S(() => { const s = window.__c1k.state; return { dc: !!s.dc, script: s.dc && s.dc.script, glass: (s.glass || []).length, cls: document.body.classList.contains('dc-on') }; });
    await shot('9_death');
    await page.waitForFunction(() => window.__c1k.state.gameOver, null, { timeout: 12000 }).catch(() => {});
    const go = await S(() => ({ over: window.__c1k.state.gameOver, cls: document.body.classList.contains('dc-on') }));
    const errs = errors.slice(e0);
    return { ok: mid.dc && mid.cls && go.over && !go.cls && errs.length === 0, info: `mozi ${mid.script}, vérfolt ${mid.glass}, game over ${go.over}` + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });
  rec('nincs konzol/oldal hiba', errors.length === 0, errors.slice(0, 3).join(' | ').slice(0, 300));
  await ctx.close();
}

// A HD képek dekódolását mesterségesen 4 s-mal késleltetjük: a játék a régi sprite-okkal indul, majd hibátlanul vált HD-re.
async function runEarly(browser, prof) {
  const rec = (name, ok, info = '') => results.push({ profile: prof.name, name, ok: !!ok, info: String(info) });
  const ctx = await browser.newContext({ ...prof.opts, serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    const orig = window.createImageBitmap && window.createImageBitmap.bind(window), until = Date.now() + 4000;
    if (orig) window.createImageBitmap = (...a) => new Promise(r => setTimeout(r, Math.max(0, until - Date.now()))).then(() => orig(...a));
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' && !benign.test(m.text())) errors.push('console: ' + m.text()); });
  page.on('pageerror', e => { if (!benign.test(e.message)) errors.push('pageerror: ' + e.message); });
  try {
    await page.goto(URL_, { waitUntil: 'load' });
    await page.waitForSelector('#btn-start', { state: 'visible', timeout: 10000 });
    await page.click('#btn-start');
    await page.waitForFunction(() => window.__c1k && window.__c1k.state.running, null, { timeout: 8000 });
    await page.waitForFunction(() => window.__c1k.state.enemies.length > 0, null, { timeout: 20000 });
    const n0 = await page.evaluate(() => window.__c1k.state.enemies.length); // v22.3: a nagyított világban az automatatűz gyorsan lelövi őket
    await sleep(600);
    const pre = await page.evaluate(n0 => { const c = window.__c1k, e0 = c.state.enemies[0]; return { ready: c.HD.ready, hd: c.useHD(), n: Math.max(n0, c.state.enemies.length), sp: c.getEnemySprite(e0 ? e0.typeKey : 'swarmer', 0) instanceof HTMLCanvasElement }; }, n0);
    await page.screenshot({ path: path.join(SHOT_DIR, `test_${prof.name}_0_early.png`) }).catch(() => {});
    await page.waitForFunction(() => window.__c1k.HD.ready && window.__c1k.useHD(), null, { timeout: 12000 });
    await sleep(800);
    const bad = await page.evaluate(() => window.__c1k.Dbg.log.filter(x => x.code[0] === 'E').map(x => x.code + ' ' + x.msg));
    rec('hd korai start: START a HD.ready előtt, régi sprite, majd HD-váltás hiba nélkül', !pre.ready && !pre.hd && pre.n > 0 && pre.sp && errors.length === 0 && bad.length === 0,
      `HD.ready induláskor=${pre.ready}, szörny ${pre.n}, régi sprite=${pre.sp}` + (errors.length ? '; ' + errors[0].slice(0, 160) : '') + (bad.length ? '; ' + bad[0] : ''));
  } catch (e) { rec('hd korai start: START a HD.ready előtt, régi sprite, majd HD-váltás hiba nélkül', false, 'kivétel: ' + e.message.split('\n')[0]); }
  await ctx.close();
}

const browser = await chromium.launch();
for (const p of profiles) { await run(browser, p); await runEarly(browser, p); }
await browser.close();
server.close();

const w = Math.max(...results.map(r => r.name.length));
let fail = 0;
console.log('\nPROFIL           | EREDMÉNY | TESZT'.padEnd(20));
for (const r of results) {
  if (!r.ok) fail++;
  console.log(`${r.profile.padEnd(15)} | ${r.ok ? 'PASS    ' : 'FAIL    '} | ${r.name.padEnd(w)} | ${r.info}`);
}
console.log(`\nKépek: ${SHOT_DIR}/test_*.png`);
console.log(fail ? `ÖSSZESÍTÉS: FAIL (${fail} hiba)` : 'ÖSSZESÍTÉS: PASS');
process.exit(fail ? 1 : 0);
