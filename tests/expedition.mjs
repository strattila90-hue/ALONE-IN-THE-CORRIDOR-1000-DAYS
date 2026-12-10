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
// ---- END STEPS ----

rec('nincs oldalhiba', errors.length === 0, errors.slice(0, 2).join(' | '));
await browser.close(); server.close();
let fail = 0;
for (const r of results) { if (!r.ok) fail++; console.log(`${r.ok ? 'PASS' : 'FAIL'} | ${r.name} | ${r.info}`); }
console.log(fail ? `ÖSSZESÍTÉS: FAIL (${fail} hiba)` : 'ÖSSZESÍTÉS: PASS');
process.exit(fail ? 1 : 0);
