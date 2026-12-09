// Headless render of the three.js scene. node render.mjs still out.png | node render.mjs reel framesDir [seconds] [fps]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
await new Promise(ok => srv.listen(0, ok));
const [mode, out, secs = 6, fps = 30] = process.argv.slice(2);
const [w, h] = mode === 'reel' ? [1080, 1920] : [1080, 1350];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: w, height: h } });
page.on('console', m => m.type() === 'error' && console.error('page:', m.text())); page.on('pageerror', e => console.error('page:', e.message));
await page.goto(`http://localhost:${srv.address().port}/three/index.html?w=${w}&h=${h}&mode=${mode}`);
await page.waitForFunction('window.READY === true', null, { timeout: 120000 });
const grab = async (file, t) => { await page.evaluate(t => window.renderAt(t), t);
  const b64 = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png').split(',')[1]); fs.writeFileSync(file, Buffer.from(b64, 'base64')); };
if (mode === 'still') await grab(out, 0);
else { fs.mkdirSync(out, { recursive: true }); const n = secs * fps; const t0 = Date.now();
  for (let i = 0; i < n; i++) { const u = i / (n - 1), e = u * u * (3 - 2 * u); await grab(path.join(out, `f${String(i).padStart(4, '0')}.png`), e); }
  console.log('frames', n, ((Date.now() - t0) / n).toFixed(0), 'ms/frame'); }
await browser.close(); srv.close();
