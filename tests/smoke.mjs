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
const URL_ = `http://127.0.0.1:${server.address().port}/index.html?debug`; // ?debug -> window.__c1k.state

const sleep = ms => new Promise(r => setTimeout(r, ms));
const profiles = [
  { name: 'telefon-fekvo', opts: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } },
  { name: 'asztali', opts: { viewport: { width: 1366, height: 768 } } },
];

// v19: a látható szöveges elemek legkisebb betűmérete egy gyökér alatt (címkéknél külön küszöb)
const FONT_PROBE = (sel, minV, minL) => {
  const out = [];
  for (const root of document.querySelectorAll(sel)) for (const el of root.querySelectorAll('*')) {
    if (el.closest('svg')) continue;
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize) * (parseFloat(getComputedStyle(el).zoom) || 1);
    const lbl = !!el.closest('.lbl,.hud-label');
    if (fs < (lbl ? minL : minV) - 0.01) out.push(`${el.id ? '#' + el.id : el.tagName.toLowerCase() + '.' + [...el.classList].join('.')}"${el.textContent.trim().slice(0, 14)}"=${fs}px`);
  }
  return out;
};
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
  await step('főmenü háttér: HD.ready után a #start-screen háttere nem üres', async () => {
    await page.waitForFunction(() => window.__c1k && window.__c1k.HD && window.__c1k.HD.ready === true, null, { timeout: 6000 }).catch(() => {});
    await sleep(400);
    const r = await S(() => {
      const ss = document.getElementById('start-screen'), bg = getComputedStyle(ss).backgroundImage;
      const cv = ss.querySelector('canvas#menu-bg');
      let lum = 0, vis = false;
      if (cv && cv.width > 0) {
        vis = cv.getBoundingClientRect().width > 0 && getComputedStyle(cv).display !== 'none';
        const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
        for (let i = 0; i < d.length; i += 4 * 97) lum += d[i] + d[i + 1] + d[i + 2];
      }
      return { bg: bg && bg !== 'none' ? bg.slice(0, 40) : 'none', cv: !!cv, vis, lum, art: !!document.getElementById('title-art') };
    });
    await shot('1b_menu_bg');
    return { ok: r.art && ((r.cv && r.vis && r.lum > 0) || r.bg !== 'none'), info: `canvas=${r.cv} látható=${r.vis} fényesség=${r.lum} css-háttér=${r.bg} title-art=${r.art}` };
  });
  await step(`betűméret: #start-screen mind a 4 nézet >= ${touch ? 13 : 15} px`, async () => {
    const bad = [];
    for (const v of ['mv-main', 'mv-story', 'mv-controls', 'mv-settings']) {
      await page.evaluate(id => { const b = document.querySelector(`#start-screen [data-view="${id}"]`); if (b) b.click(); }, v);
      await sleep(120);
      const f = await S(`(${FONT_PROBE.toString()})('#start-screen', ${touch ? 13 : 15}, 12)`);
      if (f.length) bad.push(`${v}: ` + f.slice(0, 6).join(', '));
      if (v === 'mv-settings') await shot('1c_menu_settings');
    }
    await page.evaluate(() => document.querySelector('#mv-settings [data-view="mv-main"]').click());
    await page.waitForSelector('#btn-start', { state: 'visible', timeout: 3000 });
    return { ok: bad.length === 0, info: bad.length ? bad.join(' | ') : 'mind megfelel' };
  });
  await step('játék indítása (#btn-start)', async () => {
    await page.click('#btn-start');
    await page.waitForFunction(() => window.__c1k && window.__c1k.state.running, null, { timeout: 8000 });
    return { ok: true };
  });
  await step('hullám + szörnyek megjelennek', async () => {
    await page.waitForFunction(() => window.__c1k.state.enemies.length > 0, null, { timeout: 20000 });
    const n = await S(() => `${window.__c1k.state.enemies.length} szörny, hullám ${window.__c1k.state.wave}`);
    await shot('2_wave');
    return { ok: true, info: n };
  });
  await step('riasztás: barricadeHp=1 -> #alert-banner látható, RONCS', async () => {
    const hp0 = await S(() => window.__c1k.state.barricadeHp);
    await S(() => { const c = window.__c1k; c.state.barricadeHp = 1; c.startWave(c.state.wave); const b = c.spawnEnemy('boss'); b.x = c.state.width + 400; b.speed = 0; }); // napkezdő sáv + napló + főellenség-csík egyszerre
    await sleep(400);
    await page.waitForFunction(() => { const b = document.getElementById('alert-banner'); return b && b.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && b.getBoundingClientRect().height > 0; }, null, { timeout: 3000 }).catch(() => {});
    const r = await S(() => { const b = document.getElementById('alert-banner'); return b ? { vis: b.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && b.getBoundingClientRect().height > 0, t: b.textContent.trim(), svg: !!b.querySelector('svg') } : { vis: false, t: '(nincs elem)', svg: false }; });
    await shot('2c_alert');
    // HUD-átfedés riasztással együtt (a legzsúfoltabb állapot)
    const ov = await S(() => {
      const vw = innerWidth, vh = innerHeight, probs = [];
      const vis = el => el && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && el.getBoundingClientRect().width > 0;
      const els = [...document.querySelectorAll('#hud .tac-panel, #hud-top button, #btn-fire, #left-action-pad .pad-btn, #bottom-bar #weapon-strip, #bottom-bar #ability-strip, #wave-banner.show, #story-line.show, #boss-hud.active')].filter(vis);
      const bs = els.map(e => { const q = e.getBoundingClientRect(); return { id: e.id || e.className.split(' ')[0], x: q.left, y: q.top, w: q.width, h: q.height }; });
      for (const b of bs) if (b.x < -0.5 || b.y < -0.5 || b.x + b.w > vw + 0.5 || b.y + b.h > vh + 0.5) probs.push(`${b.id} képernyőn kívül`);
      for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
        const a = bs[i], c = bs[j];
        if (a.x < c.x + c.w - 0.5 && c.x < a.x + a.w - 0.5 && a.y < c.y + c.h - 0.5 && c.y < a.y + a.h - 0.5) probs.push(`${a.id} átfed ${c.id}`);
      }
      return { n: bs.length, ids: bs.map(b => b.id).join(','), panels: document.querySelectorAll('#hud .tac-panel').length, probs };
    });
    rec('hud átfedés: panelek, felső gombok, TŰZ, pad, napkezdő sáv, napló, főellenség-csík nem fedik egymást', ov.panels >= 3 && ov.probs.length === 0, `${ov.n} elem, ${ov.panels} panel [${ov.ids}]` + (ov.probs.length ? '; ' + ov.probs.join(', ') : ''));
    const f = await S(`(${FONT_PROBE.toString()})('#hud', ${touch ? 13 : 15}, 12)`);
    const hn = await S(() => document.querySelectorAll('#hud').length);
    rec(`betűméret: #hud >= ${touch ? 13 : 15} px (címke >= 12)`, hn === 1 && f.length === 0, hn !== 1 ? 'nincs #hud' : (f.length ? f.slice(0, 8).join(', ') : 'mind megfelel'));
    await page.evaluate(h => { window.__c1k.state.barricadeHp = h; }, hp0);
    await S(() => { const s = window.__c1k.state; for (let i = s.enemies.length - 1; i >= 0; i--) if (s.enemies[i].isBoss) s.enemies.splice(i, 1); document.getElementById('boss-hud').classList.remove('active'); });
    if (touch) {
      const fp = await S(`(${FONT_PROBE.toString()})('#left-action-pad', 12, 12)`);
      rec('betűméret: bal oldali pad gombfeliratai >= 12 px', fp.length === 0, fp.length ? fp.join(', ') : 'mind megfelel');
    } else {
      const fh = await S(`(${FONT_PROBE.toString()})('#desktop-hint', 13, 13)`);
      const own = await S(() => { const e = document.getElementById('desktop-hint'); return e && e.checkVisibility() ? parseFloat(getComputedStyle(e).fontSize) : 0; });
      rec('betűméret: asztali súgósáv >= 13 px', own >= 13 && fh.length === 0, `súgósáv ${own}px` + (fh.length ? '; ' + fh.join(', ') : ''));
    }
    const clip = await S(() => getComputedStyle(document.getElementById('hud-tl')).clipPath);
    rec('levágott sarok: 6 px (clip-path)', /polygon\(6px 0px/.test(clip), clip.slice(0, 60));
    return { ok: r.vis && /RONCS/.test(r.t) && r.svg, info: `látható=${r.vis} svg=${r.svg} szöveg="${r.t}"` };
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

  // T6: roncs-bástya – a katona a fedélzeten, ferde célzás (canvas: pozitív szög = lefelé), felmászó szörnyek
  await step('fedélzet: W 0,5 s, S 0,5 s után player.y === deckY(), D-re x nő', async () => {
    await S(() => { const s = window.__c1k.state; s.enemies.length = 0; s.player.invulnTimer = 30; });
    await page.keyboard.down('KeyW'); await sleep(500); await page.keyboard.up('KeyW');
    const y1 = await S(() => ({ y: window.__c1k.state.player.y, d: window.__c1k.deckY && window.__c1k.deckY() }));
    await page.keyboard.down('KeyS'); await sleep(500); await page.keyboard.up('KeyS');
    const y2 = await S(() => ({ y: window.__c1k.state.player.y, d: window.__c1k.deckY && window.__c1k.deckY() }));
    await page.keyboard.down('KeyA'); await sleep(300); await page.keyboard.up('KeyA');
    const x0 = await S(() => window.__c1k.state.player.x);
    await page.keyboard.down('KeyD'); await sleep(300); await page.keyboard.up('KeyD');
    const x1 = await S(() => window.__c1k.state.player.x);
    return { ok: y1.d != null && y1.y === y1.d && y2.y === y2.d && x1 > x0, info: `W után y=${y1.y} (deckY ${y1.d}), S után y=${y2.y}, x ${x0.toFixed(1)}->${x1.toFixed(1)}` };
  });
  await step('célzás határ: jobb felső sarok ~AIM_MIN (felfelé), jobb alsó sarok lefelé < 0,5 rad, a roncs tövénél <= AIM_MAX', async () => {
    const aimAt = async (fx, fy) => {
      for (let i = 0; i < 6; i++) {
        await page.evaluate(([fx, fy]) => { const c = window.__c1k, s = c.state; s.enemies.length = 0; s.padAim = null;
          const x = typeof fx === 'string' ? eval(fx) : fx * s.width, y = typeof fy === 'string' ? eval(fy) : fy * s.height;
          Object.assign(s.mouse, { x, y, t: s.time, kind: 'mouse' }); }, [fx, fy]);
        await sleep(100);
      }
      return S(() => window.__c1k.state.aimAngle);
    };
    const lim = await S(() => ({ mn: window.__c1k.AIM_MIN, mx: window.__c1k.AIM_MAX }));
    const tr = await aimAt(1, 0), br = await aimAt(1, 1);
    const ft = await aimAt('c.getBarricadeX() + 30', 'c.floorBotY() - 4');
    await S(() => { window.__c1k.state.mouse.t = -99; });
    const inR = a => a >= lim.mn - 1e-6 && a <= lim.mx + 1e-6;
    const ok = lim.mn != null && Math.abs(lim.mn + Math.PI * 15 / 180) < 1e-9 && Math.abs(lim.mx - Math.PI * 60 / 180) < 1e-9
      && inR(tr) && tr < 0 && tr <= lim.mn + 0.2 && inR(br) && br > 0 && br < 0.5 && inR(ft) && ft > 0.6;
    return { ok, info: `AIM_MIN=${lim.mn && lim.mn.toFixed(3)} AIM_MAX=${lim.mx && lim.mx.toFixed(3)}; jobb felső ${tr.toFixed(3)}, jobb alsó ${br.toFixed(3)}, roncs töve ${ft.toFixed(3)}` };
  });
  await step('fal tövében álló szörny eltalálható a fedélzetről (auto-célzás, pulse_rifle)', async () => {
    const r0 = await S(() => {
      const c = window.__c1k, s = c.state; s.enemies.length = 0; s.projectiles.length = 0; s.mouse.t = -99; s.padAim = null;
      if (!s.unlockedWeapons.includes('pulse_rifle')) s.unlockedWeapons.push('pulse_rifle');
      c.selectWeapon('pulse_rifle'); s.player.x = 0; s.player.invulnTimer = 30; s.weaponHeat = 0;
      const e = c.spawnEnemy('swarmer'); e.speed = 0; e.hp = e.maxHp = 1e5; e.x = c.getBarricadeX() + 12 + e.hw; e.y = c.clampEnemyY(e, 1e9);
      window.__t6 = e; window.__t6auto = s.autoFire; s.autoFire = true;
      return { x: e.x, y: e.y };
    });
    await sleep(1800);
    const r = await S(() => { const c = window.__c1k, s = c.state, e = window.__t6; const out = { hp: e.hp, aim: s.aimAngle, px: s.player.x, alive: s.enemies.includes(e) }; s.autoFire = window.__t6auto; s.enemies.length = 0; return out; });
    await shot('2d_wall_foot');
    return { ok: r.hp < 1e5, info: `szörny (${r0.x.toFixed(0)},${r0.y.toFixed(0)}), hős x=${r.px.toFixed(0)}, célzás ${r.aim.toFixed(3)} rad, szörny HP 100000->${Math.round(r.hp)}` };
  });
  await step('átméretezés: 844x390 -> 1366x768 -> player.y === deckY(), a víz teteje floorBotY()', async () => {
    await S(() => window.__c1k.setQuality('high')); // a víz a HD úton rajzolódik
    const vp0 = page.viewportSize();
    if (!touch) { // mobil (isMobile) kontextusban a Playwright nem tud ablakot méretezni – ott a saját méretén ellenőrzünk
      await page.setViewportSize({ width: 844, height: 390 }); await sleep(500);
      await page.setViewportSize({ width: 1366, height: 768 }); await sleep(600);
    } else await sleep(300);
    const r = await S(() => { const c = window.__c1k, s = c.state; return { y: s.player.y, d: c.deckY(), wt: s._waterTop, fb: c.floorBotY(), w: s.width, h: s.height }; });
    if (!touch) { await page.setViewportSize(vp0); await sleep(500); }
    const r2 = await S(() => { const c = window.__c1k, s = c.state; return { y: s.player.y, d: c.deckY() }; });
    await S(() => window.__c1k.setQuality('auto'));
    return { ok: r.y === r.d && r.wt === r.fb && r2.y === r2.d, info: `${r.w}x${r.h}: player.y=${r.y} deckY=${r.d}, víz teteje ${r.wt} floorBotY ${r.fb}; vissza: ${r2.y}/${r2.d}` };
  });
  await step('felmászás: barricadeHp=0, swarmer a falnál -> 2 s múlva e.y <= deckY()+2, a fedélzeten', async () => {
    const hp0 = await S(() => window.__c1k.state.barricadeHp);
    await S(() => {
      const c = window.__c1k, s = c.state; s.enemies.length = 0; s.barricadeHp = 0; s.player.invulnTimer = 30; window.__t6auto = s.autoFire; s.autoFire = false;
      const e = c.spawnEnemy('swarmer'); e.hp = e.maxHp = 1e5; e.x = c.getBarricadeX() + 14 + e.hw; e.y = c.clampEnemyY(e, 1e9); window.__t6 = e; window.__t6y0 = e.y;
    });
    await sleep(600);
    const mid = await S(() => { const c = window.__c1k, e = window.__t6; return { y: e.y, y0: window.__t6y0, d: c.deckY(), cl: e.climb || 0 }; }); // ~0,6 s: félúton (lineáris mászás)
    await sleep(100);
    await shot('2e_climb');
    await sleep(1300);
    const r = await S(() => { const c = window.__c1k, s = c.state, e = window.__t6; return { y: e.y, x: e.x, d: c.deckY(), bx: c.getBarricadeX(), on: !!e.onDeck, alive: s.enemies.includes(e) }; });
    await page.evaluate(h => { const s = window.__c1k.state; s.barricadeHp = h; s.autoFire = window.__t6auto; s.enemies.length = 0; }, hp0);
    const between = mid.y < mid.y0 - 1 && mid.y > mid.d + 1;
    return { ok: between && r.alive && r.y <= r.d + 2 && r.on && r.x <= r.bx + 1, info: `0,6 s: y=${mid.y.toFixed(1)} (start ${mid.y0.toFixed(1)}, deck ${mid.d}, climb ${mid.cl.toFixed(2)}); 2 s: e.y=${r.y.toFixed(1)} deckY=${r.d} x=${r.x.toFixed(1)} (fal ${r.bx}) fedélzeten=${r.on} él=${r.alive}` };
  });
  // T7: hajótornyok – 4 ágyúhely, 4 típus, mentésmigráció, ÉPÍTÉS fül
  await step('régi mentés: v18 (turretLevel 3, nincs slots) betöltve -> slots[0] = {mg, 3}', async () => {
    const r = await S(() => {
      const c = window.__c1k, s = c.state;
      localStorage.setItem('c1k_save', JSON.stringify({ v: 18, turretLevel: 3, coins: 900, wave: 4 }));
      const ok = c.loadGame();
      const s0 = JSON.stringify(s.slots[0]), n = s.slots.length, rest = s.slots.slice(1).every(x => x.type === null && x.lvl === 0);
      localStorage.removeItem('c1k_save'); for (let i = 0; i < 4; i++) s.slots[i] = { type: null, lvl: 0 };
      return { ok, s0, n, rest };
    });
    return { ok: r.ok && r.s0 === '{"type":"mg","lvl":3}' && r.n === 4 && r.rest, info: `loadGame=${r.ok} slots[0]=${r.s0} hossz=${r.n} többi üres=${r.rest}` };
  });
  await step('torony vásárlás: buySlot(1,tesla)+upgradeSlot(1) -> lvl 2, kredit -(320+520)', async () => {
    const r = await S(() => {
      const c = window.__c1k, s = c.state; s.coins = 5000;
      const b = c.buySlot(1, 'tesla'), again = c.buySlot(1, 'mg'), u = c.upgradeSlot(1);
      const out = { b, again, u, lvl: s.slots[1].lvl, type: s.slots[1].type, spent: 5000 - s.coins, defs: Object.keys(c.TURRET_DEFS).join(',') };
      s.slots[1].lvl = 4; out.u5 = c.upgradeSlot(1); s.slots[1] = { type: null, lvl: 0 };
      return out;
    });
    return { ok: r.b && !r.again && r.u && r.lvl === 2 && r.type === 'tesla' && r.spent === 840 && !r.u5 && r.defs === 'mg,laser,tesla,flame', info: JSON.stringify(r) };
  });
  await step('torony lő: 4 típus a 4 helyen, 5 swarmer -> 3 s alatt HP csökken, mind a 4 lő, nincs hiba', async () => {
    const e0 = errors.length;
    const hp0 = await S(() => {
      const c = window.__c1k, s = c.state, bx = c.getBarricadeX(), d = c.deckY(), fb = c.floorBotY();
      s.enemies.length = 0; s.projectiles.length = 0; s.player.invulnTimer = 30; window.__t7auto = s.autoFire; s.autoFire = false;
      ['mg', 'laser', 'tesla', 'flame'].forEach((t, i) => { s.slots[i] = { type: t, lvl: 2 }; });
      c.turretRt.forEach(r => { r.shots = 0; });
      for (let k = 0; k < 5; k++) { const e = c.spawnEnemy('swarmer'); e.hp = e.maxHp = 1e5; e.speed = 0; e.x = bx + 50 + k * 30; e.y = c.clampEnemyY(e, d + 30 + (fb - d - 60) * k / 4); }
      return s.enemies.reduce((a, e) => a + e.hp, 0);
    });
    await sleep(1500); await shot('2f_turrets');
    await sleep(1500);
    const r = await S(() => { const c = window.__c1k, s = c.state; return { hp: s.enemies.reduce((a, e) => a + e.hp, 0), n: s.enemies.length, shots: c.turretRt.map(x => x.shots) }; });
    await S(() => { const s = window.__c1k.state; s.enemies.length = 0; s.autoFire = window.__t7auto; for (let i = 0; i < 4; i++) s.slots[i] = { type: null, lvl: 0 }; });
    const newErr = errors.slice(e0);
    return { ok: r.hp < hp0 && r.shots.every(x => x > 0) && newErr.length === 0, info: `HP ${hp0}->${r.hp} (${r.n} szörny), lövések/hely ${r.shots.join(',')}` + (newErr.length ? '; ' + newErr[0].slice(0, 160) : '') };
  });
  await step('bolt fül: #tab-build kattintásra 4 helykártya (.slot-card)', async () => {
    await page.click('#btn-open-shop'); await page.waitForSelector('#menu-modal.active', { timeout: 3000 });
    await S(() => { window.__c1k.state.coins = 2000; window.__c1k.state.slots[2] = { type: 'laser', lvl: 1 }; });
    await page.click('#tab-build'); await sleep(200);
    const r = await S(() => ({ n: document.querySelectorAll('#modal-items .slot-card').length, t: document.getElementById('modal-items').textContent }));
    await shot('4c_build');
    await page.click('#menu-modal .tab-btn[data-tab="weapons"]');
    await page.click('#btn-back-game');
    await page.waitForFunction(() => !document.getElementById('menu-modal').classList.contains('active'), null, { timeout: 3000 });
    await S(() => { window.__c1k.state.slots[2] = { type: null, lvl: 0 }; });
    return { ok: r.n === 4 && /Géppuska/.test(r.t), info: `kártyák: ${r.n}` };
  });
  await step('riasztás szöveg: RONCS a sávban, „Roncs” a HUD-címkén és a bolt kártyáin', async () => {
    const r = await S(() => {
      const v = document.getElementById('hud-bar-txt').closest('.vit');
      return { alert: document.getElementById('alert-txt').textContent, lbl: (v.getAttribute('title') || '') + ' ' + (v.getAttribute('aria-label') || '') };
    });
    await page.click('#btn-open-shop'); await page.waitForSelector('#menu-modal.active', { timeout: 3000 });
    await page.click('#menu-modal .tab-btn[data-tab="barricade"]'); await sleep(150);
    const shop = await S(() => document.getElementById('menu-modal').textContent);
    await page.click('#menu-modal .tab-btn[data-tab="weapons"]');
    await page.click('#btn-back-game');
    await page.waitForFunction(() => !document.getElementById('menu-modal').classList.contains('active'), null, { timeout: 3000 });
    const ok = /RONCS/.test(r.alert) && /Roncs/.test(r.lbl) && /Roncs/.test(shop) && !/Barikád/i.test(shop);
    return { ok, info: `sáv="${r.alert}" címke="${r.lbl.trim()}" bolt: Roncs=${/Roncs/.test(shop)} Barikád=${/Barikád/i.test(shop)}` };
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

  await step('bolt megnyitás/zárás (#btn-open-shop / #btn-back-game)', async () => {
    await page.click('#btn-open-shop');
    await page.waitForSelector('#menu-modal.active', { timeout: 3000 });
    const paused = await S(() => window.__c1k.state.paused);
    await shot('4_shop');
    await page.click('#btn-back-game');
    await page.waitForFunction(() => !document.getElementById('menu-modal').classList.contains('active') && !window.__c1k.state.paused, null, { timeout: 3000 });
    // ESC is
    await page.keyboard.press('Escape'); await page.waitForSelector('#menu-modal.active', { timeout: 3000 });
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.getElementById('menu-modal').classList.contains('active'), null, { timeout: 3000 });
    return { ok: paused, info: paused ? 'játék szünetel a boltban' : 'a bolt nem állította meg a játékot' };
  });

  await step('betűméret: nyitott #menu-modal (mind a 4 fül)', async () => {
    await page.click('#btn-open-shop');
    await page.waitForSelector('#menu-modal.active', { timeout: 3000 });
    const bad = [];
    for (const tab of ['weapons', 'armor', 'barricade', 'build']) {
      await page.click(`#menu-modal .tab-btn[data-tab="${tab}"]`); await sleep(150);
      const f = await S(`(${FONT_PROBE.toString()})('#menu-modal', ${touch ? 13 : 15}, 12)`);
      if (f.length) bad.push(`${tab}: ` + f.slice(0, 6).join(', '));
      if (tab === 'weapons') await shot('4b_shop_big');
    }
    await page.click('#menu-modal .tab-btn[data-tab="weapons"]');
    await page.click('#btn-back-game');
    await page.waitForFunction(() => !document.getElementById('menu-modal').classList.contains('active'), null, { timeout: 3000 });
    return { ok: bad.length === 0, info: bad.length ? bad.join(' | ') : 'mind megfelel' };
  });
  await step(`betűméret: MENÜ lenyíló (#pause-screen, fő + beállítások) >= ${touch ? 13 : 15} px`, async () => {
    await page.click('#btn-pause');
    await page.waitForSelector('#btn-resume', { state: 'visible', timeout: 3000 });
    const bad = [];
    let f = await S(`(${FONT_PROBE.toString()})('#pause-screen', ${touch ? 13 : 15}, 12)`);
    if (f.length) bad.push('fő: ' + f.slice(0, 6).join(', '));
    await page.evaluate(() => document.querySelector('#pause-screen [data-pview="pv-settings"]').click()); await sleep(150);
    f = await S(`(${FONT_PROBE.toString()})('#pause-screen', ${touch ? 13 : 15}, 12)`);
    if (f.length) bad.push('beállítások: ' + f.slice(0, 6).join(', '));
    await shot('5c_pause_settings');
    await page.evaluate(() => document.querySelector('#pv-settings [data-pview="pv-main"]').click()); await sleep(100);
    await page.click('#btn-resume');
    await page.waitForFunction(() => !window.__c1k.state.paused, null, { timeout: 3000 });
    return { ok: bad.length === 0, info: bad.length ? bad.join(' | ') : 'mind megfelel' };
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

  await step('minden szörny: spawn + 1 s + damageEnemy(1e6), gibek nőnek, HD walk frame minden típusnál', async () => {
    const e0 = errors.length;
    await S(() => window.__c1k.setQuality('high'));
    const pre = await S(() => {
      const c = window.__c1k, s = c.state, keys = Object.keys(c.ENEMY_TYPES);
      const miss = keys.filter(k => !c.HD.frame('monsters', k, 'walk', 0));
      const mine = keys.map(k => { const e = c.spawnEnemy(k); e.x = s.width * 0.7; return e; });
      window.__t4 = mine; return { n: keys.length, miss, dmg: typeof c.damageEnemy };
    });
    await sleep(1000);
    const r = await S(() => {
      const c = window.__c1k, s = c.state, g0 = s.gibs.length + (s.corpses ? s.corpses.length : 0);
      let dead = 0; for (const e of window.__t4) if (e.hp > 0 && s.enemies.includes(e)) { c.damageEnemy(e, 1e6); dead++; }
      return { dead, g0, g1: s.gibs.length + (s.corpses ? s.corpses.length : 0), hd: c.useHD() };
    });
    await sleep(300);
    await shot('6a_all_monsters');
    await S(() => window.__c1k.setQuality('auto'));
    const errs = errors.slice(e0);
    return { ok: pre.dmg === 'function' && pre.miss.length === 0 && r.g1 > r.g0 && errs.length === 0,
      info: `${pre.n} típus, damageEnemy=${pre.dmg}, hiányzó frame: ${pre.miss.join(',') || '-'}, megölve ${r.dead}, gib ${r.g0}->${r.g1}, useHD=${r.hd}` + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });
  await step('darabolás: swarmer + spitter dismember() HD módban hiba nélkül', async () => {
    const e0 = errors.length;
    await S(() => window.__c1k.setQuality('high'));
    await sleep(300); // a render a következő képkockán vált HD-re
    const r = await S(() => {
      const c = window.__c1k, out = [], R = Math.random;
      // determinisztikus: a véletlen 0.1 -> lefejezés (swarmer), 0.1 majd 0.9 -> kettéhasadás (spitter)
      for (const [k, seq] of [['swarmer', [0.1]], ['spitter', [0.1, 0.9]]]) {
        const e = c.spawnEnemy(k); e.x = c.state.width * 0.6; c.state.gibs.length = 0;
        const sp = c.enemyGoreSprite ? c.enemyGoreSprite(e) : c.getEnemySprite(k, 0);
        let n = 0; Math.random = () => (n < seq.length ? seq[n++] : seq[seq.length - 1]);
        try { const res = c.dismember(e, sp, 1, '#7a1f2b'); Math.random = R; const hdG = c.state.gibs.filter(g => g.img && g.img._hd).length; out.push(`${k} ${res ? 'darabolva' : 'NEM'} gib=${c.state.gibs.length} hd=${hdG}` + (res && hdG ? '' : ' :HIBA')); }
        catch (err) { Math.random = R; out.push(k + ': ' + err.message); }
        c.state.enemies.splice(c.state.enemies.indexOf(e), 1);
      }
      Math.random = R;
      return { out, hd: c.useHD(), gs: typeof c.enemyGoreSprite };
    });
    await sleep(200);
    await S(() => window.__c1k.setQuality('auto'));
    const errs = errors.slice(e0);
    return { ok: errs.length === 0 && r.gs === 'function' && !r.out.some(s => /:/.test(s)), info: `${r.out.join('; ')} useHD=${r.hd} enemyGoreSprite=${r.gs}` + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });

  // T5: HD főhős, forgó kar, a lövedék a fegyver torkolatából indul
  const fireOnce = (id) => S(`(() => {
    const c = window.__c1k, s = c.state;
    if (!s.unlockedWeapons.includes('${id}')) s.unlockedWeapons.push('${id}');
    c.selectWeapon('${id}'); s.fireCooldown = 0; s.weaponHeat = 0; s.paused = false;
    const n0 = s.projectiles.length; c.fireWeapon();
    const p = s.projectiles[n0] || null, m = c.muzzlePoint();
    return { p: p ? { kind: p.kind, x: p.x, y: p.y, sx: p.sx, sy: p.sy, pts: p.pts ? p.pts[0] : null } : null, m, cur: s.currentWeaponId };
  })()`);
  await step('torkolat: pulse_rifle lövedék kezdőpontja <= 12 px a muzzlePoint()-tól (HD)', async () => {
    const e0 = errors.length;
    await S(() => window.__c1k.setQuality('high'));
    await page.waitForFunction(() => window.__c1k.useHD(), null, { timeout: 3000 }).catch(() => {});
    await S(() => { const s = window.__c1k.state; s.enemies.length = 0; s.aimAngle = -0.4; s.padAim = -0.4; });
    const r = await fireOnce('pulse_rifle');
    await S(() => { window.__c1k.state.padAim = null; });
    const d = r.p ? Math.hypot(r.p.x - r.m.x, r.p.y - r.m.y) : 1e9;
    const sh = await S(() => window.__c1k.shoulderPoint());
    const errs = errors.slice(e0);
    return { ok: r.cur === 'pulse_rifle' && d <= 12 && Math.hypot(r.m.x - sh.x, r.m.y - sh.y) > 20 && errs.length === 0,
      info: `fegyver ${r.cur}, lövedék (${r.p && r.p.x.toFixed(1)},${r.p && r.p.y.toFixed(1)}), torkolat (${r.m.x.toFixed(1)},${r.m.y.toFixed(1)}), váll (${sh.x.toFixed(1)},${sh.y.toFixed(1)}), eltérés ${d.toFixed(1)} px` + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });
  await step('minden fegyver: 26 kiválasztás + 1 lövés + drawPlayer, HD frame mindegyikre', async () => {
    const e0 = errors.length;
    const ids = await S(() => window.__c1k.WEAPONS.map(w => w.id));
    const miss = [], bad = [];
    for (const id of ids) {
      const r = await fireOnce(id);
      if (r.cur !== id) bad.push(id + ':nem választható');
      const ok = await S(`(() => { const c = window.__c1k; return { fr: !!c.HD.frame('weapons', '${id}', 'main', 0), dp: c.drawPlayer() }; })()`);
      if (!ok.fr) miss.push(id);
      if (ok.dp !== 'hd') bad.push(id + ':rajz=' + ok.dp);
    }
    await sleep(150);
    await shot('7a_weapons');
    const errs = errors.slice(e0);
    return { ok: ids.length === 26 && miss.length === 0 && bad.length === 0 && errs.length === 0,
      info: `${ids.length} fegyver, hiányzó HD: ${miss.join(',') || '-'}, hibás: ${bad.join(',') || '-'}` + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });
  await step('páncélok: armorTier 0–7 × minden hős-állapot -> drawPlayer() hiba nélkül, HD', async () => {
    const e0 = errors.length;
    const r = await S(() => {
      const c = window.__c1k, s = c.state, t0 = s.armorTier, out = [], anims = new Set();
      const setups = { idle: () => {}, fire: () => { s.heroFireT = s.time; }, walk: () => { s.player.moving = true; }, hit: () => { s.heroHitT = s.time; }, fear: () => { s.fear = 95; }, adren: () => { s.adrenTime = 7.9; }, grenade: () => { s.heroGrenT = s.time; } };
      for (let t = 0; t <= 7; t++) {
        s.armorTier = t;
        for (const k of Object.keys(setups)) {
          const save = { f: s.fear, a: s.adrenTime, m: s.player.moving, h: s.heroHitT, g: s.heroGrenT, fi: s.heroFireT };
          s.heroFireT = s.heroHitT = s.heroGrenT = -99; s.fear = 0; s.adrenTime = 0; s.player.moving = false;
          setups[k]();
          try { const a = c.heroAnim(); anims.add(a.anim); const dp = c.drawPlayer(); if (dp !== 'hd') out.push(`t${t}/${k}:${dp}`); if (a.anim !== k) out.push(`t${t}/${k}:anim=${a.anim}`); }
          catch (err) { out.push(`t${t}/${k}: ${err.message}`); }
          Object.assign(s, { fear: save.f, adrenTime: save.a, heroHitT: save.h, heroGrenT: save.g, heroFireT: save.fi }); s.player.moving = save.m;
        }
      }
      s.armorTier = t0;
      return { out, anims: [...anims] };
    });
    const errs = errors.slice(e0);
    return { ok: r.out.length === 0 && errs.length === 0, info: `állapotok: ${r.anims.join(',')}` + (r.out.length ? '; hibák: ' + r.out.slice(0, 6).join(' | ') : '') + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });

  await step('low mód: 3 s játék hiba nélkül, useHD() hamis', async () => {
    const e0 = errors.length;
    await S(() => window.__c1k.setQuality('low'));
    await sleep(3000);
    const r = await S(() => ({ hd: window.__c1k.useHD(), run: window.__c1k.state.running, w: document.getElementById('gameBuf').width, dp: window.__c1k.drawPlayer ? window.__c1k.drawPlayer() : 'px' }));
    await shot('5b_low');
    await S(() => window.__c1k.setQuality('auto'));
    await page.waitForFunction(() => window.__c1k.useHD(), null, { timeout: 3000 }).catch(() => {});
    const errs = errors.slice(e0);
    return { ok: !r.hd && r.run && r.dp === 'px' && errs.length === 0, info: `useHD=${r.hd}, puffer szél. ${r.w}, hős=${r.dp}` + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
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
    if (!touch) {
      const hd = await S(() => window.__c1k.useHD());
      rec('asztali stressz-FPS >= 50 HD módban', hd && avg >= 50, `useHD=${hd}, átlag ${avg}, min ${min}`);
    }
    const log = await page.evaluate(() => [...document.querySelectorAll('#dg-log .dg-row b')].map(b => b.textContent.trim()));
    const bad = log.filter(c => /^E[1-6]\d\d$/.test(c));
    rec('nincs E100-E600 hibakód a naplóban', bad.length === 0, bad.length ? bad.join(',') : 'napló tiszta' + (log.length ? ` (${log.join(',')})` : ''));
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
    await sleep(600);
    const pre = await page.evaluate(() => ({ ready: window.__c1k.HD.ready, hd: window.__c1k.useHD(), n: window.__c1k.state.enemies.length, sp: window.__c1k.getEnemySprite(window.__c1k.state.enemies[0].typeKey, 0) instanceof HTMLCanvasElement }));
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
