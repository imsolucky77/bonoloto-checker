// Headless render of the three.js scene. node render.mjs still out.png | node render.mjs reel framesDir [seconds] [fps]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
await new Promise(ok => srv.listen(0, ok));
const [out, secs = 36.5, fps = 30] = process.argv.slice(2);
const [w, h] = [1080, 1920];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: w, height: h } });
page.on('console', m => m.type() === 'error' && console.error('page:', m.text())); page.on('pageerror', e => console.error('page:', e.message));
await page.goto(`http://localhost:${srv.address().port}/explicador/index.html`);
await page.waitForFunction('window.READY === true', null, { timeout: 120000 });
fs.mkdirSync(out, { recursive: true }); const n = Math.round(secs * fps), only = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null; const t0 = Date.now();
const anchors = [];
for (let i = 0; i < n; i++) { anchors.push(await page.evaluate(([i, d]) => window.frame(i, d), [i, !only || only.includes(i)]));
  if (only && !only.includes(i)) continue;
  const b64 = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png').split(',')[1]);
  fs.writeFileSync(path.join(out, `f${String(i).padStart(4, '0')}.png`), Buffer.from(b64, 'base64')); }
fs.writeFileSync(path.join(out, 'anchors.json'), JSON.stringify(anchors));
fs.writeFileSync(path.join(out, 'events.json'), JSON.stringify(await page.evaluate(() => window.EVENTS)));
console.log('frames', n, ((Date.now() - t0) / n).toFixed(0), 'ms/frame');
await browser.close(); srv.close();
