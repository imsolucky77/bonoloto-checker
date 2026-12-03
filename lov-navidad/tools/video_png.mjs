// Adapted from the Risograph demo's tools/video_png.mjs (MIT, Lemo-Opuscar): PNG screenshots (JPEG 4:2:0 smears the halftone dots)
// → lossless yuv444 intermediate, one browser per worker, segments joined losslessly. Usage: node video_png.mjs <project> --size 1080x1920 [--fps 24] [--workers 3] [--out f]
import fs from 'fs'; import path from 'path'; import { spawn, execFileSync } from 'child_process'; import { pathToFileURL } from 'url';
const LIB = process.env.LIB; if (!LIB) { console.error('set LIB to the library folder'); process.exit(2); }
const { openDemo, closeServer, takeSize } = await import(pathToFileURL(path.join(LIB, 'core/render/page.mjs')).href);
const args = process.argv.slice(2); const { w, h } = takeSize(args);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const dir = path.resolve(args[0]), FPS = +opt('--fps', 24), WK = +opt('--workers', 3), Q = opt('--q', '');
const outDir = path.join(dir, 'out'); fs.mkdirSync(outDir, { recursive: true });
const out = opt('--out', path.join(outDir, 'video.mp4'));
const probe = await openDemo(dir, { w, h, q: Q }); const DUR = await probe.page.evaluate(() => window.DUR); await probe.browser.close();
const F0 = Math.round(+opt('--from', 0) * FPS), TOTAL = Math.round(+opt('--to', DUR) * FPS) - F0, per = Math.ceil(TOTAL / WK), t0 = Date.now();
await Promise.all([...Array(WK)].map(async (_, wk) => {
  const a = wk * per, b = Math.min(TOTAL, a + per); if (a >= b) return;
  const { browser, page } = await openDemo(dir, { w, h, q: Q });
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-qp', '0', '-pix_fmt', 'yuv444p', path.join(outDir, `seg_${wk}.mp4`)]);
  for (let f = a; f < b; f++) {
    await page.evaluate(t => window.render(t), (f + F0) / FPS);
    const buf = await page.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - a) % 60 === 0) console.log(`w${wk} ${f - a}/${b - a}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await browser.close();
}));
const list = path.join(outDir, 'segs.txt');
fs.writeFileSync(list, [...Array(WK)].map((_, wk) => `file 'seg_${wk}.mp4'`).filter((_, wk) => wk * per < TOTAL).join('\n'));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out]);
console.log('done', out, TOTAL, 'frames', ((Date.now() - t0) / 1000).toFixed(0) + 's');
closeServer();
