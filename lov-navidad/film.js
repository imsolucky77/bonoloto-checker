// LŌV Ferments: "Recárgate de LŌV" — a winter / Christmas self-care promo. 1080×1920, 30 s, 24 fps, 120 BPM (1 beat = 0.5 s).
// Plates (channels of the plate canvas): R = Teal, G = Fluorescent Pink, B = Yellow. A colour is [teal, pink, yellow] densities 0..1.
// Idea: the winter city is printed in one cold ink (Teal). The LŌV can brings the other two plates back: you recharge with colour.
// The cans and the logo are the brand's own images, placed unchanged and printed through the three plates (a photo separated into riso inks).
import { g, W, H, clear, rect, rrect, line, circle, ellipse, poly, over, layer, blob, ring, curve } from './draw.js';
import { clamp, lerp, seg, ss, eio, eo, ei, back, hash } from '/core/lib.js';

export const DUR = 30;
export const SHOTS = [['winter', 0, 3.5], ['recharge', 3.5, 7.5], ['cafe', 7.5, 10.1], ['healthy', 10.1, 12.7], ['shop', 12.7, 15.3], ['bar', 15.3, 17.9], ['xmas', 17.9, 21.4], ['bike', 21.4, 24.8], ['end', 24.8, 30]];
const T = n => SHOTS.find(s => s[0] === n)[1];
const shotAt = t => { for (let i = SHOTS.length - 1; i >= 0; i--) if (t >= SHOTS[i][1]) return [SHOTS[i], i]; return [SHOTS[0], 0]; };

// ───────── texts (all words of the film; every line is a paper knockout on the plates) ─────────
export const TXT = [
  { id: 'hook', t0: .1, t1: 3.5, lines: ['¿Batería baja', 'este invierno?'], y: 380, size: 96 },
  { id: 'rec', t0: 4.55, t1: 7.45, lines: ['Recárgate', 'de LŌV.'], y: 360, size: 118 },
  { id: 'cafe', t0: 7.5, t1: 10.15, lines: ['En tu café', 'favorito'], y: 360, size: 104 },
  { id: 'healthy', t0: 10.2, t1: 12.75, lines: ['En tu', 'healthy spot'], y: 360, size: 104 },
  { id: 'shop', t0: 12.8, t1: 15.35, lines: ['En tu', 'tienda bio'], y: 360, size: 104 },
  { id: 'bar', t0: 15.3, t1: 17.95, lines: ['Y de grifo,', 'en tu bar'], y: 360, size: 104 },
  { id: 'xmas', t0: 18.0, t1: 21.45, lines: ['Esta Navidad,', 'cuídate.'], y: 360, size: 100 },
  { id: 'bike', t0: 21.5, t1: 24.85, lines: ['Y si no sales,', 'te la llevamos.'], y: 360, size: 92 },
  { id: 'cta', t0: 25.7, t1: 29.9, lines: ['Recárgate en'], y: 1330, size: 80 },
  { id: 'web', t0: 25.85, t1: 29.9, lines: ['lovferments.com'], y: 1460, size: 92 },
];
export let BOXES = [];

// ───────── sound / cue events (read by mix.py through events.json) ─────────
export const EV = [];
const ev = (t, type, o = {}) => EV.push({ t, type, ...o });
ev(0, 'amb', { kind: 'rain', t1: 3.6 }); ev(.6, 'beep'); ev(1.6, 'beep'); ev(2.6, 'beep');
ev(3.5, 'drop'); ev(4.4, 'pssht'); ev(4.45, 'roller', { plate: 'pink' }); ev(4.7, 'roller', { plate: 'yellow' }); [5.0, 5.25, 5.5, 5.75].forEach((t, i) => ev(t, 'charge', { i }));
for (const n of ['cafe', 'healthy', 'shop', 'bar']) { ev(T(n), 'cut'); ev(T(n) + .3, 'place'); }
ev(T('bar') + .8, 'pour', { d: 1.4 }); ev(T('cafe') + .5, 'steam', { d: 1.8 });
ev(T('xmas'), 'cut'); ev(T('xmas') + 2.0, 'clink'); ev(T('bike'), 'cut'); ev(T('bike') + .1, 'bike', { d: 1.4 }); ev(T('bike') + 1.5, 'brake'); ev(T('bike') + 2.0, 'lid'); [2.25, 2.4, 2.55].forEach((d, i) => ev(T('bike') + d, 'pop', { i }));
ev(T('end'), 'cut'); [.2, .35, .5, .65].forEach((d, i) => ev(T('end') + d, 'stamp', { i })); ev(T('end') + .8, 'logo');
TXT.forEach(s => ev(s.t0, 'sign'));
ev(7.5, 'amb', { kind: 'cafe', t1: T('xmas') }); ev(T('xmas'), 'amb', { kind: 'dinner', t1: T('bike') }); ev(T('bike'), 'amb', { kind: 'street', t1: T('end') });

// ───────── print parameters ─────────
const KICKS = [[3.5, 10], [4.45, 9], [5, 4], [5.5, 4], [7.5, 8], [10.1, 8], [12.7, 8], [15.3, 8], [17.9, 8], [19.9, 12], [21.4, 8], [23.4, 6], [24.8, 9], [25, 5], [25.3, 5]];
function regist(t) {
  const st = shotAt(t)[1] + 1, base = [[0, 0], [3, -2], [-3, 2.5]];
  const off = base.map((b, i) => [b[0] + (hash(st * 3 + i) - .5) * (i ? 3 : 1), b[1] + (hash(st * 7 + i + 50) - .5) * (i ? 3 : 1)]);
  for (const [tk, amp] of KICKS) {
    const x = t - tk; if (x < 0 || x > .5) continue;
    const e = Math.exp(-x * 11) * Math.cos(x * 34);
    for (let i = 0; i < 3; i++) { const a = hash(tk * 13 + i * 5) * 6.283; off[i][0] += Math.cos(a) * amp * e * (i ? 1 : .5); off[i][1] += Math.sin(a) * amp * e * (i ? 1 : .5); }
  }
  return off;
}
function plates(t) {
  const sw = a => lerp(-60, W + 200, eio(seg(t, a, a + .5)));
  if (t < 4.45) return { gate: [1, 0, 0], sweep: [1e5, 1e5, 1e5] };   // winter: Teal only
  return { gate: [1, 1, 1], sweep: [1e5, t < 5 ? sw(4.45) : 1e5, t < 5.3 ? sw(4.7) : 1e5] };
}

// ───────── helpers ─────────
const id = () => g.setTransform(1, 0, 0, 1, 0, 0);
const cam = (z, px, py, dx = 0, dy = 0) => g.setTransform(z, 0, 0, z, px - z * px + dx, py - z * py + dy);
const step = t => Math.floor(t * 12) / 12;   // characters on twos
const SKIN = [0, .18, .32], SLEEVES = [[.6, .1, 0], [0, .75, .2], [.25, 0, .8]];
export const IMG = {};
// a brand image printed through the plates: photo RGB → ink densities (1 − channel), knockout where opaque
function photo(img, x, y, w, h, a = 0) {
  g.save(); g.translate(x, y); g.rotate(a); g.filter = 'invert(1)'; g.drawImage(img, -w / 2, -h, w, h); g.filter = 'none'; g.restore();
}
const CANW = 540, CANH = 770;   // the cropped can images; the can body spans x 21..409 of 540, y 26..729 of 770
function canImg(name, x, y, s, a = 0) { photo(IMG[name], x, y + 41 * s, CANW * s, CANH * s, a); }   // (x, y) = centre of the can's bottom
// the logo (white on transparent) as a mask filled with one ink colour
function logoInk(x, y, w, c) {
  const im = IMG.logo, h = w * im.height / im.width;
  const cv = logoInk.cv || (logoInk.cv = document.createElement('canvas')); cv.width = Math.ceil(w); cv.height = Math.ceil(h);
  const x2 = cv.getContext('2d'); x2.clearRect(0, 0, cv.width, cv.height); x2.drawImage(im, 0, 0, w, h); x2.globalCompositeOperation = 'source-in';
  x2.fillStyle = `rgb(${c.map(v => Math.round(v * 255)).join(',')})`; x2.fillRect(0, 0, w, h);
  g.drawImage(cv, x - w / 2, y - h / 2);
}
function bubbles(t, seed, n, x0, x1, y0, y1, vmin, vmax, rmin, rmax, col = [0, 0, 0]) {
  for (let i = 0; i < n; i++) {
    const h1 = hash(seed + i * 1.37), h2 = hash(seed + i * 2.91), h3 = hash(seed + i * 4.13), v = lerp(vmin, vmax, h2), span = (y1 - y0) / v;
    const a = (((t + h1 * 9) % span) + span) % span, y = y1 - a * v, x = lerp(x0, x1, h3) + Math.sin(a * 4 + i) * 10;
    const r = lerp(rmin, rmax, hash(seed + i * 6.7)); ring(x, y, r, Math.max(2, r * .22), col); circle(x - r * .35, y - r * .35, Math.max(1.5, r * .16), col);
  }
}
function battery(x, y, s, lvl, col, blink = 1) {   // an outline battery with bars
  g.save(); g.translate(x, y); g.scale(s, s);
  rrect(-150, -70, 280, 140, 22, col); rrect(-136, -56, 252, 112, 14, [0, 0, 0]); rrect(130, -28, 26, 56, 8, col);
  for (let i = 0; i < 4; i++) if (lvl > i) rrect(-124 + i * 61, -44, 50, 88, 8, i === 0 ? [col[0], col[1], col[2]].map(v => v * blink) : col);
  g.restore();
}
function sagrada(x, y, s, c) {
  const sp = [[-150, 330, 30], [-95, 400, 34], [-40, 460, 36], [0, 560, 44], [45, 470, 36], [100, 410, 34], [155, 340, 30], [-200, 250, 26], [205, 260, 26]];
  for (const [dx, h, w] of sp) { const bx = x + dx * s, ww = w * s, hh = h * s;
    poly([[bx - ww, y], [bx - ww * .8, y - hh * .55], [bx - ww * .25, y - hh * .97], [bx + ww * .25, y - hh * .97], [bx + ww * .8, y - hh * .55], [bx + ww, y]], c); circle(bx, y - hh, ww * .42, c); }
  rect(x - 230 * s, y - 150 * s, 460 * s, 150 * s, c);
}
// Eixample façade: balconies and tall windows
function facade(x, y, w, h, wall, win, lit, seed) {
  rect(x, y, w, h, wall);
  const cols = Math.max(2, Math.round(w / 120)), rows = Math.floor(h / 210);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const wx = x + (c + .5) * w / cols - 28, wy = y + 50 + r * 210, on = hash(seed + r * 7 + c * 3) < .38;
    rect(wx, wy, 56, 120, on ? lit : win); rect(wx - 14, wy + 120, 84, 10, wall.map(v => Math.min(1, v + .15)));
    for (let k = 0; k < 6; k++) rect(wx - 12 + k * 15, wy + 92, 3, 28, wall.map(v => Math.min(1, v + .15)));
  }
}

// ───────── 1. Winter, 0–3.5 (Teal only) ─────────
function sWinter(t) {
  clear([.72, 0, 0]);
  cam(lerp(1, 1.06, seg(t, 0, 3.5)), 540, 1100);
  rect(-50, -50, W + 100, 900, [.5, 0, 0]);
  facade(-40, 520, 470, 1100, [.82, 0, 0], [.95, 0, 0], [.12, 0, 0], 3); facade(650, 460, 480, 1200, [.78, 0, 0], [.95, 0, 0], [.12, 0, 0], 9);
  rect(-50, 1560, W + 100, 500, [.9, 0, 0]); rect(-50, 1560, W + 100, 12, [.4, 0, 0]);
  for (let i = 0; i < 6; i++) rect(80 + i * 180, 1660 + (i % 2) * 40, 90, 6, [.6, 0, 0]);   // wet street reflections
  // the shop window with a low-battery sign (one bar blinking)
  rect(300, 980, 480, 360, [.95, 0, 0]); rect(316, 996, 448, 328, [.35, 0, 0]);
  battery(540, 1160, .95, 1, [0, 0, 0], Math.floor(t * 2) % 2 ? 1 : .2);
  // a passer-by under an umbrella, hunched against the wind (a flat figure)
  const tt = step(t), px = lerp(-140, 1220, tt / 3.5), bob = Math.abs(Math.sin(tt * 7)) * 8;
  layer(() => {
    g.save(); g.translate(px, 1560 - bob);
    line([[-14, -10], [-30 + Math.sin(tt * 7) * 26, 0 + 0]], 22, [1, 0, 0]); line([[14, -10], [30 - Math.sin(tt * 7) * 26, 0]], 22, [1, 0, 0]);
    rrect(-46, -210, 92, 210, 30, [1, 0, 0]); circle(10, -232, 34, [1, 0, 0]);
    line([[20, -160], [40, -330]], 8, [1, 0, 0]);
    g.rotate(-.25 + Math.sin(tt * 3) * .05); blob([[-170, -330], [-90, -420], [40, -440], [160, -380], [190, -320], [0, -330]], [1, 0, 0]);
    g.restore();
  }, 6);
  // rain: knockout streaks, slanted by the wind
  for (let i = 0; i < 90; i++) { const sp = 1400 + hash(i) * 600, x0 = hash(i * 3.1) * (W + 400) - 200, y = ((hash(i * 7.3) * 2400 + t * sp) % 2400) - 300;
    line([[x0 + y * .25, y], [x0 + (y + 60) * .25, y + 60]], 3, [0, 0, 0]); }
  id();
}
// ───────── 2. Recharge, 3.5–7.5: the can drops in; Pink and Yellow roll on; the battery fills ─────────
function sRecharge(t) {
  const u = t - 3.5;
  clear([0, 0, 1]);
  cam(lerp(1.02, 1.1, eio(seg(u, 0, 4))), 540, 1100);
  rect(-200, 1500, W + 400, 800, [0, .2, 1]); ellipse(560, 1528, 300, 46, 0, [0, .5, 1]);
  bubbles(t, 11, 26, 40, 1040, 300, 1600, 260, 520, 8, 30);
  const drop = back(seg(u, 0, .45), 1.6), y = lerp(-400, 1530, drop);
  canImg('tropical', 540, y, 1.08);
  if (u > .9) { const k = seg(u, .9, 1.6); over(() => { for (let i = 0; i < 3; i++) ring(540, 1100, 40 + eo(k) * (260 + i * 80), 18 * (1 - k), [[1, 0, 0], [0, 1, 0], [0, 0, 1]][i]); }); }
  const lvl = u < 1.5 ? 1 : 1 + Math.floor(seg(u, 1.5, 2.3) * 3.99);
  battery(540, 660, .55, lvl, [0, 1, .25]);
  bubbles(t + 7, 23, 12, 60, 1020, 200, 1700, 360, 620, 14, 44);
  id();
}
// ───────── 3a. The café, 7.5–10.1: an espresso machine, cups, steam, the Sunny can on the counter ─────────
function sCafe(t) {
  const u = t - T('cafe');
  clear([0, .15, .45]);
  cam(lerp(1.06, 1, eio(seg(u, 0, 2.6))), 540, 1200);
  for (let i = 0; i < 5; i++) rect(-50, 560 + i * 70, W + 100, 8, [.1, .25, .5]);   // tiled wall
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const x = 120 + i * 150, y = 620 + r * 170; rect(x - 50, y + 60, 120, 10, [.4, .3, .3]); rrect(x - 30, y, 60, 60, 10, [0, .05, .15]); }
  rect(-50, 1300, W + 100, 700, [.15, .4, .65]); rect(-50, 1300, W + 100, 34, [.3, .55, .75]);
  // espresso machine
  rrect(120, 980, 380, 320, 30, [.35, .2, .15]); rrect(140, 1000, 340, 90, 16, [.15, .1, .05]); for (const x of [220, 400]) { rect(x - 14, 1090, 28, 70, [.8, .7, .5]); }
  for (const x of [220, 400]) { rrect(x - 40, 1230, 80, 70, 14, [0, 0, 0]); rrect(x - 40, 1230, 80, 70, 14, [.05, .05, .1]); }
  for (let i = 0; i < 3; i++) { const k = ((u * .7 + i * .33) % 1); curve([[220 + Math.sin(k * 6 + i) * 14, 1220 - k * 160], [220 + Math.sin(k * 6 + i + 1) * 20, 1180 - k * 160], [220, 1140 - k * 160]], 8 * (1 - k), [0, 0, 0]); }
  const k = back(seg(u, .2, .6), 1.4); canImg('sunny', 760, lerp(1500, 1318, k), .82);
  id();
}
// ───────── 3. The healthy spot, 7.5–11.5 ─────────
function plant(x, y, s, sway, t) {
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .32 + Math.sin(t * 1.3 + i) * .04 * sway, L = (150 + hash(i * 5 + x) * 90) * s;
    const tip = [x + Math.cos(a) * L, y + Math.sin(a) * L]; blob([[x, y], [lerp(x, tip[0], .5) + 26 * s, lerp(y, tip[1], .5)], tip, [lerp(x, tip[0], .5) - 26 * s, lerp(y, tip[1], .5)]], [.75, 0, .8]); }
  rrect(x - 60 * s, y - 10, 120 * s, 110 * s, 12, [.2, .65, .35]);
}
function sHealthy(t) {
  const u = t - T('healthy');
  clear([0, .1, .28]);
  cam(lerp(1, 1.08, eio(seg(u, 0, 4))), 540, 1200, lerp(20, -20, seg(u, 0, 4)));
  // the window: the cold city outside, still Teal
  rect(90, 560, 900, 620, [.75, 0, 0]); for (let i = 0; i < 9; i++) rect(110 + i * 100, 860 - hash(i * 3) * 220, 80, 400, [.9, 0, 0]);
  for (let i = 0; i < 40; i++) { const y = ((hash(i * 7.3) * 640 + t * 900) % 640) + 560, x = 100 + hash(i * 3.1) * 880; line([[x, y], [x + 10, y + 34]], 3, [.4, 0, 0]); }
  rect(70, 540, 940, 22, [.3, .35, .55]); rect(70, 1180, 940, 26, [.3, .35, .55]); rect(530, 560, 20, 620, [.3, .35, .55]);
  // hanging plants and shelves of jars (the fermenting world)
  for (const [x, l] of [[200, 150], [880, 220]]) { line([[x, 380], [x, 380 + l]], 4, [.5, .3, .3]); plant(x, 380 + l + 80, .7, 1, t); }
  // the counter
  rect(-50, 1300, W + 100, 700, [.12, .38, .62]); rect(-50, 1300, W + 100, 34, [.3, .5, .7]);
  // a bowl of greens and a little plate
  ellipse(300, 1290, 170, 40, 0, [.05, .05, .1]); poly([[130, 1290], [470, 1290], [420, 1380], [180, 1380]], [.15, .5, .05]);
  for (let i = 0; i < 12; i++) blob([[220 + i * 20, 1286], [240 + i * 20, 1230 - hash(i) * 40], [262 + i * 20, 1286]], [.7, 0, .9]);
  for (let i = 0; i < 5; i++) circle(230 + i * 50, 1270, 16, [0, .85, .5]);
  plant(870, 1300, .9, 1, t);
  const k = back(seg(u, .2, .6), 1.4); canImg('baya', 620, lerp(1500, 1318, k), .82);
  id();
}
// ───────── 3c. The organic shop, 12.7–15.3: shelves of jars and bulk bins, a basket of fruit, the Clara can ─────────
function sShop(t) {
  const u = t - T('shop');
  clear([.05, .05, .25]);
  cam(lerp(1, 1.07, eio(seg(u, 0, 2.6))), 540, 1150, lerp(-20, 20, seg(u, 0, 2.6)));
  for (let r = 0; r < 4; r++) {
    const y = 640 + r * 190; rect(40, y + 120, 1000, 18, [.2, .45, .7]);
    for (let i = 0; i < 7; i++) { const x = 100 + i * 140, h = 90 + hash(r * 9 + i) * 30, c = [[0, .5, .9], [.6, 0, .9], [0, .75, .5], [0, .3, .5], [.5, .45, 0]][(r + i) % 5];
      rrect(x - 40, y + 120 - h, 80, h, 10, [.08, .05, .1]); rect(x - 34, y + 120 - h * .7, 68, h * .7 - 6, c); rect(x - 30, y + 116 - h, 60, 12, [.6, .5, .1]); }
  }
  rect(-50, 1300, W + 100, 700, [.2, .5, .75]); rect(-50, 1300, W + 100, 30, [.35, .6, .8]);
  // a basket of oranges and pears
  poly([[110, 1230], [430, 1230], [400, 1320], [140, 1320]], [.3, .55, .8]); for (let i = 0; i < 8; i++) { const x = 150 + (i % 4) * 75, y = 1210 - Math.floor(i / 4) * 40; circle(x, y, 34, i % 3 ? [0, .55, 1] : [.6, 0, .9]); }
  const k = back(seg(u, .2, .6), 1.4); canImg('clara', 720, lerp(1500, 1318, k), .82);
  id();
}
// ───────── 4. The cool spot, 11.5–15.5 ─────────
function sCool(t) {
  const u = t - T('bar');
  clear([.75, .45, 0]);
  cam(lerp(1.08, 1, eio(seg(u, 0, 4))), 540, 1100);
  // a wall of neon: pink tubes overprinted, flickering on
  over(() => { const on = u > .3 ? (u < .5 ? (Math.floor(u * 30) % 2) : 1) : 0;
    if (on) { curve([[160, 760], [260, 620], [360, 760], [460, 620], [560, 760]], 22, [0, 1, 0]); ring(780, 690, 110, 20, [0, 1, 0]); curve([[640, 940], [780, 880], [920, 940]], 20, [0, 0, 1]); } });
  // hanging bulbs
  for (let i = 0; i < 6; i++) { const x = 110 + i * 172, l = 260 + hash(i * 9) * 200; line([[x, -20], [x, l]], 4, [.9, .5, .2]); circle(x, l + 34, 30, [0, .15, 1]); over(() => circle(x, l + 34, 70, [0, 0, .35])); }
  // a record player on the bar, spinning
  rect(-50, 1300, W + 100, 700, [.95, .6, .1]); rect(-50, 1300, W + 100, 30, [.5, .2, 0]);
  rrect(90, 1160, 420, 150, 16, [.45, .1, .05]); ellipse(270, 1180, 170, 40, 0, [1, .8, .4]);
  for (let i = 0; i < 4; i++) ellipse(270, 1180, 160 - i * 30, 37 - i * 7, 0, i % 2 ? [.9, .7, .35] : [1, .8, .4]);
  const ang = t * 4; ellipse(270 + Math.cos(ang) * 120, 1180 + Math.sin(ang) * 28, 14, 5, 0, [0, 0, 0]);
  ellipse(270, 1180, 34, 9, 0, [0, 1, .4]); line([[470, 1150], [400, 1190], [330, 1185]], 8, [0, 0, 0]);
  // the tap: a chrome tower with a LŌV handle, the glass fills with amber kombucha
  rect(600, 1000, 70, 300, [.35, .2, .15]); rrect(580, 990, 330, 60, 20, [.35, .2, .15]); rect(860, 1040, 30, 70, [.35, .2, .15]);
  rrect(700, 820, 50, 180, 20, [0, 1, .3]);
  const pr = seg(u, .8, 2.2); if (pr > 0 && pr < 1) rect(868, 1110, 14, 150, [0, .45, 1]);
  poly([[810, 1150], [940, 1150], [925, 1310], [825, 1310]], [.08, .05, .1]);
  const lv = 1310 - 150 * ss(pr); poly([[818 + (1310 - lv) * .1, lv], [932 - (1310 - lv) * .1, lv], [925, 1306], [825, 1306]], [0, .55, 1]);
  if (pr > .3) for (let i = 0; i < 6; i++) circle(840 + hash(i) * 70, lv + 20 + ((t * 120 + i * 30) % 120), 4, [0, 0, 0]);
  const k = back(seg(u, .2, .6), 1.4); canImg('tropical', 470, lerp(1500, 1318, k), .7);
  id();
}
// ───────── 5. Christmas dinner, 15.5–19.5: a garland, candles, three hands raise their cans and clink ─────────
function sXmas(t) {
  const u = t - T('xmas'), X = T('xmas');
  clear([.12, .12, .3]);
  cam(lerp(1, 1.06, eio(seg(u, 0, 3.5))), 540, 1000);
  // window with the city's lights and a garland
  rect(60, 260, 960, 760, [.7, .7, .15]); for (let i = 0; i < 26; i++) { const x = 100 + hash(i * 3) * 880, y = 320 + hash(i * 5) * 640; circle(x, y, 8 + hash(i) * 10, [0, .2, 1]); }
  const gar = []; for (let i = 0; i <= 20; i++) gar.push([40 + i * 50, 250 + Math.sin(i / 20 * Math.PI) * 90]);
  line(gar, 46, [.85, 0, .85]); for (let i = 1; i < 20; i += 2) { const [x, y] = gar[i]; circle(x, y + 28, 14, i % 4 === 1 ? [0, 1, .2] : [0, .1, 1]); }
  // the table, candles, plates
  rect(-50, 1180, W + 100, 900, [0, .8, .5]); rect(-50, 1180, W + 100, 22, [.3, .9, .5]); for (let i = 0; i < 12; i++) rect(-50 + i * 100, 1202, 40, 900, [0, .9, .62]);
  for (const x of [170, 910]) { rect(x - 16, 1060, 32, 130, [0, 0, .2]); blob([[x, 1000], [x + 14, 1040], [x, 1060], [x - 14, 1040]], [0, .2, 1]); over(() => circle(x, 1035, 60, [0, 0, .3])); }
  ellipse(540, 1250, 330, 50, 0, [.05, .05, .05]); ellipse(540, 1250, 240, 34, 0, [0, 0, 0]);
  // three hands with three cans, rising and meeting in the middle
  const tt = step(t), cans = ['sunny', 'tropical', 'clara'], base = [[60, 2300], [540, 2400], [1020, 2300]], meet = [[330, 1060], [540, 1010], [750, 1060]];
  for (let i = 0; i < 3; i++) {
    const k = eio(seg(tt, X + .2 + i * .15, X + 1.95)), clk = t > X + 2 ? -14 * Math.exp(-(t - X - 2) * 9) * Math.cos((t - X - 2) * 40) : 0;
    const hx = lerp(base[i][0], meet[i][0], k) + (i - 1) * clk, hy = lerp(base[i][1], meet[i][1], k), a = Math.asin((hx - base[i][0]) / Math.hypot(hx - base[i][0], base[i][1] - hy));
    layer(() => {
      g.save(); g.translate(hx, hy); g.rotate(a);
      // forearm in a knitted sleeve (stripes), coming up from below the frame
      rrect(-62, 230, 124, 900, 50, SLEEVES[i]); for (let r = 0; r < 6; r++) rect(-62, 300 + r * 120, 124, 26, SLEEVES[(i + 1) % 3]);
      rrect(-58, 150, 116, 120, 40, SKIN);   // wrist and palm behind the can
      g.restore();
      canImg(cans[i], hx + Math.sin(a) * -200, hy + 200 * Math.cos(a), .5, a);
      g.save(); g.translate(hx, hy); g.rotate(a);
      for (let f = 0; f < 4; f++) rrect(-96, 0 + f * 40, 70, 34, 16, SKIN);   // fingers wrapped round the can
      g.restore();
    }, 5);
  }
  if (t >= X + 2) { const k = t - X - 2; over(() => { [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((c, i) => { const r = 30 + eo(clamp(k * 1.6)) * (260 + i * 80), w = 22 * (1 - clamp(k * 1.2)); if (w > .5) ring(540, 900, r, w, c); }); }); }
  id();
}
// ───────── 6. The delivery: the LŌV cargo bike rides down a street lit for Christmas, stops, the lid opens, cans pop out ─────────
function cargoBike(x, y, lid, t, moving) {
  const wr = 70, sp = moving ? t * 9 : 0;
  for (const wx of [-300, 230]) { circle(x + wx, y - wr, wr, [1, 1, 1]); circle(x + wx, y - wr, wr - 14, [0, 0, 0]); for (let k = 0; k < 6; k++) { const a = sp + k * Math.PI / 3; line([[x + wx, y - wr], [x + wx + Math.cos(a) * (wr - 14), y - wr + Math.sin(a) * (wr - 14)]], 3, [.8, .8, .8]); } circle(x + wx, y - wr, 10, [1, 1, 1]); }
  line([[x - 300, y - wr], [x - 200, y - 230], [x - 60, y - 230]], 16, [1, 1, 1]); line([[x - 200, y - 230], [x - 230, y - 300]], 14, [1, 1, 1]); rrect(-286 + x, y - 316, 100, 24, 10, [1, 1, 1]);   // frame, seat
  line([[x - 120, y - 300], [x - 110, y - 380]], 12, [1, 1, 1]); line([[x - 150, y - 385], [x - 70, y - 385]], 12, [1, 1, 1]);   // handlebar
  // the box: black, the logo knocked out in paper white
  poly([[x - 60, y - 380], [x + 330, y - 380], [x + 320, y - 120], [x - 40, y - 120]], [1, 1, 1]);
  logoInk(x + 135, y - 250, 280, [0, 0, 0]);
  g.save(); g.translate(x - 60, y - 380); g.rotate(-lid * 1.35); rect(0, -50, 390, 56, [1, 1, 1]); rect(20, -40, 350, 8, [.6, .6, .6]); g.restore();
}
function sBike(t) {
  const u = t - T('bike');
  clear([.8, .15, 0]);
  cam(lerp(1, 1.06, eio(seg(u, 0, 3.4))), 540, 1100);
  sagrada(540, 1100, 1.0, [.95, .35, .05]);
  facade(-80, 760, 360, 1100, [.92, .3, 0], [1, .45, .1], [0, .1, .8], 21); facade(800, 700, 380, 1200, [.9, .28, 0], [1, .45, .1], [0, .1, .8], 27);
  rect(-50, 1560, W + 100, 500, [.6, .2, .1]); rect(-50, 1560, W + 100, 10, [.9, .4, .2]);
  const vp = [540, 1060];
  for (let s2 = 0; s2 < 6; s2++) {
    const yy = 400 + s2 * 95, sag = 50 - s2 * 5, w = 640 - s2 * 70, pts = [];
    for (let i = 0; i <= 16; i++) { const f = i / 16; pts.push([lerp(vp[0] - w, vp[0] + w, f), yy + Math.sin(f * Math.PI) * sag]); }
    line(pts, 3, [1, .5, .2]);
    for (let i = 0; i <= 16; i += 2) { const [x, y] = pts[i], tw = .7 + .3 * Math.sin(t * 6 + i + s2); circle(x, y + 6, 9 - s2 * .6, [0, (i + s2) % 3 === 0 ? 1 : .1, 1]); over(() => circle(x, y + 6, (26 - s2 * 2) * tw, [0, 0, .4])); }
  }
  // a door on the right where it stops
  rect(860, 1220, 180, 340, [.5, .6, .1]); circle(880, 1400, 8, [0, 0, 1]);
  const ride = eo(seg(u, .1, 1.5)), bx = lerp(-500, 470, ride), bob = ride < 1 ? Math.sin(t * 18) * 3 : 0;
  layer(() => cargoBike(bx, 1580 + bob, ss(seg(u, 2.0, 2.3)), t, ride < 1), 6);
  // three cans spring out of the box
  [['sunny', -90], ['clara', 0], ['baya', 90]].forEach(([n, dx], i) => { const k = seg(u, 2.25 + i * .15, 2.75 + i * .15); if (k <= 0) return;
    const y = 1200 - Math.sin(Math.min(1, k) * Math.PI) * 180 - 60 * eo(k); canImg(n, bx + 135 + dx * 1.3 * eo(k), y, .3, (i - 1) * .25 * (1 - k)); });
  id();
}
// ───────── 7. End, 24.5–30: logo, the four cans, the call to action ─────────
function sEnd(t) {
  const u = t - T('end');
  clear([0, 0, 0]);
  bubbles(t, 41, 22, 40, 1040, 200, 1800, 120, 260, 6, 22, [0, .25, .35]);
  // logo: a Pink hit out of register, then Teal in register (a dark two-ink print)
  const lk = ss(seg(u, .75, 1.6));
  if (u > .8) { over(() => logoInk(540 + lerp(18, 6, lk), 420 + lerp(-14, 4, lk), 820, [0, .7, 0])); logoInk(540, 420, 820, [.95, .25, .1]); }
  const names = ['sunny', 'tropical', 'clara', 'baya'];
  names.forEach((n, i) => { const k = back(seg(u, .2 + i * .15, .5 + i * .15), 2.2); if (k > 0) canImg(n, 180 + i * 240, lerp(1500, 1110, k) , .5); });
}

const SCENE = { winter: sWinter, recharge: sRecharge, cafe: sCafe, healthy: sHealthy, shop: sShop, bar: sCool, xmas: sXmas, bike: sBike, end: sEnd };
// the words: a paper knockout with a Pink double-hit slightly out of register; they arrive with a roller wipe from the left
function words(t) {
  BOXES = [];
  for (const s of TXT) {
    if (t < s.t0 || t > s.t1 + .25) continue;
    const kin = eio(seg(t, s.t0, s.t0 + .25)), kout = seg(t, s.t1, s.t1 + .2), fs = s.size, font = `${s.weight || 900} ${fs}px Montserrat`;
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const wmax = Math.max(...s.lines.map(l => g.measureText(l).width)), x0 = 540 - wmax / 2 - 40;
    g.save(); g.beginPath(); g.rect(x0 + (wmax + 80) * kout, s.y - fs * 1.2, (wmax + 80) * kin * (1 - kout), fs * 1.15 * s.lines.length + fs * .6); g.clip();
    // a solid ink block behind the words so they read on any scene
    const bh = fs * 1.12 * s.lines.length + fs * .45;
    g.fillStyle = 'rgb(240,60,0)'; g.fillRect(x0, s.y - fs * 1.05, wmax + 80, bh);
    over(() => { g.fillStyle = 'rgb(0,255,0)'; s.lines.forEach((l, i) => g.fillText(l, 540 + 7, s.y + i * fs * 1.12 + 6)); });
    g.fillStyle = 'rgb(0,0,0)'; s.lines.forEach((l, i) => g.fillText(l, 540, s.y + i * fs * 1.12));
    g.restore();
    if (kin >= 1 && kout <= 0) BOXES.push({ id: s.id, text: s.lines.join(' '), x0: 540 - wmax / 2, y0: s.y - fs * .9, x1: 540 + wmax / 2, y1: s.y + (s.lines.length - 1) * fs * 1.12 + fs * .25 });
  }
}
export function renderFilm(t) {
  t = clamp(t, 0, DUR - 1e-3);
  const [shot, si] = shotAt(t);
  id(); g.globalCompositeOperation = 'source-over';
  SCENE[shot[0]](t);
  id(); words(t);
  return { off: regist(t), seed: Math.floor(t * 12), sheet: si * 3.7 + 1, boil: .35, ...plates(t) };
}
