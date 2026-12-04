// "Tu marca, en movimiento." — a 20 s Swiss Motion Graphics reel for Gregory Lopez, motion studio in Gràcia, Barcelona.
// System: a 6-column grid on cream paper, ink type, one signal colour (terracotta) carried by one protagonist: the reel, a 9:16 block.
// Everything else snaps to the grid on the beat (120 BPM) with the one ease; the reel alone moves linearly, between pages.
// Pages are laid side by side on a strip; the camera pans one page per service. The end card is wiped in in ink.
export const W = 1080, H = 1920, DUR = 20;
export const BPM = 120, BEAT = .5, E8 = .25, E16 = .125;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
function bez(x1, y1, x2, y2) {
  const bx = u => 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u, by = u => 3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u;
  return t => { if (t <= 0) return 0; if (t >= 1) return 1; let lo = 0, hi = 1, u = t; for (let i = 0; i < 30; i++) { const x = bx(u); if (Math.abs(x - t) < 1e-6) break; if (x < t) lo = u; else hi = u; u = (lo + hi) / 2; } return by(u); };
}
export const E = bez(.7, 0, .2, 1);                         // the only ease in the film
const snap = (t, t1, d = E8) => E(seg(t, t1 - d, t1));      // lands at t1
const steps = (t, a, b, n) => { const p = seg(t, a, b) * n, i = Math.floor(p); return i >= n ? 1 : (i + E(p - i)) / n; };

// ── palette & grid ──
const PAGE = '#F3ECDF', INK = '#111319', SIG = '#C8553D', G1 = '#D9D1C3', G2 = '#E6DFD2', GREY = '#7B7A78', CREAM = '#F3ECDF';
const M = 72, GUT = 24, CW = 136, COLX = i => M + i * (CW + GUT), RIGHT = W - M;
const FONT = (w, s) => `${w} ${s}px "Instrument Sans"`;

// ── timeline ──
export const SHOTS = [['hook', 0, 3], ['reels', 3, 6.5], ['season', 6.5, 10.5], ['launch', 10.5, 13.5], ['langs', 13.5, 16.5], ['end', 16.5, 20]];
const T0 = n => SHOTS.find(s => s[0] === n)[1];
export const VOICE = [['l1', .5], ['l2', 3.2], ['l3', 6.7], ['l4', 10.7], ['l5', 13.75], ['l6', 16.9]];
const PAN = .5;                                              // one page pan = one beat, landing on the shot start
const PAGES = ['hook', 'reels', 'season', 'launch', 'langs'];
function camX(t) {                                           // x of the camera on the strip
  let x = 0;
  for (let i = 1; i < PAGES.length; i++) x += 1080 * snap(t, T0(PAGES[i]), i === 1 ? E8 : PAN);
  return x;
}

let g; export let BOXES = [];
export function setCtx(ctx) { g = ctx; }

// ── type helpers ──
function txt(s, x, y, w, size, col, opt = {}) {
  g.font = FONT(w, size); g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.letterSpacing = size >= 90 ? `${-.02 * size}px` : (opt.ls || '0px');
  g.fillText(s, x, y); const m = g.measureText(s).width; g.letterSpacing = '0px'; return m;
}
function measure(s, w, size) { g.font = FONT(w, size); g.letterSpacing = size >= 90 ? `${-.02 * size}px` : '0px'; const m = g.measureText(s).width; g.letterSpacing = '0px'; return m; }
// words rise out of a clip rect from below the baseline, one per entry time; returns true when every word is in
function reveal(words, x, y, w, size, col, t, ox, id, boxText) {
  let cx = x, all = true;
  const sp = measure(' ', w, size);
  for (const [word, t1] of words) {
    const p = snap(t, t1, E16 * 2), ww = measure(word, w, size);
    if (p < 1) all = false;
    if (p > 0) {
      g.save(); g.beginPath(); g.rect(cx + ox - 4, y - size * .95, ww + 12, size * 1.2); g.clip();
      txt(word, cx + ox, y + (1 - p) * size * 1.05, w, size, col); g.restore();
    }
    cx += ww + sp;
  }
  if (id && all) BOXES.push({ id, text: boxText, x0: x + ox, y0: y - size * .8, x1: cx - sp + ox, y1: y + size * .22 });
  return all;
}
function hline(x0, x1, y, p, col = INK, w = 1) { if (p <= 0) return; g.fillStyle = col; g.fillRect(x0, y - w / 2, (x1 - x0) * p, w); }

// ── caption row: 1 px rule + small notes ──
function captions(t, ox, t1, left, right, col = INK) {
  hline(M + ox, RIGHT + ox, 236, snap(t, t1 + E8, E8 * 2), col);
  const p = snap(t, t1 + E8 * 2, E16 * 2);
  if (p > 0) {
    g.save(); g.beginPath(); g.rect(ox, 240, W, 40); g.clip();
    txt(left, M + ox, 268 + (1 - p) * 30, 500, 22, col); txt(right, COLX(4) + ox, 268 + (1 - p) * 30, 500, 22, col); g.restore();
  }
}
// giant numeral climbing in 4 eased steps
function numeral(s, t, t1, ox) {
  const size = 560, base = 790, p = steps(t, t1 - E8, t1 + 3 * E8, 4);
  g.save(); g.beginPath(); g.rect(ox, 300, W, base - 300 + 8); g.clip();
  g.font = FONT(700, size); const lb = g.measureText(s).actualBoundingBoxLeft;   // optical flush left
  txt(s, M + ox + lb, base + (1 - p) * size * .8, 700, size, INK); g.restore();
}

// ── the reel: the one terracotta protagonist. Its position is a linear path between page stations ──
const REEL_W = 216, REEL_H = 384;
function reelState(t) {
  // stations in strip coordinates; the reel moves linearly from one to the next during the pans (pausing one eighth mid-flight)
  const K = [
    [0, { x: COLX(4) + 8, y: 1180, w: REEL_W, h: 0 }],
    [2.0, { x: COLX(4) + 8, y: 1180, w: REEL_W, h: 0 }],
    [2.5, { x: COLX(4) + 8, y: 1180, w: REEL_W, h: REEL_H }],
    [2.75, { x: COLX(4) + 8, y: 1180, w: REEL_W, h: REEL_H }],
    [3.0, { x: 1080 + M, y: 1130, w: REEL_W, h: REEL_H }],
    [6.75, { x: 1080 + M, y: 1130, w: REEL_W, h: REEL_H }],
    [8.0, { x: 2160 + COLX(5), y: 1290, w: CW, h: CW }],        // lands on December: Navidad
    [10.25, { x: 2160 + COLX(5), y: 1290, w: CW, h: CW }],
    [11.5, { x: 3240 + COLX(3), y: 1150, w: CW, h: 230 }],      // rises out of the shelf: the launch
    [13.25, { x: 3240 + COLX(3), y: 1150, w: CW, h: 230 }],
    [14.0, { x: 4320 + M, y: 1110, w: 456, h: 196 }],            // the language cells
  ];
  for (let i = 1; i < K.length; i++) {
    const [ta, a] = K[i - 1], [tb, b] = K[i];
    if (t <= tb) { const u = seg(t, ta, tb); return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u), moving: u > 0 && u < 1 && (a.x !== b.x || a.y !== b.y) }; }
  }
  // in the language page it steps cell to cell on beats, still linear
  const L = [[14.0, 0], [14.5, 1], [15.0, 2], [15.5, 3], [16.0, 0]];
  let idx = 0, u = 0, from = 0;
  for (let i = 1; i < L.length; i++) if (t >= L[i][0] - E8) { from = L[i - 1][1]; idx = L[i][1]; u = seg(t, L[i][0] - E8, L[i][0]); }
  const cell = k => ({ x: 4320 + M + (k % 2) * 480, y: 1110 + Math.floor(k / 2) * 220 });
  const a = cell(from), b = cell(idx);
  return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: 456, h: 196, moving: u > 0 && u < 1 };
}
export function reelPos(t) { const r = reelState(t); return r; }

// ── pages ──
function pHook(t, ox) {
  // a terracotta line strikes across, grid columns grow out of it on sixteenths
  const ly = 1180;
  for (let i = 0; i <= 6; i++) {
    const x = i < 6 ? COLX(i) : RIGHT, p = snap(t, .5 + i * E16, E16 * 2);
    if (p > 0) { g.fillStyle = G1; g.fillRect(x + ox, ly - 1000 * p, 1, 1000 * p); g.fillRect(x + ox, ly, 1, 400 * p); }
  }
  for (let r = 0; r < 4; r++) hline(M + ox, RIGHT + ox, 380 + r * 240, snap(t, 1.0 + r * E16, E8), G2);
  hline(ox, W + ox, ly, seg(t, 0, .5), SIG, 4);
  captions(t, ox, .25, 'Gregory Lopez', 'Gràcia, Barcelona');
  reveal([['tu', .25], ['marca,', .375]], M, 820, 700, 150, INK, t, ox, 'hook1', 'tu marca,');
  reveal([['en', .5], ['movimiento.', .625]], M, 980, 700, 132, INK, t, ox, 'hook2', 'en movimiento.');
  const p = snap(t, 1.25, E8 * 2);
  if (p > 0) { txt('estudio de motion design', M + ox, 1240 + (1 - p) * 20, 500, 26, GREY); }
}
function pageFrame(t, ox, t1, n, right) {
  captions(t, ox, t1 - .5, 'Gregory Lopez — servicios', right);
  numeral(n, t, t1 + E8, ox);
}
function pReels(t, ox) {
  const t1 = T0('reels'); pageFrame(t, ox, t1, '01', '01 / 04');
  reveal([['reels', t1 + .5], ['a', t1 + .625], ['medida', t1 + .75]], M, 930, 700, 104, INK, t, ox, 'reels', 'reels a medida');
  const p = snap(t, t1 + 1.25, E8); if (p > 0) txt('para comercios y marcas de Barcelona', M + ox, 1010 + (1 - p) * 16, 500, 26, GREY);
  // one programme, many outputs: the same layout in four frames, rippling out from the reel
  for (let k = 0; k < 4; k++) {
    const x = M + k * (REEL_W + 24) + ox, y = 1130, q = snap(t, t1 + 1.0 + k * E16 * 2, E8);
    if (k > 0 && q > 0) { g.fillStyle = G2; g.fillRect(x, y + REEL_H * (1 - q), REEL_W, REEL_H * q); }
    const col = k === 0 ? INK : G1, bars = [[20, 24, 120, 26], [20, 66, 160, 14], [20, 90, 110, 14], [20, 250, 176, 110]];
    bars.forEach(([bx, by, bw, bh], j) => { const r = snap(t, t1 + 1.5 + j * E16 + k * E16, E16 * 2); if (r > 0) { g.fillStyle = col; g.fillRect(x + bx, y + by, bw * r, bh); } });
  }
}
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const SEASON = { 11: ['Navidad', 8.0], 0: ['Rebajas', 8.75], 6: ['Rebajas', 8.75], 1: ['San Valentín', 9.25], 3: ['Sant Jordi', 10.0] };
function pSeason(t, ox) {
  const t1 = T0('season'); pageFrame(t, ox, t1, '02', '02 / 04');
  reveal([['vídeos', t1 + .5], ['de', t1 + .625]], M, 900, 700, 104, INK, t, ox, 'season1', 'vídeos de');
  reveal([['temporada', t1 + .75]], M, 1010, 700, 104, INK, t, ox, 'season2', 'temporada');
  // the grid means the year: 12 months in 6 columns × 2 rows
  for (let k = 0; k < 12; k++) {
    const x = COLX(k % 6) + ox, y = 1130 + Math.floor(k / 6) * 160, q = snap(t, t1 + 1.0 + (k % 6 + Math.floor(k / 6)) * E16, E8);
    if (q <= 0) continue;
    g.fillStyle = G2; g.fillRect(x, y + CW * (1 - q), CW, CW * q);
    const s = SEASON[k], f = s ? snap(t, s[1], E8) : 0;
    if (f > 0 && k !== 11) { g.fillStyle = INK; g.fillRect(x, y + CW * (1 - f), CW, CW * f); }
    txt(MONTHS[k], x + 12, y + 30, 600, 22, f > .5 || (k === 11 && t > 8.0) ? CREAM : INK);
    if (s && f > 0) {
      g.save(); g.beginPath(); g.rect(x, y + 60, CW, 70); g.clip();
      txt(s[0], x + 12, y + CW - 16 + (1 - f) * 40, 700, s[0].length > 10 ? 19 : 22, CREAM); g.restore();
    }
  }
}
function pLaunch(t, ox) {
  const t1 = T0('launch'); pageFrame(t, ox, t1, '03', '03 / 04');
  reveal([['lanzamientos', t1 + .5]], M, 900, 700, 104, INK, t, ox, 'launch1', 'lanzamientos');
  reveal([['y', t1 + .625], ['logos', t1 + .75]], M, 1010, 700, 104, INK, t, ox, 'launch2', 'y logos');
  // a shelf of six products; the reel rises out of column 4
  for (let k = 0; k < 6; k++) {
    const q = snap(t, t1 + .75 + Math.abs(k - 3) * E16, E8); if (q <= 0) continue;
    g.fillStyle = k === 3 ? G2 : G1; g.fillRect(COLX(k) + ox, 1400 + 136 * (1 - q), CW, 136 * q);
  }
  // coordinate readout beside the moving reel: on grid → off grid
  const r = reelState(t), rx = r.x - camX(t) + 0;
  if (t > t1 + .5 && t < T0('langs') - .25) {
    const off = t > t1 + .95 && t < 11.5, rows = (1400 - r.y - r.h) / 160;
    txt(`col 4.00  row ${rows.toFixed(2)}  ·  ${off ? 'off grid' : 'on grid'}`, COLX(0) + ox, 1580 - 380, 500, 20, off ? SIG : GREY);
  }
  // the monogram: a logo built on the grid, wiped in
  const p = snap(t, 12.0, E8 * 2);
  if (p > 0) {
    const x = COLX(0) + ox, y = 1150; g.fillStyle = INK; g.fillRect(x, y, (CW * 2 + GUT) * p, 230);
    g.save(); g.beginPath(); g.rect(x, y, (CW * 2 + GUT) * p, 230); g.clip(); txt('GL', x + 22, y + 190, 700, 190, CREAM); g.restore();
  }
  void rx;
}
function pLangs(t, ox) {
  const t1 = T0('langs'); pageFrame(t, ox, t1, '04', '04 / 04');
  reveal([['en', t1 + .5], ['4', t1 + .5625], ['idiomas,', t1 + .625]], M, 900, 700, 104, INK, t, ox, 'langs1', 'en 4 idiomas,');
  reveal([['100 %', t1 + .75], ['original', t1 + .875]], M, 1010, 400, 104, INK, t, ox, 'langs2', '100 % original');
  ['ES', 'CA', 'FR', 'EN'].forEach((s, k) => {
    const x = M + (k % 2) * 480 + ox, y = 1110 + Math.floor(k / 2) * 220, q = snap(t, 14.0 + k * E8, E8);
    if (q <= 0) return;
    g.strokeStyle = G1; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, 456 * q, 196);
    g.save(); g.beginPath(); g.rect(x, y, 456, 196); g.clip(); txt(s, x + 24, y + 160 + (1 - q) * 140, 700, 150, INK); g.restore();
  });
  const names = ['Español', 'Català', 'Français', 'English'];
  names.forEach((s, k) => { const q = snap(t, 14.0 + k * E8, E8); if (q > 0) txt(s, M + (k % 2) * 480 + ox + 300, 1110 + Math.floor(k / 2) * 220 + 40, 500, 22, GREY); });
}
function pEnd(t) {
  const t1 = T0('end'), w = snap(t, t1, PAN);            // ink wipes up from the bottom
  if (w <= 0) return;
  g.fillStyle = INK; g.fillRect(0, H * (1 - w), W, H * w);
  if (w < 1) return;
  captions(t, 0, t1 - .25, 'Gregory Lopez', 'Gràcia, Barcelona', CREAM);
  reveal([['hablemos.', t1 + .375]], M, 780, 700, 190, CREAM, t, 0, 'end1', 'hablemos.');
  hline(M, RIGHT, 850, seg(t, t1 + .5, t1 + 1.0), SIG, 6);
  reveal([['@greglopez.studio', t1 + 1.0]], M, 990, 600, 96, CREAM, t, 0, 'end2', '@greglopez.studio');
  const notes = ['Reels a medida · Temporada · Lanzamientos · Logos', 'Español · Català · Français · English'];
  notes.forEach((s, k) => { const p = snap(t, t1 + 1.75 + k * E8, E8); if (p > 0) { g.save(); g.beginPath(); g.rect(0, 1050 + k * 44, W, 44); g.clip(); txt(s, M, 1080 + k * 44 + (1 - p) * 30, 500, 26, '#B9B3A8'); g.restore(); } });
  // the reel lands last, linear, as the end of the system: a 9:16 block with a play bar
  const p = seg(t, t1 + 2.0, t1 + 2.5);
  if (p > 0) {
    const y = lerp(1920, 1150, p); g.fillStyle = SIG; g.fillRect(M, y, REEL_W, REEL_H * .9);
    g.fillStyle = INK; g.fillRect(M + 20, y + REEL_H * .9 - 40, (REEL_W - 40) * seg(t, t1 + 2.5, DUR), 6);
  }
}
const PAGEFN = { hook: pHook, reels: pReels, season: pSeason, launch: pLaunch, langs: pLangs };

export function renderFilm(t) {
  t = clamp(t, 0, DUR - 1e-3); BOXES = [];
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  g.fillStyle = PAGE; g.fillRect(0, 0, W, H);
  const cx = camX(t);
  PAGES.forEach((n, i) => { const ox = i * 1080 - cx; if (ox > -1080 && ox < 1080 && t < T0('end') + .01) PAGEFN[n](t, ox); });
  // the reel, drawn over the pages in camera space
  if (t < T0('end')) { const r = reelState(t); if (r.h > 0) { g.fillStyle = SIG; g.fillRect(r.x - cx, r.y + (t < 2.75 ? 0 : 0), r.w, r.h); }
    if (t >= 13.75 && t < 16.5) {   // overprint the language letters over the reel
      ['ES', 'CA', 'FR', 'EN'].forEach((s, k) => { const x = M + (k % 2) * 480 + 4320 - cx, y = 1110 + Math.floor(k / 2) * 220; if (snap(t, 14.0 + k * E8, E8) >= 1) { g.save(); g.beginPath(); g.rect(r.x - cx, r.y, r.w, r.h); g.clip(); txt(s, x + 24, y + 160, 700, 150, INK); g.restore(); } });
    }
    if (t >= 7.75 && t < 11.0) {   // December's labels, cream over the reel
      const x = r.x - cx, y = r.y; g.save(); g.beginPath(); g.rect(x, y, r.w, r.h); g.clip();
      txt('dic', 2160 + COLX(5) - cx + 12, 1290 + 30, 600, 22, CREAM);
      const f = snap(t, 8.0, E8); if (f > 0) txt('Navidad', 2160 + COLX(5) - cx + 12, 1290 + CW - 16 + (1 - f) * 40, 700, 22, CREAM);
      g.restore();
    }
    if (t >= 3.0 && t < 6.9) {      // the reel's own layout (ink on terracotta) in the reels page
      const x = r.x - cx, y = r.y, bars = [[20, 24, 120, 26], [20, 66, 160, 14], [20, 90, 110, 14], [20, 250, 176, 110]];
      bars.forEach(([bx, by, bw, bh], j) => { const q = snap(t, 4.5 + j * E16, E16 * 2); if (q > 0) { g.fillStyle = INK; g.fillRect(x + bx, y + by, bw * q, bh); } });
    }
  }
  pEnd(t);
}

// ── sound events for mix.py ──
export function buildEvents() {
  const ev = []; const e = (t, type, o = {}) => ev.push({ t, type, ...o });
  e(0, 'strike', { d: .5 });
  for (let i = 0; i <= 6; i++) e(.5 + i * E16 - E16 * 2, 'tick', { i });
  [.25, .375, .5, .625].forEach(t => e(t - E16 * 2, 'clack'));
  e(2.0, 'rise', { d: .5 });
  for (const n of ['reels', 'season', 'launch', 'langs']) {
    const t1 = T0(n); e(t1 - (n === 'reels' ? E8 : PAN), 'slide');
    for (let k = 0; k < 4; k++) e(t1 + k * E8, 'thunk', { k });
    [.5, .625, .75].forEach(d => e(t1 + d - E16 * 2, 'clack'));
  }
  e(3.0 - .25, 'glide', { d: .25, f0: 600, f1: 500 });
  e(6.75, 'glide', { d: 1.25, f0: 500, f1: 900 });
  [8.0, 8.75, 9.25, 10.0].forEach(t => e(t - E8, 'block'));
  e(10.25, 'glide', { d: 1.25, f0: 700, f1: 1100 });
  e(12.0 - E8 * 2, 'stamp');
  [14.0, 14.5, 15.0, 15.5].forEach((t, k) => e(t - E8, 'block', { k }));
  e(T0('end') - PAN, 'wipe');
  e(T0('end') + .375 - E16 * 2, 'clack'); e(T0('end') + .5, 'strike', { d: .5 }); e(T0('end') + 1.0 - E16 * 2, 'clack');
  e(T0('end') + 2.0, 'glide', { d: .5, f0: 400, f1: 800 }); e(T0('end') + 2.5, 'land');
  for (const [id, t] of VOICE) e(t, 'voice', { id });
  return ev.sort((a, b) => a.t - b.t);
}
