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
const step = async (name, fn) => { try { const r = await fn(); rec(name, r.ok, r.info); } catch (e) { rec(name, false, 'kivétel: ' + e.message.split('\n')[0]); } };
const S = f => page.evaluate(f);
const shot = n => page.screenshot({ path: path.join(SHOT_DIR, `exp_${n}.png`) }).catch(() => {});

await page.goto(URL_, { waitUntil: 'load' });
await page.waitForFunction(() => window.__c1k && window.__c1k.HD && window.__c1k.HD.ready === true, null, { timeout: 12000 });
await S(() => { localStorage.removeItem('c1k_save'); document.getElementById('btn-start').click(); });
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
// ---- END STEPS ----

rec('nincs oldalhiba', errors.length === 0, errors.slice(0, 2).join(' | '));
await browser.close(); server.close();
let fail = 0;
for (const r of results) { if (!r.ok) fail++; console.log(`${r.ok ? 'PASS' : 'FAIL'} | ${r.name} | ${r.info}`); }
console.log(fail ? `ÖSSZESÍTÉS: FAIL (${fail} hiba)` : 'ÖSSZESÍTÉS: PASS');
process.exit(fail ? 1 : 0);
