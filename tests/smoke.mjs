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
const results = []; // {profile, name, ok, info}
// v19: látható szöveges elemek tényleges betűmérete (a CSS zoom és transform is beleszámít). Címke = kisebb küszöb.
const LABEL_SEL = '.hud-label, .lbl, .hb-cap, .badge-alert, .wslot .k, .ico-pad .pn, .ico-pad .ps, #menu-modal .item-stats, #menu-modal .item-stats *, #menu-modal .sbar, #menu-modal .sbar *, #menu-modal .wtags span, #menu-modal .cine-tag, #menu-modal .up-btn, #menu-modal .up-btn *';
function fontProbe([scope, labelSel]) {
  const out = [];
  for (const el of document.querySelectorAll(scope)) {
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    let k = el.currentCSSZoom || 1; // halmozott CSS zoom
    for (let p = el; p && p.nodeType === 1; p = p.parentElement) { const t = getComputedStyle(p).transform; if (t && t !== 'none') { const m = new DOMMatrix(t); k *= Math.hypot(m.a, m.b); } }
    out.push({ fs: +(parseFloat(cs.fontSize) * k).toFixed(1), lbl: el.matches(labelSel), t: (el.id ? '#' + el.id : el.className || el.tagName) + ' "' + el.textContent.trim().slice(0, 18) + '"' });
  }
  return out;
}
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
  await step('főmenü háttér: a koncepciókép kirajzolva (HD.ready)', async () => {
    await page.waitForFunction(() => document.getElementById('menu-bg') && document.getElementById('menu-bg').classList.contains('on'), null, { timeout: 4000 });
    const r = await S(() => {
      const c = document.getElementById('menu-bg'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let sum = 0, n = 0; for (let i = 0; i < d.length; i += 64) { sum += d[i] + d[i + 1] + d[i + 2]; n++; }
      const rc = c.getBoundingClientRect();
      return { avg: sum / n / 3, w: rc.width, h: rc.height };
    });
    return { ok: r.avg > 12 && r.w >= 300, info: `átlag fényerő ${r.avg.toFixed(1)}, méret ${r.w.toFixed(0)}x${r.h.toFixed(0)}` };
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

  const minBody = touch ? 13 : 15, minLbl = 12;
  const judgeFonts = list => {
    const bad = list.filter(x => x.fs < (x.lbl ? minLbl : minBody) - 0.05);
    const min = list.length ? Math.min(...list.map(x => x.fs)) : 0;
    return { bad, min };
  };
  await step(`betűméret HUD: szöveg >= ${touch ? 13 : 15} px, címke >= 12 px`, async () => {
    const list = await page.evaluate(fontProbe, ['#hud-top *, #hud-vitals *, #bottom-bar *, #left-action-pad *, #alert-banner *', LABEL_SEL]);
    const { bad, min } = judgeFonts(list);
    return { ok: list.length >= 8 && bad.length === 0, info: `${list.length} elem, legkisebb ${min} px` + (bad.length ? '; kicsi: ' + bad.slice(0, 5).map(b => b.fs + 'px ' + b.t).join(', ') : '') };
  });
  await step('hud átfedés: panelek, gombok, fegyversáv nem fedik egymást', async () => {
    const r = await S(() => {
      const vis = el => { const c = getComputedStyle(el), r = el.getBoundingClientRect(); return c.display !== 'none' && c.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
      const pick = sel => [...document.querySelectorAll(sel)].filter(vis).map(el => { const r = el.getBoundingClientRect(); return { id: el.id || el.className.split(' ')[0], x: r.left, y: r.top, w: r.width, h: r.height }; });
      const bs = pick('#hud-top .hud-panel, #hud-top button, #hud-vitals, #left-action-pad .pad-btn, #btn-fire, #bottom-bar .wslot, #bottom-bar .ab-pill, #desktop-hint, #ver-tag');
      const vw = innerWidth, vh = innerHeight, probs = [];
      for (const b of bs) if (b.x < -0.5 || b.y < -0.5 || b.x + b.w > vw + 0.5 || b.y + b.h > vh + 0.5) probs.push(b.id + ' kilóg');
      for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
        const a = bs[i], c = bs[j];
        if (a.x < c.x + c.w - 0.5 && c.x < a.x + a.w - 0.5 && a.y < c.y + c.h - 0.5 && c.y < a.y + a.h - 0.5) probs.push(`${a.id} átfed ${c.id}`);
      }
      return { n: bs.length, probs };
    });
    return { ok: r.n >= 6 && r.probs.length === 0, info: `${r.n} elem` + (r.probs.length ? '; ' + r.probs.slice(0, 6).join(', ') : '') };
  });
  await step('riasztás: roncs 30% alatt -> RONCS sáv látszik', async () => {
    const hp0 = await S(() => { const s = window.__c1k.state, h = s.barricadeHp; s.barricadeHp = 1; return h; });
    await page.waitForFunction(() => getComputedStyle(document.getElementById('alert-banner')).display !== 'none', null, { timeout: 2000 }).catch(() => {});
    const r = await S(() => { const el = document.getElementById('alert-banner'); return { vis: getComputedStyle(el).display !== 'none', t: el.textContent.trim(), emoji: /[\u2600-\u27bf\u{1F300}-\u{1FAFF}]/u.test(el.textContent), svg: !!el.querySelector('svg') }; });
    await shot('3c_alert');
    await page.evaluate(h => { window.__c1k.state.barricadeHp = h; }, hp0);
    await page.waitForFunction(() => getComputedStyle(document.getElementById('alert-banner')).display === 'none', null, { timeout: 2000 }).catch(() => {});
    const off = await S(() => getComputedStyle(document.getElementById('alert-banner')).display === 'none');
    return { ok: r.vis && /RONCS/.test(r.t) && r.svg && !r.emoji && off, info: `látszik=${r.vis}, szöveg "${r.t}", svg=${r.svg}, visszaállás után rejtve=${off}` };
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
    // v19: betűméret a bolt minden fülén
    const tabs = await page.$$('#menu-modal .tab-btn');
    let all = [];
    for (let i = 0; i < tabs.length; i++) { await tabs[i].click(); await sleep(150); all = all.concat(await page.evaluate(fontProbe, ['#menu-modal *', LABEL_SEL])); if (i === tabs.length - 1) await shot('4b_shop_last'); }
    if (tabs.length) await tabs[0].click();
    const fj = judgeFonts(all);
    rec(`betűméret bolt (${tabs.length} fül): szöveg >= ${minBody} px, címke >= 12 px`, all.length >= 10 && fj.bad.length === 0, `${all.length} elem, legkisebb ${fj.min} px` + (fj.bad.length ? '; kicsi: ' + fj.bad.slice(0, 5).map(b => b.fs + 'px ' + b.t).join(', ') : ''));
    await page.click('#btn-back-game');
    await page.waitForFunction(() => !document.getElementById('menu-modal').classList.contains('active') && !window.__c1k.state.paused, null, { timeout: 3000 });
    // ESC is
    await page.keyboard.press('Escape'); await page.waitForSelector('#menu-modal.active', { timeout: 3000 });
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.getElementById('menu-modal').classList.contains('active'), null, { timeout: 3000 });
    return { ok: paused, info: paused ? 'játék szünetel a boltban' : 'a bolt nem állította meg a játékot' };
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

  await step('minden szörny: 19 típus HD-ben látszik, megölve gibek, nincs hiba', async () => {
    const e0 = errors.length;
    await S(() => window.__c1k.setQuality('high'));
    await page.waitForFunction(() => window.__c1k.useHD(), null, { timeout: 3000 }).catch(() => {});
    const r0 = await S(() => {
      const c = window.__c1k, s = c.state, ks = Object.keys(c.ENEMY_TYPES), miss = ks.filter(k => !c.HD.frame('monsters', k, 'walk', 0));
      for (const e of s.enemies) e.hp = 0;
      ks.forEach((k, i) => { const e = c.spawnEnemy(k); e.x = s.width * (0.42 + 0.55 * ((i % 7) / 6)); e.y = s.height * (0.3 + 0.2 * Math.floor(i / 7)); e.hp = e.maxHp * (i % 2 ? 0.4 : 1); if (k === 'boss') e.x = s.width * 0.8; });
      return { n: ks.length, miss };
    });
    await sleep(1000);
    await shot('5c_monsters');
    const ov = await S(() => {
      const bh = document.getElementById('boss-hud'), r = bh.getBoundingClientRect(), out = [];
      if (!bh.classList.contains('active')) return ['boss-hud nem aktív'];
      for (const el of document.querySelectorAll('#hud-top .hud-panel, #hud-top button, #alert-banner')) {
        const q = el.getBoundingClientRect(); if (!q.width || getComputedStyle(el).display === 'none') continue;
        if (r.left < q.right - 0.5 && q.left < r.right - 0.5 && r.top < q.bottom - 0.5 && q.top < r.bottom - 0.5) out.push('boss-hud átfed ' + (el.id || el.className));
      }
      return out;
    });
    rec('főellenség-csík nem fedi a felső HUD-ot és a riasztást', ov.length === 0, ov.join(', ') || 'rendben');
    const r1 = await S(() => {
      const c = window.__c1k, s = c.state, g0 = s.gibs.length + s.corpses.length;
      let hd = 0; for (const e of s.enemies) if (e._eyes && e._eyes.length) hd++;
      const orig = s.enemies.filter(e => e.hp > 0);
      for (const e of orig) c.damageEnemy(e, 1e6, true);
      return { g0, g1: s.gibs.length + s.corpses.length, left: orig.filter(e => e.hp > 0).length, hd: c.useHD() };
    });
    await sleep(600);
    await shot('5d_gore');
    const errs = errors.slice(e0);
    return { ok: r0.n === 19 && !r0.miss.length && r1.hd && r1.g1 > r1.g0 && r1.left === 0 && errs.length === 0, info: `${r0.n} típus, hiányzó frame: ${r0.miss.join(',') || '-'}, gib+tetem ${r1.g0}->${r1.g1}, élő ${r1.left}` + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });
  await step('darabolás: swarmer + spitter dismember HD gore-ral, hiba nélkül', async () => {
    const r = await S(() => {
      const c = window.__c1k, out = [];
      for (const k of ['swarmer', 'spitter']) {
        const e = c.spawnEnemy(k); e.x = c.state.width * 0.6;
        const sp = c.enemyGoreSprite(e); let ok = false;
        for (let i = 0; i < 60 && !ok; i++) ok = c.dismember(e, sp, 1, '#a00010');
        e.hp = 0; out.push(k + ':' + ok + ':' + sp.width + 'x' + sp.height);
      }
      return out;
    });
    return { ok: r.every(x => x.split(':')[1] === 'true'), info: r.join(', ') };
  });

  await step('torkolat: pulse_rifle lövedéke a muzzlePoint()-ból indul (<= 12 px)', async () => {
    const r = await S(() => {
      const c = window.__c1k, s = c.state;
      if (!s.unlockedWeapons.includes('pulse_rifle')) s.unlockedWeapons.push('pulse_rifle');
      c.selectWeapon('pulse_rifle'); s.fireCooldown = 0; s.weaponHeat = 0;
      const n0 = s.projectiles.length, m = c.muzzlePoint(); c.fireWeapon();
      const p = s.projectiles[n0]; if (!p) return { d: -1, has: !!c.muzzlePoint };
      const px = p.x ?? p.sx ?? (p.pts && p.pts[0][0]), py = p.y ?? p.sy ?? (p.pts && p.pts[0][1]);
      return { d: Math.hypot(px - m.x, py - m.y), kind: p.kind, hd: c.useHD(), m: [Math.round(m.x), Math.round(m.y)], pl: [Math.round(s.player.x), Math.round(s.player.y)] };
    });
    return { ok: r.d >= 0 && r.d <= 12, info: `távolság ${r.d >= 0 ? r.d.toFixed(1) : 'nincs lövedék'} px (${r.kind}), torkolat ${r.m}, katona ${r.pl}, hd=${r.hd}` };
  });
  await step('minden fegyver: 26 fegyver HD képpel, egy-egy lövés hiba nélkül', async () => {
    const e0 = errors.length;
    const r = await S(() => {
      const c = window.__c1k, s = c.state, ids = c.WEAPONS.map(w => w.id), miss = [], noShot = [];
      for (const id of ids) {
        if (!c.HD.frame('weapons', id, 'main', 0)) miss.push(id);
        if (!s.unlockedWeapons.includes(id)) s.unlockedWeapons.push(id);
        c.selectWeapon(id); s.fireCooldown = 0; s.weaponHeat = 0;
        const n0 = s.projectiles.length, t0 = s.shotT; c.fireWeapon();
        if (s.projectiles.length <= n0 && s.shotT === t0) noShot.push(id);
        c.drawPlayer();
      }
      return { n: ids.length, miss, noShot };
    });
    await sleep(300);
    await shot('5e_weapon');
    const errs = errors.slice(e0);
    return { ok: r.n >= 26 && !r.miss.length && !r.noShot.length && errs.length === 0, info: `${r.n} fegyver, HD kép hiányzik: ${r.miss.join(',') || '-'}, nem lőtt: ${r.noShot.join(',') || '-'}` + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });
  await step('páncélok: 0–7. páncél HD rajza hiba nélkül', async () => {
    const e0 = errors.length, tiers = [];
    for (let t = 0; t <= 7; t++) {
      tiers.push(await page.evaluate(t => { const c = window.__c1k, s = c.state; s.armorTier = t; c.drawPlayer(); return !!c.HD.frame('hero', 't' + t, 'idle', 0); }, t));
      if (t === 0 || t === 4 || t === 6) { await sleep(250); await shot('5f_armor' + t); }
    }
    await S(() => { window.__c1k.state.armorTier = 0; window.__c1k.selectWeapon('pipe_shotgun'); });
    const errs = errors.slice(e0);
    return { ok: tiers.every(Boolean) && errs.length === 0, info: `HD kép: ${tiers.map((b, i) => i + ':' + (b ? 'ok' : 'nincs')).join(' ')}` + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });

  await step('fedélzet: W/S nem mozdít függőlegesen, D-re jobbra lép', async () => {
    await S(() => { const s = window.__c1k.state; s.player.x = 100; for (const e of s.enemies) e.hp = 0; });
    await page.keyboard.down('KeyW'); await sleep(500); await page.keyboard.up('KeyW');
    await page.keyboard.down('KeyS'); await sleep(500); await page.keyboard.up('KeyS');
    const a = await S(() => ({ y: window.__c1k.state.player.y, d: window.__c1k.deckY(), x: window.__c1k.state.player.x }));
    await page.keyboard.down('KeyD'); await sleep(400); await page.keyboard.up('KeyD');
    const x2 = await S(() => window.__c1k.state.player.x);
    return { ok: a.y === a.d && x2 > a.x + 5, info: `y=${a.y} deckY=${a.d}, x ${a.x.toFixed(0)}->${x2.toFixed(0)}` };
  });
  await step('célzás határ: jobb felső és jobb alsó sarok -> [AIM_MIN, AIM_MAX]', async () => {
    const vp = page.viewportSize(), out = [];
    for (const [x, y] of [[vp.width - 4, 4], [vp.width - 4, vp.height - 4]]) {
      await page.mouse.move(x - 40, y + (y < 10 ? 20 : -20)); await page.mouse.move(x, y); await sleep(450);
      out.push(await S(() => { const c = window.__c1k; c.state.mouse.t = c.state.time; return { a: c.state.aimAngle, lo: c.AIM_MIN, hi: c.AIM_MAX }; }));
    }
    const ok = out.every(o => o.a >= o.lo - 1e-6 && o.a <= o.hi + 1e-6) && out[1].a < 0.5;
    return { ok, info: out.map(o => o.a.toFixed(2)).join(' / ') + ` (határ ${out[0].lo.toFixed(2)}…${out[0].hi.toFixed(2)})` };
  });
  if (!prof.opts.isMobile) await step('átméretezés: 844x390 -> 1366x768, katona a fedélzeten, víz a floorBotY()-nál', async () => { // mobil-emulációban a nézet nem méretezhető át
    const vp0 = page.viewportSize();
    await page.setViewportSize({ width: 844, height: 390 }); await sleep(400);
    await page.setViewportSize({ width: 1366, height: 768 }); await sleep(600);
    const r = await S(() => { const c = window.__c1k; return { y: c.state.player.y, d: c.deckY(), wy: c.state.waterY, fb: c.floorBotY(), hd: c.useHD() }; });
    await shot('5g_resize');
    await page.setViewportSize(vp0); await sleep(400);
    return { ok: r.y === r.d && (!r.hd || r.wy === r.fb), info: `y=${r.y} deckY=${r.d}, víz ${r.wy} / floorBotY ${r.fb}` };
  });
  await step('felmászás: áttört roncsnál a szörny 2 s alatt a fedélzetre ér', async () => {
    const e0 = errors.length;
    await S(() => { const c = window.__c1k, s = c.state; s.barricadeHp = Math.round(s.barricadeMaxHp * 0.25); });
    await sleep(300); await shot('5h_wreck_crit');
    const id = await S(() => {
      const c = window.__c1k, s = c.state; for (const e of s.enemies) e.hp = 0;
      s.barricadeHp = 0; s.player.x = 60; s.player.invulnTimer = 99;
      const e = c.spawnEnemy('swarmer'); e.x = c.wreckRect().x1 + e.hw + 2; e.y = s.height * 0.7; e.maxHp = e.hp = 1e6; e._probe = 1; return true;
    });
    await sleep(1000); await shot('5i_climb');
    await sleep(1000);
    const r = await S(() => { const c = window.__c1k, s = c.state, e = s.enemies.find(q => q._probe); const o = e ? { y: e.y, d: c.deckY(), deck: !!e.onDeck } : null; if (e) e.hp = 0; s.player.invulnTimer = 0; s.barricadeHp = s.barricadeMaxHp; return o; });
    const errs = errors.slice(e0);
    void id;
    return { ok: !!r && r.y <= r.d + 2 && errs.length === 0, info: r ? `y=${r.y.toFixed(1)} deckY=${r.d} fedélzeten=${r.deck}` : 'a szörny eltűnt' + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });

  await step('régi mentés: v18 turretLevel 3 -> slots[0] = mg/3', async () => {
    const r = await S(() => { const o = window.__c1k.migrateSlots(JSON.parse(JSON.stringify({ wave: 4, turretLevel: 3, coins: 10 }))); return { s0: o.slots[0], n: o.slots.length, t: o.turretLevel }; });
    return { ok: r.n === 4 && r.s0.type === 'mg' && r.s0.lvl === 3 && r.t === 3, info: `slots[0]=${r.s0.type}/${r.s0.lvl}, ${r.n} hely, turretLevel megmaradt=${r.t}` };
  });
  await step('torony vásárlás: tesla telepítés + fejlesztés = 320 + 520 Cr', async () => {
    const r = await S(() => {
      const c = window.__c1k, s = c.state; for (let i = 0; i < 4; i++) c.sellSlot(i);
      s.coins = 5000; const b = c.buySlot(1, 'tesla'), u = c.upgradeSlot(1);
      return { b, u, lvl: s.slots[1].lvl, spent: 5000 - s.coins, dup: c.buySlot(1, 'mg') };
    });
    return { ok: r.b && r.u && r.lvl === 2 && r.spent === 840 && !r.dup, info: `telepítve=${r.b}, fejlesztve=${r.u}, szint ${r.lvl}, költés ${r.spent} Cr, foglalt helyre vétel=${r.dup}` };
  });
  await step('torony lő: 4 típus a 4 helyen, 5 swarmer HP-ja 3 s alatt csökken', async () => {
    const e0 = errors.length;
    const hp0 = await S(() => {
      const c = window.__c1k, s = c.state; for (const e of s.enemies) e.hp = 0;
      for (let i = 0; i < 4; i++) c.sellSlot(i);
      s.coins = 99999; ['mg', 'laser', 'tesla', 'flame'].forEach((t, i) => { c.buySlot(i, t); c.upgradeSlot(i); });
      s.barricadeHp = s.barricadeMaxHp; s.player.invulnTimer = 99;
      const W = c.wreckRect(); window.__tw = [];
      for (let k = 0; k < 5; k++) { const e = c.spawnEnemy('swarmer'); e.x = W.x1 + 70 + k * 40; e.y = s.height * (0.45 + 0.08 * k); e.maxHp = e.hp = 5000; e.speed = 0; window.__tw.push(e); }
      return window.__tw.reduce((a, e) => a + e.hp, 0);
    });
    await sleep(1500); await shot('5j_turrets');
    await sleep(1500);
    const r = await S(() => { const c = window.__c1k, s = c.state, hp = window.__tw.reduce((a, e) => a + Math.max(0, e.hp), 0); for (const e of window.__tw) e.hp = 0; s.player.invulnTimer = 0; return { hp, sl: s.slots.map(x => x.type + x.lvl).join(',') }; });
    const errs = errors.slice(e0);
    return { ok: r.hp < hp0 && errs.length === 0, info: `HP ${hp0} -> ${Math.round(r.hp)}, helyek ${r.sl}` + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });
  await step('bolt fül: #tab-build -> 4 ágyúhely-kártya', async () => {
    await page.click('#btn-open-shop');
    await page.waitForSelector('#menu-modal.active', { timeout: 3000 });
    const has = await page.$('#tab-build');
    if (has) await page.click('#tab-build');
    await sleep(200);
    const n = await page.$$eval('#modal-items .build-slot', els => els.length);
    await shot('5k_build_tab');
    await page.click('#btn-back-game');
    await page.waitForFunction(() => !document.getElementById('menu-modal').classList.contains('active'), null, { timeout: 3000 });
    await S(() => { const c = window.__c1k; for (let i = 0; i < 4; i++) c.sellSlot(i); c.state.coins = 0; });
    return { ok: !!has && n === 4, info: `#tab-build=${!!has}, kártyák ${n}` };
  });

  await step('csapda lerakás: spike barX+100 -> true, -120 Cr; 7. lerakás false; tiltott hely false', async () => {
    const r = await S(() => {
      const c = window.__c1k, s = c.state; s.traps.length = 0; for (const e of s.enemies) e.hp = 0;
      s.unlockedTraps.add('spike'); s.coins = 1000;
      const bx = c.getBarricadeX(), mid = Math.round((c.floorTopY() + c.floorBotY()) / 2);
      const ok1 = c.placeTrap('spike', bx + 100, mid), spent = 1000 - s.coins;
      s.coins = 99999; let n = 1;
      for (let k = 1; k < 6; k++) if (c.placeTrap('spike', bx + 100 + k * 50, mid)) n++;
      const seventh = c.placeTrap('spike', bx + 100, mid + 60);
      s.traps.length = 0;
      const bad1 = c.placeTrap('spike', 10, mid), bad2 = c.placeTrap('spike', bx - 20, mid), bad3 = c.placeTrap('spike', s.width * 0.9, mid);
      s.coins = 0;
      return { ok1, spent, n, seventh, bad1, bad2, bad3 };
    });
    rec('csapda limit: a 7. lerakás false', r.n === 6 && r.seventh === false, `lerakva ${r.n}, 7.=${r.seventh}`);
    rec('csapda tiltott hely: x=10, a roncs mögött, a 70%-on túl -> false', !r.bad1 && !r.bad2 && !r.bad3, `x=10:${r.bad1}, roncs mögött:${r.bad2}, 90%:${r.bad3}`);
    return { ok: r.ok1 === true && r.spent === 120, info: `lerakva=${r.ok1}, költés ${r.spent} Cr` };
  });
  await step('kerítés megállít: 1,5 s múlva x <= kerítés.x + 30, a kerítés HP-ja csökken', async () => {
    const e0 = errors.length;
    await S(() => {
      const c = window.__c1k, s = c.state; s.traps.length = 0; for (const e of s.enemies) e.hp = 0;
      s.unlockedTraps.add('fence'); s.coins = 1000; s.barricadeHp = s.barricadeMaxHp; window.__af = s.autoFire; s.autoFire = false;
      const bx = c.getBarricadeX(), mid = Math.round((c.floorTopY() + c.floorBotY()) / 2);
      c.placeTrap('fence', bx + 140, mid);
      const e = c.spawnEnemy('swarmer'); e.x = bx + 220; e.y = mid - e.foot; e.maxHp = e.hp = 1e6; e._fz = 1; e.attackCooldown = 0.1; window.__fz = e;
    });
    await sleep(1500); await shot('5l_fence');
    const r = await S(() => { const s = window.__c1k.state, t = s.traps[0], e = window.__fz; const o = { ex: e.x, tx: t ? t.x : null, hp: t ? t.hp : 0, max: t ? t.maxHp : 0 }; e.hp = 0; s.traps.length = 0; s.coins = 0; s.autoFire = window.__af; return o; });
    const errs = errors.slice(e0);
    return { ok: r.tx != null && r.ex <= r.tx + 30 && r.hp < r.max && errs.length === 0, info: `szörny x ${r.ex.toFixed(1)}, kerítés x ${r.tx}, HP ${r.hp}/${r.max}` + (errs.length ? '; ' + errs[0].slice(0, 160) : '') };
  });
  await step('akna: a rálépő swarmer meghal, az akna eltűnik', async () => {
    await S(() => {
      const c = window.__c1k, s = c.state; s.traps.length = 0; for (const e of s.enemies) e.hp = 0;
      s.unlockedTraps.add('mine'); s.coins = 1000;
      const bx = c.getBarricadeX(), mid = Math.round((c.floorTopY() + c.floorBotY()) / 2);
      window.__af = s.autoFire; s.autoFire = false; c.placeTrap('mine', bx + 160, mid);
      const e = c.spawnEnemy('swarmer'); e.x = bx + 165; e.y = mid - e.foot; window.__mn = e;
    });
    await sleep(500);
    const r = await S(() => { const s = window.__c1k.state, o = { hp: window.__mn.hp, n: s.traps.length }; s.coins = 0; s.autoFire = window.__af; return o; });
    return { ok: r.hp <= 0 && r.n === 0, info: `szörny HP ${Math.round(r.hp)}, csapdák ${r.n}` };
  });
  await step('építési mód szünetben: P -> buildMode null, timeScale 1', async () => {
    const a = await S(() => { const c = window.__c1k; const ok = c.enterBuild(); return { ok, bm: !!c.state.buildMode, ts: c.state.timeScale }; });
    await shot('5m_build');
    await page.keyboard.press('KeyP'); await sleep(150);
    const b = await S(() => ({ bm: window.__c1k.state.buildMode, ts: window.__c1k.state.timeScale, p: window.__c1k.state.paused }));
    await page.keyboard.press('KeyP'); await page.waitForFunction(() => !window.__c1k.state.paused, null, { timeout: 3000 });
    return { ok: a.ok && a.bm && Math.abs(a.ts - 1 / 3) < 1e-6 && b.bm === null && b.ts === 1 && b.p, info: `be: ${a.bm} (×${a.ts.toFixed(2)}), P után: buildMode=${b.bm}, timeScale=${b.ts}` };
  });
  await step('ÉPÍT gomb: látható, >= 44x44, nem fedi a TŰZ gombot', async () => {
    const r = await S(() => {
      const b = document.getElementById('btn-build'), q = b && b.getBoundingClientRect(), f = document.getElementById('btn-fire'), fr = f.getBoundingClientRect();
      const vis = !!q && q.width > 0 && getComputedStyle(b).display !== 'none' && getComputedStyle(b).visibility !== 'hidden';
      const fvis = fr.width > 0 && getComputedStyle(f).display !== 'none' && getComputedStyle(f.parentElement).display !== 'none';
      const over = fvis && q.left < fr.right && fr.left < q.right && q.top < fr.bottom && fr.top < q.bottom;
      const inView = q && q.right <= innerWidth + 0.5 && q.bottom <= innerHeight + 0.5 && q.left >= -0.5 && q.top >= -0.5;
      return { vis, w: q ? q.width : 0, h: q ? q.height : 0, over, inView, fvis };
    });
    return { ok: r.vis && r.w >= 44 && r.h >= 44 && !r.over && r.inView, info: `${r.w.toFixed(0)}x${r.h.toFixed(0)}, képernyőn=${r.inView}, TŰZ látható=${r.fvis}, átfed=${r.over}` };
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
