// Moimo: "Del Amazonas a tu mano". 1080×1920, 30 fps, 36 s, 120 BPM (beat 0.5 s, bar 2 s). Silkscreen Travel Poster.
import { makeTextures, paperSheet, ink, wipeRegion, wipeFront, squeegee, inkFinish, polyPath, circlePath, rectPath, unionPath, ridgeLine, bandSteps, mix, hash, hex2rgb } from './engine/silk.js';

export const W = 1080, H = 1920, DUR = 36;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const eo = t => 1 - Math.pow(1 - clamp(t), 3);
const ei = t => Math.pow(clamp(t), 3);
const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const back = (t, s = 1.7) => { t = clamp(t) - 1; return 1 + t * t * ((s + 1) * t + s); };

// Brand palette
export const C = {
  burdeos: '#652234', crema: '#F0EBE8', azulejo: '#802230', acai: '#461C3A',
  fresa: '#DE2A3A', platano: '#FAECB6', mango: '#F5AA3C', verde: '#96C846', rosa: '#EB508C', lila: '#AA6EC8',
};
export const SHOTS = [['selva', 0, 4], ['racimo', 4, 8], ['mapa', 8, 13], ['tienda', 13, 18], ['bowl', 18, 23], ['calle', 23, 29], ['etiquetas', 29, 32], ['cierre', 32, 36]];
const shotAt = t => { for (let i = SHOTS.length - 1; i >= 0; i--) if (t >= SHOTS[i][1]) return [SHOTS[i], i]; return [SHOTS[0], 0]; };

// ───────── texts (all inside the safe zone y 250–1550) ─────────
export const TXT = [
  { id: 't1', t: 0.5, shot: 'selva', lines: ['Todo empieza', 'en la Amazonía.'], y: 330, size: 76 },
  { id: 't2', t: 4.15, shot: 'racimo', lines: ['El açaí, la baya de', 'la palma murrapo.'], y: 330, size: 70 },
  { id: 't3', t: 9.0, shot: 'mapa', lines: ['De la selva…', 'a Barcelona.'], y: 330, size: 80 },
  { id: 't4', t: 13.6, shot: 'tienda', lines: ['Bien frío, en bowl', 'o en smoothie.'], y: 320, size: 72 },
  { id: 't5', t: 18.6, shot: 'bowl', lines: ['Bowls, smoothies…', 'o móntate el tuyo.'], y: 320, size: 72 },
  { id: 't6', t: 25.6, shot: 'calle', lines: ['Un verano eterno,', 'en tu mano.'], y: 320, size: 76 },
];

// ───────── events (music + foley) ─────────
export const EV = [];
const ev = (t, type, o = {}) => EV.push({ t, type, ...o });
[0, .5, 1, 1.5, 2].forEach((t, i) => ev(t, 'pull', { i }));
ev(3.85, 'frond'); [5, 5.5, 6].forEach((t, i) => ev(t, 'drop', { i })); ev(7.4, 'swell'); ev(8, 'pull', { i: 5 });
for (let k = 0; k < 12; k++) ev(8.5 + k * .25, 'stamp', { k });
ev(12, 'pin'); ev(13, 'sweep'); [13.5, 13.75, 14].forEach((t, i) => ev(t, 'plop', { i })); ev(14.5, 'blender', { t1: 16 }); ev(16, 'cup');
ev(18, 'sweep'); [19, 19.5, 20, 20.5, 21].forEach((t, i) => ev(t, 'topping', { i })); ev(22.85, 'door');
ev(25.5, 'ice'); ev(28.5, 'whoosh'); [29, 29.25].forEach((t, i) => ev(t, 'pop', { i })); ev(32, 'sweep'); ev(32.4, 'snap');
ev(0, 'amb', { kind: 'jungle', t1: 8.3 }); ev(8, 'amb', { kind: 'paper', t1: 13 }); ev(13, 'amb', { kind: 'shop', t1: 23 }); ev(22.7, 'amb', { kind: 'street', t1: 29.2 });

// ───────── print helpers ─────────
let T = null, IMG = {}, LAND = [];
export function setup(o) { T = makeTextures(C.crema, 7); IMG = o.img; LAND = o.land; }
const BOX = [0, 0, W, H];
let SQ = [];   // squeegees to draw on top this frame
const regOf = (k, amt = 2.2) => [(hash(k * 3.1) - .5) * 2 * amt, (hash(k * 7.7) - .5) * 2 * amt];
// one ink layer, pulled from t0 over d seconds (linear, a squeegee does not ease)
function pull(ctx, t, part, color, t0, d = .45, o = {}) {
  const p = clamp((t - t0) / d);
  if (p <= 0) return;
  const dir = o.dir || 'down', box = o.box || BOX, seed = o.seed ?? Math.round(t0 * 10);
  const clip = p < 1 ? wipeRegion(box, dir, p, seed) : null;
  ink(ctx, part, { color, reg: o.reg ?? regOf(seed + (o.k || 0)), clip, sheen: o.sheen ?? 1, trap: o.trap ?? 1 });
  if (p > 0 && p < 1 && !o.noBlade) SQ.push({ box, dir, p, color, m: ctx.getTransform() });
}
function drawSqueegees(ctx) {
  const seen = new Set();
  for (const s of SQ) {
    const key = s.box.join() + s.dir + s.p.toFixed(3); if (seen.has(key)) continue; seen.add(key);
    ctx.save(); ctx.setTransform(s.m);
    const [x, y, w, h] = s.box, f = wipeFront(s.box, s.dir, s.p);
    if (s.dir === 'down') squeegee(ctx, [x - 30, f + 8], [x + w + 30, f + 8], [0, 1], { color: s.color, roll: f / 30, handle: .5, scale: 1.3 });
    else if (s.dir === 'right') squeegee(ctx, [f + 8, y - 30], [f + 8, y + h + 30], [1, 0], { color: s.color, roll: f / 30, handle: .5, scale: 1.3 });
    else if (s.dir === 'up') squeegee(ctx, [x + w + 30, f - 8], [x - 30, f - 8], [0, -1], { color: s.color, roll: f / 30, handle: .5, scale: 1.3 });
    ctx.restore();
  }
  SQ = [];
}
// diagonal sweep: everything drawn by fnNew appears behind a diagonal blade travelling from top-left to bottom-right
function diagSweep(ctx, t, t0, d, fnOld, fnNew, color) {
  // a blade travelling along (1,1)/√2 from the top-left corner: the new poster is printed behind it
  const p = clamp((t - t0) / d);
  if (p <= 0) { fnOld(); return; }
  if (p >= 1) { fnNew(); return; }
  const k = Math.SQRT1_2, Lmax = (W + H) * k, f = -40 + p * (Lmax + 80);
  const P = (u, v) => [u * k - v * k, u * k + v * k];          // u along the travel, v across it
  const clip = new Path2D(); clip.moveTo(...P(-4000, -3000));
  for (let v = -1500; v <= 1500; v += 12) clip.lineTo(...P(f - 22 * (hash(Math.floor(v / 12) * 7.1 + t0) * .65 + hash(Math.floor(v / 36) + t0) * .35), v));
  clip.lineTo(...P(-4000, 3000)); clip.closePath();
  ctx.save(); fnOld(); ctx.restore();
  ctx.save(); ctx.clip(clip); fnNew(); ctx.restore();
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); squeegee(ctx, P(f + 10, 1500), P(f + 10, -1500), [k, k], { color, roll: f / 30, handle: .4, scale: 1.5 }); ctx.restore();
}
const pick = (bg, a = C.burdeos, b = C.crema) => {   // text ink by WCAG contrast against the ink beneath
  const lum = h => { const [r, g, bb] = hex2rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * bb; };
  const cr = (x, y) => { const A = lum(x), B = lum(y); return (Math.max(A, B) + .05) / (Math.min(A, B) + .05); };
  return cr(bg, a) >= cr(bg, b) ? a : b;
};
function textBlock(ctx, t, tx, ink0, band) {
  const p = clamp((t - tx.t) / .3);
  if (p <= 0) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const lh = tx.size * 1.18, h = tx.lines.length * lh + 60, y0 = tx.y - tx.size - 30;
  if (band) pull(ctx, t, { path: rectPath(70, y0, W - 140, h) }, band, tx.t - .2, .3, { dir: 'right', box: [70, y0, W - 140, h], k: 3 });
  pull(ctx, t, { path: rectPath(0, 0, 1, 1), paint: (c, col) => { c.font = `700 ${tx.size}px Poppins`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = col; tx.lines.forEach((s, i) => c.fillText(s, W / 2, tx.y + i * lh)); } }, ink0, tx.t, .3, { dir: 'right', box: [70, y0, W - 140, h], k: 5 });
  ctx.restore();
}
export function TEXTS(t) {
  const out = [];
  const sh = shotAt(t)[0];
  for (const tx of TXT) {
    if (sh[0] !== tx.shot || t < tx.t + .3) continue;
    const lh = tx.size * 1.18; out.push({ id: tx.id, text: tx.lines.join(' '), x0: 80, y0: tx.y - tx.size, x1: W - 80, y1: tx.y + (tx.lines.length - 1) * lh + 20 });
  }
  if (t >= 29.4 && t < 32) out.push({ id: 'tags', text: 'Vegano · Sin gluten', x0: 140, y0: 560, x1: 940, y1: 1000 });
  if (t >= 32.8) out.push({ id: 'slogan', text: 'Berry Good Vibes Only', x0: 90, y0: 1030, x1: 990, y1: 1110 });
  if (t >= 33.1) out.push({ id: 'ig', text: '@moimo_es', x0: 300, y0: 1170, x1: 780, y1: 1230 });
  return out;
}
// the logo PNG, untouched: uniform scale only, crema on dark / burdeos on light
function logo(ctx, which, cx, cy, w, clip) {
  const im = IMG[which]; const h = w * im.height / im.width;
  ctx.save(); if (clip) ctx.clip(clip); ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h); ctx.restore();
}

// ───────── shapes ─────────
function frond(cx, cy, len, ang, droop, leaf, n = 26, side = 1) {
  // a pinnate palm frond: rachis curve + drooping leaflets, one Path2D
  const p = new Path2D(); const pts = [];
  for (let i = 0; i <= 20; i++) { const s = i / 20; pts.push([cx + Math.cos(ang) * len * s, cy + Math.sin(ang) * len * s + droop * s * s]); }
  for (let i = 0; i < 20; i++) { const a = pts[i], b = pts[i + 1], nx = -(b[1] - a[1]), ny = b[0] - a[0], L = Math.hypot(nx, ny) || 1; p.moveTo(a[0] + nx / L * 4, a[1] + ny / L * 4); p.lineTo(b[0] + nx / L * 3, b[1] + ny / L * 3); p.lineTo(b[0] - nx / L * 3, b[1] - ny / L * 3); p.lineTo(a[0] - nx / L * 4, a[1] - ny / L * 4); p.closePath(); }
  for (let k = 1; k < n; k++) {
    const s = k / n, i = Math.min(19, Math.floor(s * 20)), a = pts[i], b = pts[i + 1];
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, tx = dx / L, ty = dy / L;
    for (const sd of [1, -1]) {
      const ll = leaf * Math.sin(Math.PI * Math.min(1, s * 1.15)) * (.8 + .2 * hash(k + sd));
      const base = [a[0], a[1]], tip = [a[0] + (-ty * sd * .55 + tx * .25) * ll, a[1] + (tx * sd * .55 + ty * .25) * ll + ll * .75];
      const w = 7;
      p.moveTo(base[0] - tx * w, base[1] - ty * w); p.quadraticCurveTo((base[0] + tip[0]) / 2 + sd * 6, (base[1] + tip[1]) / 2, tip[0], tip[1]); p.quadraticCurveTo((base[0] + tip[0]) / 2 - sd * 6, (base[1] + tip[1]) / 2 + 4, base[0] + tx * w, base[1] + ty * w); p.closePath();
    }
  }
  return p;
}
function palm(x, y, h, lean, t, scale = 1) {
  // murrapo (Euterpe): slender trunk, crown of arching fronds, berry bunches below the crown
  const top = [x + lean, y - h];
  const trunk = new Path2D(); trunk.moveTo(x - 14 * scale, y); trunk.quadraticCurveTo(x + lean * .4, y - h * .5, top[0] - 8 * scale, top[1]); trunk.lineTo(top[0] + 8 * scale, top[1]); trunk.quadraticCurveTo(x + lean * .4 + 14 * scale, y - h * .5, x + 14 * scale, y); trunk.closePath();
  const sway = Math.sin(t * 1.3) * .04;
  const fr = unionPath([-2.7, -2.2, -1.75, -1.3, -.85, -.4, .05].map((a, i) => frond(top[0], top[1], (230 + 40 * hash(i)) * scale, a + sway, 120 * scale, 70 * scale, 22)));
  const berries = new Path2D(), lit = new Path2D();
  for (const [bx, n] of [[-1, 34], [1, 30]]) for (let k = 0; k < n; k++) {
    const a = hash(k * 3.3 + bx) * Math.PI, r = 20 + hash(k * 1.7 + bx) * 46;
    const px = top[0] + bx * (22 + Math.cos(a) * r * .8) * scale, py = top[1] + (40 + Math.sin(a) * r) * scale;
    berries.moveTo(px + 7 * scale, py); berries.arc(px, py, 7 * scale, 0, 7); berries.closePath();
    lit.moveTo(px - 1, py - 3 * scale); lit.arc(px - 2 * scale, py - 3 * scale, 2.6 * scale, 0, 7); lit.closePath();
  }
  return { trunk, fr, berries, lit, top };
}
function berryPath(x, y, r) { return circlePath(x, y, r); }
function cupShape(x, y, s) {
  // a tapered cup, bottom-centre (x, y), with dome lid
  const tw = 120 * s, bw = 88 * s, h = 330 * s;
  return { body: polyPath([[x - tw, y - h], [x + tw, y - h], [x + bw, y], [x - bw, y]]), top: y - h, tw, bw, h,
    lid: (() => { const p = new Path2D(); p.moveTo(x - tw - 6 * s, y - h); p.ellipse(x, y - h, tw + 6 * s, 48 * s, 0, Math.PI, 0); p.closePath(); return p; })(),
    rim: rectPath(x - tw - 8 * s, y - h - 6 * s, (tw + 8 * s) * 2, 14 * s) };
}
function cup(ctx, t, x, y, s, layers, logoW, t0 = -1, opt = {}) {
  // layers: list of [colour, fromFrac, toFrac, wave] bottom-up fills; logo crema on the dark band
  const c = cupShape(x, y, s);
  ctx.save(); ctx.clip(c.body);
  for (const [col, a, b, wv] of layers) {
    const ya = y - c.h * a, yb = y - c.h * b, p = new Path2D(); p.moveTo(x - 200 * s, ya);
    for (let k = 0; k <= 16; k++) p.lineTo(x - 200 * s + k * 25 * s, yb + Math.sin(k * 1.3 + (wv || 0)) * 10 * s * (wv ? 1 : 0));
    p.lineTo(x + 200 * s, ya); p.closePath();
    ink(ctx, { path: p }, { color: col, reg: regOf(a * 10 + 1), sheen: .7 });
  }
  ctx.restore();
  ink(ctx, { path: polyPath([[x - c.tw * .62, c.top + 10 * s], [x - c.tw * .5, c.top + 10 * s], [x - c.bw * .45, y - 14 * s], [x - c.bw * .58, y - 14 * s]]) }, { color: C.crema, reg: [1, 0], sheen: 0 });   // highlight (paper)
  if (opt.straw) ink(ctx, { path: polyPath([[x + 10 * s, c.top - 70 * s], [x + 26 * s, c.top - 70 * s], [x + 60 * s, c.top - 230 * s], [x + 44 * s, c.top - 230 * s]]) }, { color: opt.straw, reg: [1, -1], sheen: .6 });
  if (opt.lid) { ink(ctx, { path: c.lid }, { color: C.crema, reg: [1, 1], sheen: .8 }); ink(ctx, { path: c.rim }, { color: mix(C.crema, C.lila, .35), reg: [1, 1], sheen: .5 }); }
  if (opt.top) opt.top(c);
  logo(ctx, 'crema', x, y - c.h * .5, Math.min(logoW, (c.tw + c.bw) * .82));
}

// ───────── scenes ─────────
function sSelva(t) {
  const ctx = G;
  const z = lerp(1, 1.07, ss(seg(t, 0, 4)));
  ctx.setTransform(z, 0, 0, z, 540 * (1 - z), 1100 * (1 - z));
  // 0.0 sky
  pull(ctx, t, { path: rectPath(-60, -60, W + 120, 1300), knock: circlePath(700, 640, 150) }, C.platano, 0, .45, { k: 1 });
  // 0.5 sky bands (mango), the sun left as bare paper
  pull(ctx, t, { path: unionPath([rectPath(-60, -60, W + 120, 200), bandSteps(-60, W + 120, 140, 560, 6)]), knock: circlePath(700, 640, 150) }, C.mango, .5, .45, { k: 2 });
  // 1.0 far: hills + mist
  const far = polyPath([[-60, 1300], ...ridgeLine([-60, 900], [W + 60, 860], 160, 6, 3), [W + 60, 1300]]);
  pull(ctx, t, { path: unionPath([far, bandSteps(-60, W + 120, 980, 1120, 4)]) }, C.lila, 1.0, .45, { k: 3 });
  // 1.5 mid: canopy + two far palms
  const canopy = new Path2D(); canopy.moveTo(-60, 1500);
  for (let k = 0; k <= 24; k++) { const x = -60 + k * 50, y = 1080 + Math.sin(k * 1.7) * 30 - hash(k) * 70; canopy.quadraticCurveTo(x - 25, y - 40, x, y); }
  canopy.lineTo(W + 60, 1500); canopy.closePath();
  const p1 = palm(180, 1120, 380, -20, t, .7), p2 = palm(420, 1100, 300, 15, t + 1, .6);
  pull(ctx, t, { path: unionPath([canopy, p1.trunk, p1.fr, p2.trunk, p2.fr]), knock: polyPath([[-60, 1350], [300, 1300], [700, 1330], [W + 60, 1290], [W + 60, 1420], [600, 1440], [200, 1460], [-60, 1430]]) }, C.verde, 1.5, .45, { k: 4 });
  // 2.0 near: river banks, foreground fronds and the hero palm with its berries
  const hero = palm(830, 1700, 900, -50, t, 1.05);
  const banks = unionPath([polyPath([[-60, 1460], [260, 1440], [520, 1520], [700, 1500], [W + 60, 1470], [W + 60, 2000], [-60, 2000]]),
    frond(-40, 1500, 520, -.5, 260, 150, 24), frond(W + 40, 1640, 480, -2.7, 240, 140, 24)]);
  pull(ctx, t, { path: unionPath([banks, hero.trunk, hero.fr]) }, C.acai, 2.0, .45, { k: 5 });
  pull(ctx, t, { path: hero.berries }, C.acai, 2.25, .3, { k: 6, noBlade: true });
  pull(ctx, t, { path: hero.lit }, C.lila, 2.45, .3, { k: 7, noBlade: true });
  // paper river glints
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  textBlock(G, t, TXT[0], C.burdeos);
  // 3.85–4.1: a foreground frond crosses the frame (the wipe into the close-up)
  const fw = seg(t, 3.8, 4.0);
  if (fw > 0) { const x = lerp(-900, 1400, fw); ink(ctx, { path: frond(x - 600, 400, 1300, .35, 500, 520, 26) }, { color: C.acai, sheen: 0 }); ink(ctx, { path: rectPath(x - 450, -100, 700, 2200) }, { color: C.acai, sheen: 0 }); }
}
function bunch(t, cx, cy, s, fallIdx) {
  const br = new Path2D(), stem = new Path2D(), lit = new Path2D(); const out = { br, stem, lit, list: [] };
  stem.moveTo(cx - 10, cy - 600); stem.quadraticCurveTo(cx + 40, cy - 300, cx, cy); stem.lineTo(cx + 18, cy); stem.quadraticCurveTo(cx + 58, cy - 300, cx + 8, cy - 600); stem.closePath();
  for (let r = 0; r < 9; r++) {   // rachillae hanging from the stem
    const a0 = [cx + 6, cy - 520 + r * 60], ang = (r % 2 ? .35 : Math.PI - .35) + (hash(r) - .5) * .3, L = (260 + hash(r * 3) * 120) * s;
    const end = [a0[0] + Math.cos(ang) * L, a0[1] + Math.sin(ang) * L * .5 + 160];
    stem.moveTo(a0[0], a0[1]); stem.quadraticCurveTo((a0[0] + end[0]) / 2, a0[1] - 20, end[0], end[1]); stem.lineTo(end[0] + 6, end[1]); stem.quadraticCurveTo((a0[0] + end[0]) / 2 + 6, a0[1] - 14, a0[0] + 8, a0[1] + 6); stem.closePath();
    for (let k = 0; k < 9; k++) for (const sd of [-1, 1]) {
      const u = (k + .5 + (sd > 0 ? .5 : 0)) / 9.5, px = lerp(a0[0], end[0], u) + (hash(r * 9 + k + sd) - .5) * 14, py = lerp(a0[1], end[1], u) - 30 * Math.sin(u * Math.PI) + 18 + sd * 26 + hash(k * 7 + r + sd) * 10;
      out.list.push([px, py, 25 * s]);
    }
  }
  return out;
}
function sRacimo(t) {
  const ctx = G;
  // background: dawn bands, the canopy far away
  ink(ctx, { path: rectPath(0, 0, W, H) }, { color: C.platano, sheen: 0 });
  ink(ctx, { path: unionPath([rectPath(0, 0, W, 170), bandSteps(0, W, 150, 560, 6)]) }, { color: C.mango, reg: regOf(21), sheen: .6 });
  ink(ctx, { path: polyPath([[0, H], ...ridgeLine([0, 1560], [W, 1520], 120, 6, 9), [W, H]]) }, { color: C.lila, reg: regOf(22) });
  ink(ctx, { path: polyPath([[0, H], ...ridgeLine([0, 1700], [W, 1660], 90, 6, 4), [W, H]]) }, { color: C.verde, reg: regOf(20) });
  const z = lerp(1, 1.12, seg(t, 4, 7.4));
  ctx.save(); ctx.setTransform(z, 0, 0, z, 540 * (1 - z), 1000 * (1 - z));
  ink(ctx, { path: frond(-80, 520, 700, .15, 220, 190, 24) }, { color: C.verde, reg: regOf(23) });
  const b = bunch(t, 520, 1180, 1, -1);
  ink(ctx, { path: b.stem }, { color: C.mango, reg: regOf(24) });
  const berries = new Path2D(), lits = new Path2D(), glints = new Path2D();
  const falls = [[5, 35], [5.5, 80], [6, 123]];   // [time, index]: three berries fall, one per beat
  b.list.forEach(([x, y, r], i) => {
    let yy = y, xx = x;
    for (const [tf, idx] of falls) if (i === idx && t > tf) { const k = t - tf; yy = y + 1500 * k * k; xx = x + 40 * k; }
    if (i === 66 && t > 7.0) return;   // the hero berry is drawn by itself
    berries.moveTo(xx + r, yy); berries.arc(xx, yy, r, 0, 7); berries.closePath();
    lits.moveTo(xx - r * .2, yy - r * .35); lits.ellipse(xx - r * .25, yy - r * .35, r * .55, r * .35, -.5, 0, 7); lits.closePath();
    glints.moveTo(xx - r * .3 + 5, yy - r * .45); glints.arc(xx - r * .3, yy - r * .45, 5, 0, 7); glints.closePath();
  });
  ink(ctx, { path: berries }, { color: C.acai, reg: regOf(25) });
  ink(ctx, { path: lits }, { color: C.lila, reg: regOf(26), sheen: .5 });
  ink(ctx, { path: glints }, { color: C.crema, reg: [0, 0], sheen: 0 });
  ctx.restore();
  textBlock(ctx, t, TXT[1], C.acai);
  // 7.0–7.95: the hero berry swells until it fills the screen: its ink becomes the ocean of the map
  if (t > 7.0) {
    const [x0, y0, r0] = b.list[66]; const X = 540 * (1 - z) + x0 * z, Y = 1000 * (1 - z) + y0 * z;
    const k = ei(seg(t, 7.0, 7.95)); const r = lerp(r0 * z, 1300, k);
    const x = lerp(X, 540, ss(seg(t, 7.0, 7.6))), y = lerp(Y, 960, ss(seg(t, 7.0, 7.6)));
    ink(ctx, { path: circlePath(x, y, r) }, { color: C.acai, reg: [1.5, -1], sheen: 1, trap: 1 });
    ink(ctx, { path: (() => { const p = new Path2D(); p.ellipse(x - r * .25, y - r * .35, r * .55, r * .35, -.5, 0, 7); return p; })() }, { color: C.lila, reg: [-1, 1], sheen: .4, alpha: 1 - k });
  }
}
// Mercator map of the Atlantic
const RAD = Math.PI / 180, merc = lat => Math.log(Math.tan(Math.PI / 4 + lat * RAD / 2));
const MAP = { lon0: -88, lon1: 22, top: 58, x0: 0, y0: 470 };
MAP.k = W / (MAP.lon1 - MAP.lon0);
const proj = (lon, lat) => [MAP.x0 + (lon - MAP.lon0) * MAP.k, MAP.y0 + (merc(MAP.top) - merc(lat)) / RAD * MAP.k];
let LANDPATH = null, AMAZ = null;
function landPath() {
  if (LANDPATH) return LANDPATH;
  LANDPATH = new Path2D();
  for (const ring of LAND) { ring.forEach(([lo, la], i) => { const [x, y] = proj(lo, la); i ? LANDPATH.lineTo(x, y) : LANDPATH.moveTo(x, y); }); LANDPATH.closePath(); }
  AMAZ = new Path2D();   // the Amazon basin, approximately (a soft region, no borders)
  [[-79, -6], [-76, 1], [-70, 4], [-62, 4], [-55, 2], [-50, 1], [-48, -2], [-52, -6], [-56, -11], [-63, -13], [-70, -12], [-75, -10]].forEach(([lo, la], i) => { const [x, y] = proj(lo, la); i ? AMAZ.lineTo(x, y) : AMAZ.moveTo(x, y); });
  AMAZ.closePath();
  return LANDPATH;
}
const A_PT = [-60, -3.1], BCN = [2.17, 41.39];
function routePt(u) {   // a curved route over the Atlantic (bezier in map space)
  const a = proj(...A_PT), b = proj(...BCN), c1 = proj(-35, 2), c2 = proj(-15, 30);
  const m = 1 - u; return [m * m * m * a[0] + 3 * m * m * u * c1[0] + 3 * m * u * u * c2[0] + u * u * u * b[0], m * m * m * a[1] + 3 * m * m * u * c1[1] + 3 * m * u * u * c2[1] + u * u * u * b[1]];
}
function sMapa(t) {
  const ctx = G;
  const bc = proj(...BCN);
  const zk = eio(seg(t, 11.6, 13.0)), z = lerp(1, 2.4, zk);
  const sx = lerp(bc[0], 540, zk), sy = lerp(bc[1], 980, zk), cx = sx - bc[0] * z, cy = sy - bc[1] * z;
  ctx.setTransform(z, 0, 0, z, cx, cy);
  ink(ctx, { path: rectPath(-200, -200, W + 400, H + 400) }, { color: C.acai, sheen: 0 });
  pull(ctx, t, { path: landPath() }, C.crema, 8.0, .45, { k: 11, dir: 'right' });
  pull(ctx, t, { path: AMAZ }, C.verde, 8.25, .3, { k: 12, dir: 'right', noBlade: true });
  // dashed route, one dash per eighth note
  const nD = 12, dashes = new Path2D();
  let head = 0;
  for (let k = 0; k < nD; k++) {
    if (t < 8.5 + k * .25) break;
    const u0 = k / nD, u1 = (k + .6) / nD; head = Math.min(1, (k + 1) / nD);
    const pts = []; for (let i = 0; i <= 6; i++) pts.push(routePt(lerp(u0, u1, i / 6)));
    for (let i = 0; i < 6; i++) { const a = pts[i], b = pts[i + 1], nx = -(b[1] - a[1]), ny = b[0] - a[0], L = Math.hypot(nx, ny) || 1, w = 7; dashes.moveTo(a[0] + nx / L * w, a[1] + ny / L * w); dashes.lineTo(b[0] + nx / L * w, b[1] + ny / L * w); dashes.lineTo(b[0] - nx / L * w, b[1] - ny / L * w); dashes.lineTo(a[0] - nx / L * w, a[1] - ny / L * w); dashes.closePath(); }
  }
  ink(ctx, { path: dashes }, { color: C.mango, reg: regOf(13), sheen: .8 });
  // origin and destination pins
  const ap = proj(...A_PT);
  if (t > 8.4) ink(ctx, { path: circlePath(ap[0], ap[1], 13) }, { color: C.mango, reg: regOf(14) });
  // the berry travels along the route
  const u = clamp(seg(t, 8.5, 11.75)); const bp = routePt(u);
  ink(ctx, { path: circlePath(bp[0], bp[1] - 4, 20) }, { color: C.lila, reg: [1, -1] });
  ink(ctx, { path: circlePath(bp[0] - 6, bp[1] - 10, 6) }, { color: C.crema, reg: [0, 0], sheen: 0 });
  // 12.0: Barcelona: Sagrada Família and the sea, stamped beside the pin
  if (t > 12.0) {
    const k = back(seg(t, 12.0, 12.25), 2);
    ctx.save(); ctx.translate(bc[0] + 40, bc[1] - 60); ctx.scale(k * .3, k * .3);
    ink(ctx, { path: circlePath(0, -60, 168) }, { color: C.burdeos, reg: [1, 1] });
    ink(ctx, { path: circlePath(0, -60, 150) }, { color: C.platano, reg: [-1, 1] });
    ink(ctx, { path: sagrada(0, 40, .11) }, { color: C.burdeos, reg: [-1, 1] });
    ink(ctx, { path: (() => { const p = new Path2D(); p.rect(-150, 40, 300, 40); return p; })() }, { color: C.lila, reg: [1, 0], clip: circlePath(0, -60, 150) });
    ctx.restore();
    ink(ctx, { path: circlePath(bc[0], bc[1], 9) }, { color: C.mango, reg: [0, 0] });
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  textBlock(ctx, t, TXT[2], C.crema, C.acai);
}
function sagrada(x, y, s) {
  const p = new Path2D();
  const sp = [[-150, 330, 30], [-95, 400, 34], [-40, 460, 36], [0, 560, 44], [45, 470, 36], [100, 410, 34], [155, 340, 30]];
  for (const [dx, h, w] of sp) {
    const bx = x + dx * s * 2.2, ww = w * s * 2.2, hh = h * s * 2.2;
    p.moveTo(bx - ww, y); p.lineTo(bx - ww * .8, y - hh * .55); p.lineTo(bx - ww * .25, y - hh * .97); p.lineTo(bx + ww * .25, y - hh * .97); p.lineTo(bx + ww * .8, y - hh * .55); p.lineTo(bx + ww, y); p.closePath();
    p.moveTo(bx + ww * .42, y - hh); p.arc(bx, y - hh, ww * .42, 0, 7); p.closePath();
  }
  p.rect(x - 230 * s * 2.2 * .75, y - 130 * s * 2.2 * .6, 460 * s * 2.2 * .75, 130 * s * 2.2 * .6);
  return p;
}
function tiles(x, y, w, h, size, gap) {
  const p = new Path2D(), k = new Path2D(); p.rect(x, y, w, h);
  for (let yy = y + gap; yy < y + h; yy += size) for (let xx = x + gap; xx < x + w; xx += size) k.rect(xx, yy, Math.min(size - gap, x + w - xx), Math.min(size - gap, y + h - yy));
  return { joints: p, tiles: k };
}
function shop(t) {
  const ctx = G;
  ink(ctx, { path: rectPath(0, 0, W, H) }, { color: C.crema, sheen: 0 });
  logo(ctx, 'burdeos', 540, 620, 620);   // the wall sign, like the shop
  // tile wall + counter
  const tl = tiles(0, 1050, W, 900, 90, 8);
  ink(ctx, { path: tl.tiles }, { color: C.azulejo, reg: regOf(31), sheen: .7 });
  ink(ctx, { path: rectPath(0, 1380, W, 34) }, { color: C.burdeos, reg: regOf(32) });
  ink(ctx, { path: rectPath(0, 1360, W, 22) }, { color: mix(C.crema, C.lila, .25), reg: regOf(33), sheen: .4 });
}
function blender(ctx, t, x, y) {
  // base
  ink(ctx, { path: polyPath([[x - 120, y], [x + 120, y], [x + 100, y - 150], [x - 100, y - 150]]) }, { color: C.acai, reg: regOf(34) });
  ink(ctx, { path: circlePath(x, y - 75, 22) }, { color: C.lila, reg: regOf(35) });
  // jar (paper glass, lila shade)
  const jar = polyPath([[x - 100, y - 160], [x + 100, y - 160], [x + 140, y - 560], [x - 140, y - 560]]);
  ink(ctx, { path: jar }, { color: mix(C.crema, C.lila, .18), reg: regOf(36), sheen: .5 });
  // contents: berries in, then a swirl
  const fill = seg(t, 13.5, 15.0), sw = seg(t, 14.5, 16.0);
  if (fill > 0) {
    const lvl = lerp(y - 170, y - 430, eo(fill));
    ctx.save(); ctx.clip(jar);
    ink(ctx, { path: rectPath(x - 160, lvl, 320, y - lvl) }, { color: C.acai, reg: regOf(37) });
    if (sw > 0) {   // the purple whirl: two spiral arms in lila
      const p = new Path2D();
      for (let arm = 0; arm < 2; arm++) for (let k = 0; k < 40; k++) {
        const a = k * .32 + arm * Math.PI + t * 14, r = 6 + k * 3.2, px = x + Math.cos(a) * r * 1.3, py = (y - 300) + Math.sin(a) * r * .45 + k * 1.5;
        p.moveTo(px + 9, py); p.arc(px, py, 9 - k * .15, 0, 7); p.closePath();
      }
      ink(ctx, { path: p }, { color: C.lila, reg: regOf(38), sheen: .4, alpha: 1 });
    }
    ctx.restore();
  }
  ink(ctx, { path: rectPath(x - 150, y - 590, 300, 40) }, { color: C.acai, reg: regOf(39) });   // lid
  ink(ctx, { path: polyPath([[x - 96, y - 520], [x - 80, y - 520], [x - 60, y - 200], [x - 76, y - 200]]) }, { color: C.crema, sheen: 0 });
  // berries dropping in (13.5, 13.75, 14.0)
  [13.5, 13.75, 14.0].forEach((t0, i) => { const k = t - (t0 - .4); if (k < 0 || k > .45) return; const yy = 120 + k * k * 4200; if (yy < y - 590) { ink(ctx, { path: circlePath(x - 30 + i * 30, yy, 26) }, { color: C.acai, reg: [1, -1] }); ink(ctx, { path: circlePath(x - 38 + i * 30, yy - 8, 8) }, { color: C.lila, sheen: 0 }); } });
}
function acaiCup(ctx, t, x, y, s, logoW) {
  cup(ctx, t, x, y, s, [[C.acai, 0, .34, 0], [C.crema, .34, .42, 1], [C.acai, .42, .7, 2], [C.mango, .7, .78, 3], [C.acai, .78, 1.05, 0]], logoW, 0, {
    top: c => {   // strawberries and banana on top
      const f = new Path2D(), sd = new Path2D();
      for (let k = 0; k < 5; k++) { const px = x - c.tw * .7 + k * c.tw * .35, py = c.top - 30 * s - (k % 2) * 24 * s; f.moveTo(px - 34 * s, py + 20 * s); f.quadraticCurveTo(px, py - 46 * s, px + 34 * s, py + 20 * s); f.closePath(); sd.moveTo(px + 3, py); sd.arc(px, py, 3 * s, 0, 7); sd.closePath(); }
      const ban = new Path2D(); ban.ellipse(x + c.tw * .2, c.top - 70 * s, 34 * s, 20 * s, .3, 0, 7);
      ink(ctx, { path: ban }, { color: C.platano, reg: [1, -1] });
      ink(ctx, { path: f }, { color: C.fresa, reg: regOf(41) }); ink(ctx, { path: sd }, { color: C.platano, sheen: 0 });
    },
  });
}
function sTienda(t) {
  const ctx = G;
  const scene = () => {
    shop(t);
    blender(ctx, t, 540, 1360);
    const up = eo(seg(t, 16.0, 16.6));
    if (up > 0) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 1560); ctx.clip(); acaiCup(ctx, t, 820, lerp(2000, 1560, up), 1.05, 230); ctx.restore(); }
    textBlock(ctx, t, TXT[3], C.burdeos);
  };
  diagSweep(ctx, t, 13.0, .4, () => sMapa(12.999), scene, C.azulejo);
}
function sBowl(t) {
  const ctx = G;
  const scene = () => {
    ink(ctx, { path: rectPath(0, 0, W, H) }, { color: C.crema, sheen: 0 });
    const tl = tiles(0, 1250, W, 700, 90, 8);
    ink(ctx, { path: tl.tiles }, { color: C.azulejo, reg: regOf(51), sheen: .7 });
    ink(ctx, { path: rectPath(0, 1230, W, 30) }, { color: C.burdeos, reg: regOf(52) });
    // the bowl (¾ view): burdeos body, açaí surface, crema logo on the front
    const cx = 540, cy = 1000, rx = 360, ry = 120;
    const body = new Path2D(); body.moveTo(cx - rx, cy); body.bezierCurveTo(cx - rx, cy + 330, cx + rx, cy + 330, cx + rx, cy); body.ellipse(cx, cy, rx, ry, 0, 0, Math.PI, false); body.closePath();
    ink(ctx, { path: (() => { const p = new Path2D(); p.ellipse(cx + 20, cy + 250, rx * .9, 60, 0, 0, 7); return p; })() }, { color: mix(C.crema, C.burdeos, .25), sheen: 0 });
    ink(ctx, { path: body }, { color: C.burdeos, reg: regOf(53) });
    ink(ctx, { path: (() => { const p = new Path2D(); p.ellipse(cx, cy, rx, ry, 0, 0, 7); return p; })() }, { color: C.burdeos, reg: regOf(54) });
    ink(ctx, { path: (() => { const p = new Path2D(); p.ellipse(cx, cy + 6, rx - 22, ry - 16, 0, 0, 7); return p; })() }, { color: C.acai, reg: regOf(55) });
    logo(ctx, 'crema', cx, cy + 165, 360);
    // toppings, one per beat, in rows across the açaí surface
    const surf = (u, v) => [cx + (u - .5) * 2 * (rx - 50), cy + (v - .5) * 2 * (ry - 30) + 6];
    const drop = (t0, fn) => { const k = t - t0; if (k < -.35) return; const dy = k < 0 ? -1800 * k * k : -Math.max(0, Math.sin(k * 18) * 14 * Math.exp(-k * 9)); ctx.save(); ctx.translate(0, dy); fn(); ctx.restore(); };
    drop(19.0, () => { const g = new Path2D(), g2 = new Path2D(); for (let k = 0; k < 34; k++) { const [x, y] = surf(.06 + hash(k) * .26, .15 + hash(k * 3) * .7); const r = 9 + hash(k * 5) * 9; g.moveTo(x + r, y); g.ellipse(x, y, r * 1.2, r * .8, hash(k) * 3, 0, 7); g.closePath(); if (k % 3 === 0) { g2.moveTo(x + 4, y - 2); g2.arc(x, y - 2, 4, 0, 7); g2.closePath(); } } ink(ctx, { path: g }, { color: C.mango, reg: regOf(56) }); ink(ctx, { path: g2 }, { color: C.platano, sheen: 0 }); });
    drop(19.5, () => { const f = new Path2D(), sd = new Path2D(); for (let k = 0; k < 5; k++) { const [x, y] = surf(.36 + (k % 2) * .08, .12 + k * .18); f.moveTo(x - 30, y + 14); f.quadraticCurveTo(x, y - 38, x + 30, y + 14); f.closePath(); for (let q = 0; q < 3; q++) { sd.moveTo(x - 10 + q * 10 + 2.5, y); sd.arc(x - 10 + q * 10, y, 2.5, 0, 7); sd.closePath(); } } ink(ctx, { path: f }, { color: C.fresa, reg: regOf(57) }); ink(ctx, { path: sd }, { color: C.platano, sheen: 0 }); });
    drop(20.0, () => { const b = new Path2D(), r2 = new Path2D(); for (let k = 0; k < 6; k++) { const [x, y] = surf(.55 + (k % 2) * .07, .1 + k * .15); b.moveTo(x + 30, y); b.ellipse(x, y, 30, 18, 0, 0, 7); b.closePath(); r2.moveTo(x + 8, y); r2.ellipse(x, y, 8, 5, 0, 0, 7); r2.closePath(); } ink(ctx, { path: b }, { color: C.platano, reg: regOf(58) }); ink(ctx, { path: r2 }, { color: C.mango, sheen: 0 }); });
    drop(20.5, () => { const a = new Path2D(), l = new Path2D(); for (let k = 0; k < 14; k++) { const [x, y] = surf(.74 + hash(k * 2) * .2, .12 + hash(k * 4) * .76); a.moveTo(x + 15, y); a.arc(x, y, 15, 0, 7); a.closePath(); l.moveTo(x - 4 + 4, y - 5); l.arc(x - 4, y - 5, 4, 0, 7); l.closePath(); } ink(ctx, { path: a }, { color: C.lila, reg: regOf(59) }); ink(ctx, { path: l }, { color: C.crema, sheen: 0 }); });
    drop(21.0, () => { const d = new Path2D(); const pts = []; for (let k = 0; k <= 30; k++) { const u = k / 30; pts.push(surf(.08 + u * .84, .5 + Math.sin(u * 18) * .28)); } for (let i = 0; i < 30; i++) { const a = pts[i], b = pts[i + 1], nx = -(b[1] - a[1]), ny = b[0] - a[0], L = Math.hypot(nx, ny) || 1, w = 6; d.moveTo(a[0] + nx / L * w, a[1] + ny / L * w); d.lineTo(b[0] + nx / L * w, b[1] + ny / L * w); d.lineTo(b[0] - nx / L * w, b[1] - ny / L * w); d.lineTo(a[0] - nx / L * w, a[1] - ny / L * w); d.closePath(); } ink(ctx, { path: d, rule: 'nonzero' }, { color: C.mango, reg: regOf(60), clip: seg(t, 21.0, 21.6) < 1 ? wipeRegion([0, 0, W, H], 'right', seg(t, 21.0, 21.6), 4) : null }); });
    textBlock(ctx, t, TXT[4], C.burdeos);
  };
  diagSweep(ctx, t, 18.0, .4, () => sTienda(17.999), scene, C.burdeos);
  // 22.85–23.1: the shop door frame passes in front of the camera (the walk out into the street)
  const dw = seg(t, 22.8, 23.0); if (dw > 0) { const x = lerp(-1300, 1300, dw); ink(ctx, { path: rectPath(x - 200, -50, 1500, H + 100) }, { color: C.burdeos, sheen: 0 }); ink(ctx, { path: rectPath(x + 1100, -50, 60, H + 100) }, { color: C.azulejo, sheen: 0 }); }
}
// Eixample street, a girl walking toward us
function facades(t) {
  const ctx = G, vp = [540, 860];
  const z = lerp(1, 1.1, seg(t, 23, 29));
  ctx.setTransform(z, 0, 0, z, vp[0] * (1 - z), vp[1] * (1 - z));
  ink(ctx, { path: rectPath(-100, -100, W + 200, H + 200) }, { color: C.platano, sheen: 0 });
  ink(ctx, { path: unionPath([rectPath(-100, -100, W + 200, 140), bandSteps(-100, W + 200, 120, 420, 5)]) }, { color: C.mango, reg: regOf(61), sheen: .5 });
  // two facades in perspective (left lit in mango, right in shade)
  const side = (s) => {
    const xN = s < 0 ? -40 : W + 40, xF = vp[0] + s * 150, yT = -150, yB = 1700, fT = vp[1] - 420, fB = vp[1] + 260;
    const F = polyPath([[xN, yT], [xF, fT], [xF, fB], [xN, yB]]);
    const win = new Path2D(), iron = new Path2D();
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
      const u0 = .08 + i * .15, u1 = u0 + .08, v0 = .12 + j * .2, v1 = v0 + .12;
      const P = (u, v) => [lerp(xN, xF, u), lerp(lerp(yT, yB, v), lerp(fT, fB, v), u)];
      const q = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]; win.moveTo(...q[0]); q.slice(1).forEach(p => win.lineTo(...p)); win.closePath();
      const b0 = P(u0 - .015, v1 - .03), b1 = P(u1 + .015, v1 - .03), b2 = P(u1 + .015, v1 + .01), b3 = P(u0 - .015, v1 + .01);
      iron.moveTo(...b0); iron.lineTo(...b1); iron.lineTo(...b2); iron.lineTo(...b3); iron.closePath();
    }
    return { F, win, iron };
  };
  const L = side(-1), R = side(1);
  ink(ctx, { path: L.F }, { color: C.mango, reg: regOf(62) }); ink(ctx, { path: R.F }, { color: C.azulejo, reg: regOf(63) });
  ink(ctx, { path: L.win }, { color: C.azulejo, reg: regOf(64) }); ink(ctx, { path: R.win }, { color: C.acai, reg: regOf(65) });
  ink(ctx, { path: unionPath([L.iron, R.iron]) }, { color: C.acai, reg: regOf(66) });
  // street and pavement
  ink(ctx, { path: polyPath([[-100, 1700], [vp[0] - 150, vp[1] + 260], [vp[0] + 150, vp[1] + 260], [W + 100, 1700], [W + 100, 2100], [-100, 2100]]) }, { color: mix(C.platano, C.mango, .45), reg: regOf(67) });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
function girl(t) {
  const ctx = G;
  const st = Math.floor(t * 15) / 15;          // characters on twos (15 fps)
  const walk = t < 25.4 ? 1 : 1 - ss(seg(t, 25.4, 25.9));
  const bob = Math.abs(Math.sin(st * Math.PI * 2)) * 10 * walk, sway = Math.sin(st * Math.PI * 2) * 6 * walk;
  const cx = 540 + sway, hy = 640 - bob;
  const raise = eio(seg(t, 25.5, 26.2)), push = ei(seg(t, 28.2, 29.0));
  // jeans
  ink(ctx, { path: polyPath([[cx - 150, 1330 - bob], [cx + 150, 1330 - bob], [cx + 170, 2000], [cx + 20, 2000], [cx, 1500 - bob], [cx - 20, 2000], [cx - 170, 2000]]) }, { color: C.azulejo, reg: regOf(71) });
  // jacket (oversize lila), the top in paper between the lapels
  const jk = polyPath([[cx - 210, 820 - bob], [cx + 210, 820 - bob], [cx + 250, 1400 - bob], [cx - 250, 1400 - bob]]);
  ink(ctx, { path: jk }, { color: C.lila, reg: regOf(72) });
  ink(ctx, { path: polyPath([[cx - 60, 820 - bob], [cx + 60, 820 - bob], [cx + 50, 1400 - bob], [cx - 50, 1400 - bob]]) }, { color: C.crema, reg: regOf(73) });
  ink(ctx, { path: unionPath([polyPath([[cx - 60, 820 - bob], [cx - 10, 820 - bob], [cx - 70, 1080 - bob], [cx - 110, 1060 - bob]]), polyPath([[cx + 60, 820 - bob], [cx + 10, 820 - bob], [cx + 70, 1080 - bob], [cx + 110, 1060 - bob]])]) }, { color: mix(C.lila, C.acai, .45), reg: regOf(74) });
  // neck + head
  ink(ctx, { path: rectPath(cx - 40, hy + 60, 80, 120) }, { color: C.mango, reg: regOf(75) });
  const hair = new Path2D(); hair.ellipse(cx, hy - 10, 135, 150, 0, Math.PI * .95, Math.PI * 2.05); hair.lineTo(cx + 140, hy + 150); hair.lineTo(cx - 140, hy + 150); hair.closePath();
  ink(ctx, { path: hair }, { color: C.acai, reg: regOf(76) });
  const face = new Path2D(); face.ellipse(cx, hy + 10, 100, 122, 0, 0, 7);
  ink(ctx, { path: face }, { color: C.platano, reg: regOf(77) });
  const bangs = new Path2D(); bangs.ellipse(cx, hy - 90, 112, 60, 0, Math.PI, 0); bangs.closePath();
  ink(ctx, { path: bangs }, { color: C.acai, reg: regOf(78) });
  // sunglasses
  ink(ctx, { path: unionPath([(() => { const p = new Path2D(); p.roundRect(cx - 92, hy - 22, 82, 56, 18); p.roundRect(cx + 10, hy - 22, 82, 56, 18); p.rect(cx - 12, hy - 12, 24, 10); return p; })()]) }, { color: C.acai, reg: regOf(79) });
  ink(ctx, { path: unionPath([rectPath(cx - 80, hy - 14, 20, 8), rectPath(cx + 22, hy - 14, 20, 8)]) }, { color: C.lila, sheen: 0 });
  // mouth
  const m = new Path2D(); m.ellipse(cx, hy + 72, 26, 10 + 6 * raise, 0, 0, Math.PI); m.closePath(); ink(ctx, { path: m }, { color: C.fresa, reg: regOf(80) });
  // headphones (accent)
  const band = new Path2D(); band.ellipse(cx, hy - 20, 150, 165, 0, Math.PI * 1.02, Math.PI * 1.98); band.ellipse(cx, hy - 20, 128, 143, 0, Math.PI * 1.98, Math.PI * 1.02, true); band.closePath();
  ink(ctx, { path: unionPath([band, (() => { const p = new Path2D(); p.roundRect(cx - 170, hy - 30, 56, 100, 24); p.roundRect(cx + 114, hy - 30, 56, 100, 24); return p; })()]) }, { color: C.fresa, reg: regOf(81) });
  // arms: left hangs, right brings the cup up toward the camera
  const sL = [cx - 200, 860 - bob], sR = [cx + 200, 860 - bob];
  const armPath = (a, b, w) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L * w, ny = dx / L * w; return polyPath([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]); };
  ink(ctx, { path: armPath(sL, [cx - 250, 1360 - bob], 55) }, { color: C.lila, reg: regOf(82) });
  ink(ctx, { path: circlePath(cx - 250, 1380 - bob, 36) }, { color: C.platano, reg: regOf(83) });
  const handRest = [cx + 270, 1320 - bob], handUp = [cx + 210, 1060];
  const hand = [lerp(handRest[0], handUp[0], raise), lerp(handRest[1], handUp[1], raise)];
  ink(ctx, { path: armPath(sR, hand, 55) }, { color: mix(C.lila, C.acai, .2), reg: regOf(84) });
  // the cup: a Moimo açaí smoothie, logo in crema, raised to the camera, then pushed into the lens
  const s = lerp(.75, 1.15, raise) * lerp(1, 9, push);
  const cxp = lerp(hand[0], 540, push), cyp = hand[1] + 120 * s;
  cup(ctx, t, cxp, cyp, s, [[C.acai, 0, .5, 1], [C.lila, .5, .62, 2], [C.acai, .62, .8, 3], [C.mango, .8, .88, 1], [C.acai, .88, 1.05, 0]], 210 * s, 0, { lid: true, straw: C.fresa });
  ink(ctx, { path: (() => { const p = new Path2D(); p.ellipse(hand[0] + (cxp - hand[0]), cyp - 120 * s, 70 * s, 54 * s, 0, 0, 7); return p; })() }, { color: C.platano, reg: regOf(85), alpha: push > 0 ? 0 : 1 });
}
function sCalle(t) {
  const ctx = G;
  facades(t);
  girl(t);
  textBlock(ctx, t, TXT[5], C.burdeos, C.platano);
}
function sEtiquetas(t) {
  const ctx = G;
  ink(ctx, { path: rectPath(0, 0, W, H) }, { color: C.acai, sheen: 0 });               // what the cup left on screen
  pull(ctx, t, { path: rectPath(-20, -20, W + 40, H + 40) }, C.crema, 29.0, .25, { dir: 'down', k: 91 });
  if (t < 29.1) return;
  // smoothie colour bands top and bottom
  const cols = [C.verde, C.rosa, C.mango, C.lila];
  cols.forEach((c, i) => { pull(ctx, t, { path: unionPath([rectPath(i * 270, 0, 270, 200), rectPath(i * 270, 1560, 270, 400)]) }, c, 29.05 + i * .06, .2, { k: 92 + i, noBlade: true }); });
  // four smoothie cups in a row
  cols.forEach((c, i) => {
    const k = back(seg(t, 29.1 + i * .08, 29.35 + i * .08), 2.2); if (k <= 0) return;
    ctx.save(); const x = 156 + i * 256, y = 1530; ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y);
    cup(ctx, t, x, y, .82, [[c, 0, .55, i], [C.crema, .55, .62, i + 1], [c, .62, 1.05, 0]], 110, 0, { lid: true, straw: C.crema });
    ctx.restore();
  });
  // tags with a bounce, on the beats
  const tag = (t0, label, col, y) => {
    const k = back(seg(t, t0, t0 + .15), 2.4); if (k <= 0) return;
    ctx.save(); ctx.translate(540, y); ctx.scale(k, k);
    ctx.font = '700 84px Poppins'; const w = ctx.measureText(label).width + 120;
    const p = new Path2D(); p.roundRect(-w / 2, -70, w, 140, 70);
    ink(ctx, { path: p }, { color: col, reg: regOf(y), sheen: 1, trap: 1 });
    ink(ctx, { path: rectPath(0, 0, 1, 1), paint: (c, cc) => { c.font = '700 84px Poppins'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = cc; c.fillText(label, 0, 6); } }, { color: pick(col), reg: [1, -1] });
    ctx.restore();
  };
  tag(29.0, 'Vegano', C.verde, 660);
  tag(29.25, 'Sin gluten', C.rosa, 890);
}
function sCierre(t) {
  const ctx = G;
  const fin = () => {
    ink(ctx, { path: rectPath(0, 0, W, H) }, { color: C.burdeos, sheen: 0 });
    // berries floating
    for (let i = 0; i < 16; i++) {
      const x = 80 + hash(i * 3.3) * 920, y = 300 + hash(i * 5.1) * 1250 - (t - 32) * (20 + hash(i) * 30) + Math.sin(t * 1.5 + i) * 10, r = 16 + hash(i * 7) * 22;
      if (y > 560 && y < 1260 && x > 120 && x < 960) continue;   // keep the lockup clear
      ink(ctx, { path: circlePath(x, y, r) }, { color: C.acai, reg: [1, -1] });
      ink(ctx, { path: circlePath(x - r * .3, y - r * .3, r * .3) }, { color: C.lila, sheen: 0 });
    }
    // the logo: loose, then snapped into register at 32.4 with a small bounce (uniform scale only)
    const k = seg(t, 32.4, 32.9), s = t < 32.4 ? .96 : 1 + Math.sin(k * Math.PI * 3) * .05 * (1 - k);
    const off = t < 32.4 ? 14 : 0;
    ctx.save(); ctx.translate(540, 800); ctx.scale(s, s);
    if (off) { ctx.save(); ctx.globalAlpha = .55; logo(ctx, 'crema', off, -off, 900); ctx.restore(); }
    logo(ctx, 'crema', 0, 0, 900);
    ctx.restore();
    const tx = (t0, str, font, y, col, id) => { if (t < t0) return; pull(ctx, t, { path: rectPath(0, 0, 1, 1), paint: (c, cc) => { c.font = font; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = cc; c.fillText(str, 540, y); } }, col, t0, .3, { dir: 'right', box: [80, y - 90, 920, 120], k: id }); };
    tx(32.5, 'Berry Good Vibes Only', '700 80px Poppins', 1100, C.crema, 101);
    tx(32.8, '@moimo_es', '600 60px Poppins', 1215, C.platano, 102);
  };
  diagSweep(ctx, t, 32.0, .35, () => sEtiquetas(31.999), fin, C.burdeos);
}

const SCENE = { selva: sSelva, racimo: sRacimo, mapa: sMapa, tienda: sTienda, bowl: sBowl, calle: sCalle, etiquetas: sEtiquetas, cierre: sCierre };
let G = null;
export function render(ctx, t) {
  G = ctx; t = clamp(t, 0, DUR - 1e-3);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  paperSheet(ctx, T, 0, 0, W, H);
  SQ = [];
  const [shot] = shotAt(t);
  ctx.save(); SCENE[shot[0]](t); ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  inkFinish(ctx, T, 0, 0, W, H);
  drawSqueegees(ctx);
}
