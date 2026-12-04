// The sketchbook page: two street strips of Gràcia, one above the other (world units = page pixels, y down).
// Strip A (ground GA): Flors + Cafè. Strip B (ground GB): Forn + Gregory's studio. Below strip B: blank paper for the end card.
// Baked into four canvases like the Urban Sketch demo: color (washes, revealed by the arrival field), inkA/timeA (strip A,
// drawn outward from where Gregory stands), inkB/timeB (strip B, drawn from where he enters).
import { rng, n2, hex, mix3, lerp, clamp, penStroke, rasterPen, wash, reserve, dab, TAU } from './engine.js';

export const W = 2400, H = 3500;
export const GA = 1350, GB = 2650;
export const WIN_A = [0, 4], WIN_B = [9.9, 4];
export const ORIGIN_A = [300, 1250], ORIGIN_B = [150, 2550];
export const WALK_Y = 70;                       // Gregory walks 70 px in front of the facades

export const SHOPS = [
  { id: 'flors', x0: 160, x1: 1180, g: GA, strip: 0, wall: hex('#e4c4a2'), base: hex('#c9a283'), awn: hex('#6d9668'), stripe: 1, shut: hex('#6f8f6a'), door: 'left', name: 'Flors' },
  { id: 'cafe', x0: 1180, x1: 2240, g: GA, strip: 0, wall: hex('#dcae92'), base: hex('#b98a72'), awn: hex('#b4553f'), stripe: 0, shut: hex('#5f7f74'), door: 'left', name: 'Cafè' },
  { id: 'forn', x0: 160, x1: 1180, g: GB, strip: 1, wall: hex('#e8d2a0'), base: hex('#c9ab78'), awn: hex('#c99a45'), stripe: 1, shut: hex('#7a8a5a'), door: 'left', name: 'Forn de pa' },
  { id: 'studio', x0: 1180, x1: 2240, g: GB, strip: 1, wall: hex('#ece3d2'), base: hex('#cfc3ad'), awn: hex('#c8553d'), stripe: 0, shut: hex('#4f5660'), door: 'right', name: 'Gregory Lopez · studio' },
];
export function geom(s) {
  const g = s.g, sx0 = s.x0 + 40, sx1 = s.x1 - 40;
  let dx0, dx1, wx0, wx1;
  if (s.door === 'left') { dx0 = sx0 + 24; dx1 = dx0 + 150; wx0 = dx1 + 40; wx1 = sx1 - 24; }
  else { dx1 = sx1 - 24; dx0 = dx1 - 150; wx0 = sx0 + 24; wx1 = dx0 - 40; }
  const px = (wx0 + wx1) / 2;
  return { g, sx0, sx1, dx0, dx1, wx0, wx1, wy0: g - 400, wy1: g - 70, fy0: g - 525, fy1: g - 440,
    phone: { x: px, y0: g - 312, y1: g - 88, w: 126 }, bal: [s.x0 + (s.x1 - s.x0) * .3, s.x0 + (s.x1 - s.x0) * .7], top: g - 940 };
}

function cv(w, h, fill) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); if (fill) { x.fillStyle = fill; x.fillRect(0, 0, w, h); } return [c, x]; }

export function buildWorld() {
  const [colorC, cx] = cv(W, H, '#fff');
  const [, ia] = cv(W, H), [, ta] = cv(W, H, '#fff'), [, ib] = cv(W, H), [, tb] = cv(W, H, '#fff');
  ta.globalCompositeOperation = 'darken'; tb.globalCompositeOperation = 'darken';
  const R = rng(2024), strokes = [];
  let seed = 1;
  // one pen stroke on strip k; its time grows with the distance from where the drawing starts
  const pen = (k, pts, o = {}) => {
    const st = penStroke(pts, { w: 2.3, wob: 1.1, seed: seed++, gap: .25, ...o }); if (st.P.length < 2) return st;
    const m = st.P[st.P.length >> 1], O = k ? ORIGIN_B : ORIGIN_A, win = k ? WIN_B : WIN_A;
    const d = Math.hypot(m[0] - O[0], (m[1] - O[1]) * 1.2);
    const t = win[0] + .12 + d / (k ? 950 : 1150) + R() * .12 + (o.late ?? 0), du = clamp(st.L / 2200, .04, .35);
    rasterPen(k ? ib : ia, k ? tb : ta, st, t, du, win); strokes.push([+t.toFixed(3), +du.toFixed(3), Math.round(st.L), k]);
    return st;
  };
  const line = (k, a, b, o) => pen(k, [a, b], { smooth: false, ...o });
  const rect = (k, x0, y0, x1, y1, o = {}) => { line(k, [x0, y0], [x1, y0], o); line(k, [x1, y0], [x1, y1], o); line(k, [x1, y1], [x0, y1], o); line(k, [x0, y1], [x0, y0], o); };
  const W_ = (poly, col, o = {}) => wash(cx, poly, col, { a: .5, j: 5, layers: 3, seed: seed++, dx: 7, dy: 4, edge: .3, ...o });
  const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const SHADOW = hex('#8f8aa8'), GLASS = hex('#9db4c4'), IRON = hex('#3e4744'), STONE = hex('#cbbfa9');

  for (const s of SHOPS) {
    const k = s.strip, G = geom(s), g = s.g, { x0, x1 } = s;
    // ---- colour ----
    W_(box(x0, G.top, x1, g), s.wall, { a: .55, j: 7 });
    W_(box(x0, g - 440, x1, g), s.base, { a: .35, j: 5 });
    W_(box(x0 + 10, g - 885, x1 - 10, g - 860), SHADOW, { a: .3, j: 3, edge: .1 });           // under the cornice
    for (const bx of G.bal) {
      W_(box(bx - 75, g - 830, bx + 75, g - 570), hex('#6c6a78'), { a: .55, j: 4 });          // dark room behind the open window
      W_(box(bx - 132, g - 830, bx - 80, g - 570), s.shut, { a: .7, j: 3 }); W_(box(bx + 80, g - 830, bx + 132, g - 570), s.shut, { a: .7, j: 3 });
      W_(box(bx - 125, g - 570, bx + 125, g - 552), SHADOW, { a: .35, j: 2, edge: .1 });
      for (let i = 0; i < 9; i++) dab(cx, bx - 100 + R() * 200, g - 590 - R() * 50, 9 + R() * 9, R() * TAU, [hex('#7fa04a'), hex('#aabf57'), hex('#c8553d'), hex('#e0a6b0')][i % 4], .55, 900 + i + bx);
    }
    W_(box(G.wx0, G.wy0, G.wx1, G.wy1), GLASS, { a: .5, j: 4 });
    for (let i = 0; i < 3; i++) { const xr = lerp(G.wx0, G.wx1, .15 + i * .3); reserve(cx, [[xr, G.wy0 + 20], [xr + 34, G.wy0 + 20], [xr - 40, G.wy1 - 20], [xr - 74, G.wy1 - 20]], .55, 3, 40 + i); }
    W_(box(G.dx0, G.wy0, G.dx1, g), s.shut, { a: .6, j: 3 });
    W_(box(G.dx0 + 22, G.wy0 + 24, G.dx1 - 22, g - 170), GLASS, { a: .45, j: 2 });
    W_(box(G.wx0 - 18, G.fy0, G.wx1 + 18, G.fy1), mix3(s.awn, [245, 238, 222], .55), { a: .4, j: 3 });   // fascia board
    // awning: trapezoid with stripes, scalloped hem
    const ax0 = G.wx0 - 24, ax1 = G.wx1 + 24, ay0 = g - 432, ay1 = g - 350;
    W_([[ax0, ay0], [ax1, ay0], [ax1 + 14, ay1], [ax0 - 14, ay1]], s.awn, { a: .72, j: 3 });
    if (s.stripe) for (let x = ax0 + 30; x < ax1 - 20; x += 60) reserve(cx, [[x, ay0 + 4], [x + 28, ay0 + 4], [x + 30, ay1 - 2], [x + 2, ay1 - 2]], .5, 2, x);
    W_(box(G.wx0, ay1 + 6, G.wx1, ay1 + 40), SHADOW, { a: .28, j: 3, edge: .05 });                // awning shadow on the glass
    // ---- ink ----
    line(k, [x0, G.top + 10], [x0, g + 4], { w: 2.6 }); line(k, [x1, G.top + 10], [x1, g + 4], { w: 2.6 });
    // parapet with a modernista crest
    const mx = (x0 + x1) / 2;
    line(k, [x0 - 8, G.top], [mx - 150, G.top]); line(k, [mx + 150, G.top], [x1 + 8, G.top]);
    pen(k, [[mx - 150, G.top], [mx - 110, G.top - 12], [mx - 70, G.top - 52], [mx, G.top - 66], [mx + 70, G.top - 52], [mx + 110, G.top - 12], [mx + 150, G.top]], { w: 2.4 });
    pen(k, [[mx - 22, G.top - 20], [mx, G.top - 40], [mx + 22, G.top - 20], [mx, G.top - 4], [mx - 22, G.top - 20]], { w: 1.6 });
    line(k, [x0 - 14, g - 885], [x1 + 14, g - 885], { w: 2.6 }); line(k, [x0 - 6, g - 860], [x1 + 6, g - 860], { w: 1.6 });
    for (let x = x0 + 30; x < x1 - 20; x += 46) line(k, [x, g - 860], [x, g - 848], { w: 1.3, gap: 0 });   // dentils
    // first floor: two French windows, open shutters, iron balconies
    for (const bx of G.bal) {
      rect(k, bx - 75, g - 830, bx + 75, g - 570, { w: 2 });
      pen(k, [[bx - 75, g - 830], [bx - 40, g - 858], [bx + 40, g - 858], [bx + 75, g - 830]], { w: 1.8 });       // lintel arch
      line(k, [bx, g - 820], [bx, g - 600], { w: 1.4 });
      for (const sd of [-1, 1]) { const a = bx + sd * 80, b = bx + sd * 132; rect(k, Math.min(a, b), g - 830, Math.max(a, b), g - 570, { w: 1.6 }); for (let y = g - 810; y < g - 580; y += 22) line(k, [Math.min(a, b) + 5, y], [Math.max(a, b) - 5, y], { w: .9, wob: .5, gap: 0, alpha: .7 }); }
      line(k, [bx - 130, g - 570], [bx + 130, g - 570], { w: 2.4 }); line(k, [bx - 128, g - 552], [bx + 128, g - 552], { w: 1.4 });
      line(k, [bx - 120, g - 660], [bx + 120, g - 660], { w: 2 });
      for (let x = bx - 120; x <= bx + 121; x += 20) line(k, [x, g - 660], [x, g - 572], { w: 1.1, gap: 0 });
      for (const sd of [-1, 1]) pen(k, [[bx + sd * 30, g - 600], [bx + sd * 52, g - 640], [bx + sd * 76, g - 600], [bx + sd * 52, g - 585], [bx + sd * 44, g - 606]], { w: 1.2 });   // curl
      for (let i = 0; i < 4; i++) { const px = bx - 90 + i * 55; pen(k, [[px, g - 662], [px - 12, g - 690], [px + 4, g - 700], [px + 14, g - 684]], { w: 1.2, alpha: .8 }); }   // plants
    }
    // ground floor: fascia, awning, window, door, base
    rect(k, G.wx0 - 18, G.fy0, G.wx1 + 18, G.fy1, { w: 1.8 });
    line(k, [ax0, ay0], [ax1, ay0], { w: 2 }); line(k, [ax0, ay0], [ax0 - 14, ay1]); line(k, [ax1, ay0], [ax1 + 14, ay1]);
    const hem = []; for (let x = ax0 - 14; x <= ax1 + 14; x += 34) { hem.push([x, ay1]); hem.push([x + 17, ay1 + 16]); } hem.push([ax1 + 14, ay1]);
    pen(k, hem, { w: 1.8, smooth: true, step: 3 });
    if (s.stripe) for (let x = ax0 + 30; x < ax1 - 20; x += 60) { line(k, [x, ay0], [x + 2, ay1], { w: 1, alpha: .7, gap: 0 }); line(k, [x + 30, ay0], [x + 32, ay1], { w: 1, alpha: .7, gap: 0 }); }
    rect(k, G.wx0, G.wy0, G.wx1, G.wy1, { w: 2.4 });
    line(k, [G.wx0 - 10, G.wy1 + 8], [G.wx1 + 10, G.wy1 + 8], { w: 2 });
    rect(k, G.dx0, G.wy0, G.dx1, g, { w: 2.4 }); rect(k, G.dx0 + 22, G.wy0 + 24, G.dx1 - 22, g - 170, { w: 1.4 });
    pen(k, [[G.dx1 - 30, g - 200], [G.dx1 - 26, g - 186]], { w: 3, smooth: false });          // handle
    line(k, [x0 - 6, g - 440], [x1 + 6, g - 440], { w: 1.5, alpha: .8 });
    // the little phone-shaped reel in the window, on a stand
    const P = G.phone; const pw = P.w / 2;
    pen(k, [[P.x - pw + 14, P.y0], [P.x + pw - 14, P.y0], [P.x + pw, P.y0 + 14], [P.x + pw, P.y1 - 14], [P.x + pw - 14, P.y1], [P.x - pw + 14, P.y1], [P.x - pw, P.y1 - 14], [P.x - pw, P.y0 + 14], [P.x - pw + 14, P.y0]], { w: 2.2, smooth: false, gap: 0 });
    line(k, [P.x, P.y1], [P.x, G.wy1 - 2], { w: 2 }); line(k, [P.x - 34, G.wy1 - 2], [P.x + 34, G.wy1 - 2], { w: 2 });
    // window still life (pencilled in loosely around the reel)
    if (s.id === 'flors') for (let i = 0; i < 4; i++) { const vx = G.wx0 + 50 + i * 70 + (i > 1 ? P.w + 120 : 0); if (vx > G.wx1 - 40) continue; pen(k, [[vx - 18, G.wy1 - 4], [vx - 22, G.wy1 - 50], [vx - 14, G.wy1 - 64], [vx + 14, G.wy1 - 64], [vx + 22, G.wy1 - 50], [vx + 18, G.wy1 - 4]], { w: 1.4 }); for (let j = 0; j < 5; j++) dab(cx, vx - 30 + R() * 60, G.wy1 - 90 - R() * 60, 12 + R() * 8, R() * TAU, [hex('#e08a9c'), hex('#f0c75a'), hex('#d0643f'), hex('#8fb36a')][j % 4], .6, 500 + i * 9 + j); }
    if (s.id === 'cafe') { line(k, [G.wx0 + 20, G.wy1 - 110], [G.wx1 - 20, G.wy1 - 110], { w: 1.3, alpha: .8 }); for (let i = 0; i < 6; i++) { const ux = G.wx0 + 40 + i * 52 + (i > 2 ? P.w + 110 : 0); if (ux > G.wx1 - 30) continue; pen(k, [[ux - 14, G.wy1 - 150], [ux - 12, G.wy1 - 112], [ux + 12, G.wy1 - 112], [ux + 14, G.wy1 - 150]], { w: 1.3, smooth: false }); } }
    if (s.id === 'forn') for (let i = 0; i < 5; i++) { const bx = G.wx0 + 50 + i * 64 + (i > 2 ? P.w + 70 : 0); if (bx > G.wx1 - 40) continue; pen(k, [[bx - 28, G.wy1 - 8], [bx - 24, G.wy1 - 34], [bx, G.wy1 - 42], [bx + 24, G.wy1 - 34], [bx + 28, G.wy1 - 8]], { w: 1.5 }); W_([[bx - 28, G.wy1 - 8], [bx - 24, G.wy1 - 34], [bx, G.wy1 - 42], [bx + 24, G.wy1 - 34], [bx + 28, G.wy1 - 8]], hex('#c98b45'), { a: .7, j: 2, dx: 3, dy: 2 }); }
    if (s.id === 'studio') { for (let i = 0; i < 3; i++) { const fx = G.wx0 + 70 + i * 90; if (fx + 40 > P.x - pw - 20) continue; rect(k, fx - 30, G.wy0 + 90 + i * 30, fx + 30, G.wy0 + 170 + i * 30, { w: 1.3 }); W_(box(fx - 30, G.wy0 + 90 + i * 30, fx + 30, G.wy0 + 170 + i * 30), [hex('#c8553d'), hex('#e3c27a'), hex('#7f97b0')][i], { a: .6, j: 2 }); } }
  }

  // ---- the street: sidewalk, curb, a few panot tiles, props ----
  for (const [k, g] of [[0, GA], [1, GB]]) {
    W_([[130, g], [2270, g], [2290, g + 140], [110, g + 140]], STONE, { a: .42, j: 9 });
    W_([[110, g + 150], [2290, g + 150], [2240, g + 215], [160, g + 205]], hex('#b6b2ab'), { a: .16, j: 12, edge: .05 });
    line(k, [100, g + 140], [1200, g + 141], { w: 2.2 }); line(k, [1200, g + 141], [2300, g + 140], { w: 2.2 });
    line(k, [120, g + 152], [2280, g + 152], { w: 1.2, alpha: .7 });
    for (let i = 0; i < 26; i++) { const x = 160 + R() * 2080, y = g + 25 + R() * 100; for (let j = 0; j < 4; j++) { const a = j / 4 * TAU + .4; pen(k, [[x + Math.cos(a) * 5, y + Math.sin(a) * 3], [x + Math.cos(a) * 11, y + Math.sin(a) * 6.5]], { w: 1, wob: .3, smooth: false, gap: 0, alpha: .45 }); } }
    for (let i = 0; i < 70; i++) { const x = 110 + R() * 2180, y = g + 10 + R() * 200; if (R() < .5) dab(cx, x, y, 3 + R() * 6, R() * TAU, STONE, .25, 3000 + i + k * 100); }
    // wall lamp on the party wall (a Gràcia fernandina)
    const lx = 1180, ly = g - 640;
    pen(k, [[lx, ly + 40], [lx + 30, ly + 30], [lx + 50, ly], [lx + 50, ly - 20]], { w: 2 });
    pen(k, [[lx + 34, ly - 20], [lx + 66, ly - 20], [lx + 74, ly - 70], [lx + 50, ly - 92], [lx + 26, ly - 70], [lx + 34, ly - 20]], { w: 2, smooth: false });
    W_([[lx + 34, ly - 20], [lx + 66, ly - 20], [lx + 74, ly - 70], [lx + 50, ly - 92], [lx + 26, ly - 70]], hex('#f1d58a'), { a: .6, j: 2 });
  }
  // Flors: buckets of flowers on the pavement; Cafè: a table and two chairs; Forn: an A-board; studio: a plant by the door
  { const g = GA; for (let i = 0; i < 3; i++) { const bx = 1000 + i * 52; pen(0, [[bx - 20, g + 6], [bx - 24, g - 40], [bx + 24, g - 40], [bx + 20, g + 6]], { w: 1.8, smooth: false }); W_([[bx - 20, g + 6], [bx - 24, g - 40], [bx + 24, g - 40], [bx + 20, g + 6]], hex('#7d8a96'), { a: .5, j: 2 }); for (let j = 0; j < 6; j++) dab(cx, bx - 22 + R() * 44, g - 50 - R() * 50, 10 + R() * 7, R() * TAU, [hex('#e07b8f'), hex('#f2c14e'), hex('#8fb36a'), hex('#d0643f')][(i + j) % 4], .65, 700 + i * 10 + j); } }
  { const g = GA, tx = 2120; pen(0, [[tx - 50, g - 92], [tx + 50, g - 92]], { w: 2.2, smooth: false }); line(0, [tx, g - 92], [tx, g + 30], { w: 2 }); line(0, [tx - 30, g + 30], [tx + 30, g + 30], { w: 2 });
    for (const sd of [-1, 1]) { const c = tx + sd * 82; pen(0, [[c - sd * 6, g - 120], [c + sd * 4, g - 62], [c - sd * 26, g - 62], [c - sd * 28, g + 32]], { w: 1.8, smooth: false }); line(0, [c + sd * 4, g - 62], [c + sd * 6, g + 32], { w: 1.8 }); }
    pen(0, [[tx - 14, g - 108], [tx - 12, g - 94], [tx + 10, g - 94], [tx + 12, g - 108]], { w: 1.4, smooth: false }); }
  { const g = GB, ax = 1080; pen(1, [[ax - 50, g + 40], [ax - 30, g - 140], [ax + 30, g - 140], [ax + 50, g + 40]], { w: 2, smooth: false }); W_([[ax - 42, g - 4], [ax - 27, g - 128], [ax + 27, g - 128], [ax + 42, g - 4]], hex('#3f4442'), { a: .75, j: 2, dx: 3 }); }
  { const g = GB, px = 2215; pen(1, [[px - 26, g + 4], [px - 32, g - 50], [px + 32, g - 50], [px + 26, g + 4]], { w: 1.8, smooth: false }); W_([[px - 26, g + 4], [px - 32, g - 50], [px + 32, g - 50], [px + 26, g + 4]], hex('#c8553d'), { a: .55, j: 2 });
    for (let j = 0; j < 9; j++) dab(cx, px - 40 + R() * 80, g - 70 - R() * 110, 13 + R() * 8, R() * TAU, [hex('#7fa04a'), hex('#56793c'), hex('#aabf57')][j % 3], .6, 800 + j); }

  // ---- pack into texture data (alpha of the ink canvases → coverage; red channel of the time canvases → time) ----
  const pack = (r, g2) => { const out = new Uint8Array(W * H * 4); const A = r.getImageData(0, 0, W, H).data, B = g2.getImageData(0, 0, W, H).data; for (let i = 0, n = W * H; i < n; i++) { out[i * 4] = A[i * 4 + 3]; out[i * 4 + 1] = B[i * 4 + 3]; out[i * 4 + 3] = 255; } return out; };
  const packT = (r, g2) => { const out = new Uint8Array(W * H * 4); const A = r.getImageData(0, 0, W, H).data, B = g2.getImageData(0, 0, W, H).data; for (let i = 0, n = W * H; i < n; i++) { out[i * 4] = A[i * 4]; out[i * 4 + 1] = B[i * 4]; out[i * 4 + 3] = 255; } return out; };
  return { W, H, color: colorC, ink: pack(ia, ib), time: packT(ta, tb), winA: WIN_A, winB: WIN_B, strokes };
}
