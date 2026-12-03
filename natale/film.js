// "Natale in Gràcia" — La Pasticceria di Gràcia, Christmas promo in the Watercolor Brush style. 1080×1920, 30 fps.
// Two edits from one painting: ?edit=reel (30 s, default) and ?edit=story (15 s).
// Every frame is a pure function of t. Page contract: window.DUR, window.render(t), window.TEXTS(t), window.EV, window.READY.
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const EDIT = new URLSearchParams(location.search).get('edit') || 'reel';
const REEL = EDIT !== 'story';

// ---------- timeline (seconds) ----------
const TL = REEL ? {
  dur: 30, hook: [0, 3.2], cut: [3.2, 7.0],
  flav: [['pista', 7.0], ['choc', 10.0], ['avel', 13.0]], fd: 3.0, price: true,
  fac: [16.0, 22.0], end: [22.0, 30.0], natale: [22.85, 25.3], addr: 25.3,
} : {
  dur: 15, hook: [0, 3.0], cut: null,
  flav: [['classico', 3.0], ['pista', 5.0], ['choc', 7.0], ['avel', 9.0]], fd: 2.0, price: false,
  fac: null, end: [11.0, 15.0], natale: [11.45, 15.0], addr: null,
};
const DUR = TL.dur;
const WIPE = REEL ? .4 : .3;   // brush-edge wipe length

let PAPER_IMG, WALL, LOGO, PAN = {}, SECT, TINT = {}, FAC = {}, STEAM = [], DROPS, NAVY, SPARK;

// ---------- small helpers ----------
const at = (t, a) => t - a;
function paper(c) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(PAPER_IMG, 0, 0); }
// written text: revealed left to right like a pen; returns its box once fully written
let BOXES = [];
function write(c, id, txt, x, y, font, col, t0, t, { dur = .35, align = 'center', a = 1, halo = null, t1 = 1e9 } = {}) {
  const p = seg(t, t0, t0 + dur); if (p <= 0 || t > t1 + .3) return;
  const out = seg(t, t1, t1 + .3), al = a * (1 - out);
  c.save(); c.font = font; c.textAlign = align; c.textBaseline = 'alphabetic';
  const w = c.measureText(txt).width, x0 = align === 'center' ? x - w / 2 : x, fs = parseInt(font.match(/(\d+)px/)[1]);
  c.beginPath(); c.rect(x0 - 20, y - fs * 1.1, (w + 40) * eo(p), fs * 1.6); c.clip();
  if (halo) { c.strokeStyle = rgba(halo, .85 * al); c.lineWidth = fs * .22; c.lineJoin = 'round'; c.strokeText(txt, x, y); }
  c.fillStyle = rgba(col, al); c.fillText(txt, x, y); c.restore();
  if (p >= 1 && out <= 0) BOXES.push({ id, text: txt, x0, y0: y - fs * .85, x1: x0 + w, y1: y + fs * .3 });
}
// wavy brush edge: clip region of the incoming picture. dir 'left' (sweeps right→left) or 'up' (rises from the bottom)
function wipeClip(c, k, dir, seed = 1) {
  c.beginPath();
  if (dir === 'left') { const e = W + 120 - k * (W + 260); c.moveTo(W + 10, -10);
    for (let y = -10; y <= H + 40; y += 40) c.lineTo(e + (vnoise(y * .006 + seed * 7) - .5) * 180 + Math.sin(y * .02 + seed) * 14, y); c.lineTo(W + 10, H + 10); }
  else { const e = H + 140 - k * (H + 320); c.moveTo(-10, H + 10);
    for (let x = -10; x <= W + 40; x += 40) c.lineTo(x, e + (vnoise(x * .006 + seed * 5) - .5) * 200 + Math.sin(x * .015 + seed) * 16); c.lineTo(W + 10, H + 10); }
  c.closePath(); c.clip();
}
// a brush rim drawn along the wipe edge so the edge reads as paint, not a mask
function wipeRim(c, k, dir, col, seed = 1) {
  if (k <= 0 || k >= 1) return; const pts = [];
  if (dir === 'left') { const e = W + 120 - k * (W + 260); for (let y = -10; y <= H + 40; y += 40) pts.push([e + (vnoise(y * .006 + seed * 7) - .5) * 180 + Math.sin(y * .02 + seed) * 14, y]); }
  else { const e = H + 140 - k * (H + 320); for (let x = -10; x <= W + 40; x += 40) pts.push([x, e + (vnoise(x * .006 + seed * 5) - .5) * 200 + Math.sin(x * .015 + seed) * 16]); }
  withSeed(seed * 13, () => drawS(c, mk(pts, 26, col, { prof: 'even', nb: 7, a: .5 }), 1));
}
function sparkles(c, t, n, box, col = C.oroC, seed = 9) {
  withSeed(seed, () => { for (let i = 0; i < n; i++) {
    const x = rnd(box[0], box[2]), y = rnd(box[1], box[3]), ph = rnd(0, 6.3), sp = rnd(1.5, 3), s = Math.max(0, Math.sin(t * sp + ph)) ** 3;
    if (s < .05) continue; c.save(); c.translate(x, y + Math.sin(t * .7 + ph) * 8); c.globalAlpha = s * .9;
    for (const [a, l] of [[0, 14], [Math.PI / 2, 14], [Math.PI / 4, 7], [-Math.PI / 4, 7]]) { c.rotate(a); c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, l * s + 2, 1.8, 0, 0, Math.PI * 2); c.fill(); c.rotate(-a); }
    c.restore(); } });
}

// ---------- scenes: each draws the whole frame for local time u ----------
function bgSheet(c, tint, wallA = .2) { paper(c); if (tint) c.drawImage(tint, 0, 0); c.globalAlpha = wallA; c.drawImage(WALL, 0, 0); c.globalAlpha = 1; }
const PX = 540, PY = 1080;   // panettone case top in frame

function sceneHook(c, t) {
  const u = at(t, TL.hook[0]);
  bgSheet(c, null, .16 * ss(seg(u, .9, 2.2)));
  // the gold drop falls, then blooms as a wet wash
  const fall = seg(u, .2, .65);
  if (fall < 1) { const y = lerp(-80, PY - 90, ei(fall)); c.save(); c.translate(PX, y); drawS(c, DROPS.drop, 1); c.restore(); }
  const bl = seg(u, .65, 1.4);
  if (bl > 0) { c.save(); c.translate(PX, PY - 60); const r = 40 + eo(bl) * 330; c.scale(r / 100, r / 100 * .8); c.globalAlpha = .55 * (1 - seg(u, 1.6, 2.6) * .6); c.drawImage(DROPS.bloom.cv, DROPS.bloom.x0, DROPS.bloom.y0); c.restore(); }
  // the panettone paints itself in from the bloom and puffs up
  const p = seg(u, .85, 2.1), puff = .45 + .55 * eo(seg(u, 1.1, 2.4)) + .03 * Math.sin(seg(u, 2.2, 3) * Math.PI);
  drawPan(c, PAN.classico, PX, PY, { p, puff });
  hookText(c, t);
}
function hookText(c, t) {
  write(c, 'hook', '¿Ya tienes tu', PX, 420, '600 104px Cormorant', C.rey, .05, t, { dur: .3, t1: TL.hook[1] });
  write(c, 'hook2', 'panettone?', PX, 530, 'italic 600 112px Cormorant', C.rey, .15, t, { dur: .3, t1: TL.hook[1] });
}
function sceneCut(c, t) {
  const u = at(t, TL.cut[0]), P = PAN.classico;
  bgSheet(c, null, .16);
  const knife = seg(u, .05, .45), open = eio(seg(u, .5, 1.1)), sec = seg(u, .45, 1.2);
  if (open <= 0) {
    drawPan(c, P, PX, PY);
  } else {
    for (const side of [-1, 1]) {
      c.save(); c.translate(PX + side * open * 70, PY); c.rotate(side * open * .05);
      c.beginPath(); c.rect(side < 0 ? -400 : 0, -400, 400, 900); c.clip();
      drawPan(c, P, 0, 0, { a: 1 - sec });
      if (sec > 0) { if (sec >= 1) drawSpr(c, SECT.spr, 0, 0); else drawList(c, SECT.S, sec); }
      c.restore();
    }
  }
  // the knife: one ink stroke down the middle
  if (knife > 0 && open < .6) { c.save(); c.globalAlpha = 1 - seg(u, .45, .7); drawS(c, DROPS.knife, knife); c.restore(); }
  // steam rising from the cut
  for (let i = 0; i < STEAM.length; i++) {
    const k = seg(u, 1.0 + i * .25, 3.6 + i * .25); if (k <= 0) continue;
    c.save(); c.translate(PX + (i - 1) * 46, PY - 250 - k * 120); c.globalAlpha = Math.sin(k * Math.PI) * .7; drawS(c, STEAM[i], Math.min(1, k * 2)); c.restore();
  }
  hookText(c, t);
  write(c, 'cut1', 'Artigianale.', PX, 400, 'italic 600 100px Cormorant', C.rey, TL.cut[0] + .3, t, { dur: .3, t1: TL.cut[1] + .15 });
  write(c, 'cut2', 'Como en Italia.', PX, 510, '600 92px Cormorant', C.rey, TL.cut[0] + .42, t, { dur: .3, t1: TL.cut[1] + .15 });
}
function sceneFlav(c, t, i) {
  const [kind, t0] = TL.flav[i], u = at(t, t0), F = FL[kind], P = PAN[kind];
  bgSheet(c, TINT[kind], .22);
  const p = seg(u, .05, TL.price ? .9 : .7), fall = seg(u, TL.price ? .7 : .5, TL.price ? 1.6 : 1.2);
  drawPan(c, P, PX, PY - 60, { p, topFall: fall, puff: 1 + .015 * Math.sin(u * 2.4) });
  const t1 = t0 + TL.fd - .02;
  write(c, 'n' + kind, F.name, PX, 470, '600 136px Cormorant', C.rey, t0 + (REEL ? .1 : 0), t, { dur: REEL ? .25 : .15, t1: 1e9 });
  if (TL.price) {   // a hand note with a pen leader line to the cake
    const q = seg(u, .45, .75);
    if (q > 0) { c.save(); drawS(c, DROPS.leader, q); c.restore(); }
    write(c, 'p' + kind, F.price, 830, 1525, '700 76px Caveat', C.ink, t0 + .55, t, { dur: .3, t1: 1e9 });
  }
}
function sceneFac(c, t) {
  const u = at(t, TL.fac[0]), z = 1 + .1 * eio(seg(u, 0, 6));
  paper(c);
  c.save(); c.translate(540, 1020); c.scale(z, z); c.translate(-540, -1020);
  c.drawImage(FAC.wall, 0, 0);
  // interior behind the door: dim until the door opens, then warm
  const open = eio(seg(u, 2.2, 3.0));
  c.save(); c.beginPath(); c.rect(FAC.door.x0, FAC.door.y0, FAC.door.x1 - FAC.door.x0, FAC.door.y1 - FAC.door.y0); c.clip();
  c.drawImage(FAC.inside, 0, 0);
  c.globalAlpha = .55 * (1 - open); c.fillStyle = '#3a4650'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; c.restore();
  // the glass door swings on its left hinge
  const dw = (FAC.door.x1 - FAC.door.x0) * lerp(1, .14, open);
  c.drawImage(FAC.doorPanel, FAC.door.x0, FAC.door.y0, dw, FAC.door.y1 - FAC.door.y0);
  c.drawImage(FAC.front, 0, 0);
  // garland: bulbs painted in one by one, then glowing
  for (let i = 0; i < FAC.bulbs.length; i++) {
    const [x, y] = FAC.bulbs[i], k = seg(u, .7 + i * .06, 1.0 + i * .06); if (k <= 0) continue;
    const g = c.createRadialGradient(x, y + 8, 0, x, y + 8, 60); const fl = .8 + .2 * Math.sin(t * 5 + i * 1.7);
    g.addColorStop(0, rgba('#ffd98a', .55 * k * fl)); g.addColorStop(1, rgba('#ffd98a', 0)); c.fillStyle = g; c.fillRect(x - 60, y - 52, 120, 120);
    c.save(); c.translate(x, y); drawS(c, FAC.bulbS[i], k); c.restore();
  }
  c.restore();
  sparkles(c, t, 26, [60, 620, 1020, 1400]);
  // the title on a paper ribbon
  const rb = seg(u, .3, .8); if (rb > 0) { c.save(); drawS(c, FAC.ribbon, rb); drawS(c, FAC.ribbon, rb); c.restore(); }
  write(c, 'fac1', 'Te esperamos', PX, 340, '600 104px Cormorant', C.rey, TL.fac[0] + .75, t, { t1: TL.fac[1] - .05 });
  write(c, 'fac2', 'en Gràcia', PX, 450, 'italic 600 110px Cormorant', C.rojo, TL.fac[0] + .95, t, { t1: TL.fac[1] - .05 });
}
function sceneEnd(c, t) {
  const u = at(t, TL.end[0]);
  bgSheet(c, null, .14);
  const nv = seg(u, .1, .9);
  if (nv > 0) { if (nv >= 1) drawSpr(c, NAVY.spr, 0, 0); else { c.save(); c.beginPath(); c.rect(0, 0, W, 430 + 980 * ss(nv * 1.3)); c.clip(); washPoly(c, NAVY.P, C.noche, .95, 3, 8, 8); c.restore(); drawList(c, NAVY.S, nv); } }
  const la = ss(seg(u, .45, 1.0));
  if (la > 0) { const lw = 400, lh = lw * LOGO.height / LOGO.width; c.globalAlpha = la; c.drawImage(LOGO, 540 - lw / 2, 470, lw, lh); c.globalAlpha = 1; }
  sparkles(c, t, 30, [150, 440, 930, 1380], C.oroC, 21);
  write(c, 'natale', 'Buon Natale', PX, 1210, 'italic 600 112px Cormorant', C.oroC, TL.natale[0], t, { dur: .3, t1: TL.addr ? TL.natale[1] : 1e9 });
  if (TL.addr) {
    write(c, 'addr', 'Carrer de Verdi · Gràcia', PX, 1180, '600 66px Cormorant', C.oroC, TL.addr + .1, t, { dur: .4 });
    write(c, 'ig', '@lapasticceriadigracia', PX, 1290, '600 70px Caveat', '#f1e9da', TL.addr + .3, t, { dur: .4 });
  } else write(c, 'ig', '@lapasticceriadigracia', PX, 1320, '600 70px Caveat', '#f1e9da', TL.natale[0] + .2, t, { dur: .3 });
}

// ---------- the edit: which scene is on screen, and the transitions between them ----------
function sceneList() {
  const L = [{ a: TL.hook[0], f: sceneHook, tr: null }];
  if (TL.cut) L.push({ a: TL.cut[0], f: sceneCut, tr: 'none' });   // the cut happens on the same painting
  TL.flav.forEach(([k, a], i) => L.push({ a, f: (c, t) => sceneFlav(c, t, i), tr: 'left', rim: FL[k].tint }));
  if (TL.fac) L.push({ a: TL.fac[0], f: sceneFac, tr: 'up', rim: '#c4674f' });
  L.push({ a: TL.end[0], f: sceneEnd, tr: 'mist' });
  return L;
}
let SCENES;
function render(t) {
  BOXES = []; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  let i = 0; while (i + 1 < SCENES.length && t >= SCENES[i + 1].a) i++;
  const S = SCENES[i], prev = SCENES[i - 1], k = seg(t, S.a, S.a + WIPE);
  if (prev && S.tr !== 'none' && k < 1) {
    prev.f(ctx, t); const keep = BOXES; BOXES = [];
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (S.tr === 'mist') {   // paper-coloured mist rising, then the end page
      wipeClip(ctx, eio(k), 'up', i); S.f(ctx, t);
    } else { wipeClip(ctx, eio(k), S.tr, i); S.f(ctx, t); }
    ctx.restore(); if (S.tr !== 'mist') wipeRim(ctx, eio(k), S.tr, mixc(S.rim, '#9c7a4e', .35), i);
    const kk = eio(k), keepB = S.tr === 'left' ? (b => b.x1 < W + 120 - kk * (W + 260) - 90) : (b => b.y1 < H + 140 - kk * (H + 320) - 100);
    BOXES = keep.filter(keepB).concat(BOXES);   // text not yet covered by the incoming picture still counts
  } else S.f(ctx, t);
}
window.render = render; window.DUR = DUR;
window.TEXTS = t => { render(t); return BOXES; };

// ---------- events for the sound ----------
const EV = [];
EV.push({ t: .65, type: 'drop' }, { t: .9, type: 'paint', d: 1.3 });
if (TL.cut) EV.push({ t: TL.cut[0] + .05, type: 'knife' }, { t: TL.cut[0] + .5, type: 'crumb' }, { t: TL.cut[0] + 1.0, type: 'steam', d: 2.5 });
TL.flav.forEach(([k, a]) => EV.push({ t: a, type: 'wipe' }, { t: a + .05, type: 'paint', d: .8 }, { t: a + (TL.price ? .7 : .5), type: 'toppings', kind: k }, ...(TL.price ? [{ t: a + .55, type: 'pen' }] : [])));
if (TL.fac) EV.push({ t: TL.fac[0], type: 'wipe' }, { t: TL.fac[0] + .7, type: 'lights' }, { t: TL.fac[0] + 2.2, type: 'bell' }, { t: TL.fac[0] + 2.25, type: 'door' }, { t: TL.fac[0], type: 'amb', kind: 'street', t1: TL.fac[1] + .2 });
EV.push({ t: TL.end[0], type: 'mist' }, { t: TL.end[0] + .1, type: 'paint', d: .8 }, { t: TL.end[0] + .7, type: 'chime' });
if (TL.addr) EV.push({ t: TL.addr, type: 'pen' });
EV.push({ t: 0, type: 'amb', kind: 'room', t1: DUR });
window.EV = EV;

// ---------- build ----------
function buildFacade() {
  return withSeed(77, () => {
    const F = {};
    // wall (terracotta), the plant, the left door, the blue tile, the awning, the shop window frame, the pavement
    F.wall = canvas(W, H); let c = F.wall.getContext('2d');
    washPoly(c, ragRect(-40, -40, W + 40, 1500, 60, 12), '#c4674f', .92, 3, 10, 5);
    for (let i = 0; i < 40; i++) { const x = rnd(-60, W + 60); drawS(c, mk(qcurve(x, -40, x + rnd(-30, 30), 1500, rnd(-30, 30), 12), rnd(60, 140), pick(['#b85c45', '#cf7458', '#d98466', '#a9533f']), { prof: 'even', nb: 8, a: .22 })); }
    washPoly(c, ragRect(-40, 1440, W + 40, H + 40, 60, 8), '#bcae9c', .95, 3, 8, 6);
    for (let i = 0; i < 9; i++) { const y = 1480 + i * 52; drawS(c, mk(qcurve(-40, y, W + 40, y + rnd(-6, 6), 0, 12), 5, '#8f8373', { prof: 'even', nb: 0, a: .5 })); }
    // left door with its arch and the number
    washPoly(c, [[60, 1440], [60, 760], [90, 700], [150, 676], [210, 700], [240, 760], [240, 1440]], '#5c6066', .95, 3, 4, 8);
    for (let i = 0; i < 6; i++) drawS(c, mk(qcurve(80 + i * 30, 780, 80 + i * 30, 1420, 0, 10), 18, '#4a4e54', { prof: 'even', nb: 5, a: .5 }));
    c.font = '700 54px Caveat'; c.fillStyle = rgba('#efe2c8', .9); c.textAlign = 'center'; c.fillText('58', 150, 640);
    // blue tile (the shop's azulejo, with its logo placed unchanged)
    washPoly(c, ragRect(838, 760, 1008, 980, 30, 4), '#3f86c0', .95, 3, 4, 9);
    for (const x of [923]) drawS(c, mk(qcurve(x, 762, x, 978, 0, 6), 3, '#e9eef0', { prof: 'even', nb: 0, a: .6 }));
    for (const y of [870]) drawS(c, mk(qcurve(840, y, 1006, y, 0, 6), 3, '#e9eef0', { prof: 'even', nb: 0, a: .6 }));
    const lw = 118; c.drawImage(LOGO, 923 - lw / 2, 790, lw, lw * LOGO.height / LOGO.width);
    // the climbing plant on the right
    const S = []; for (let k = 0; k < 2; k++) { let x = 1040 - k * 40, y = 1440; for (let j = 0; j < 9; j++) { const nx = x + rnd(-40, 30), ny = y - rnd(70, 110); S.push(mk(qcurve(x, y, nx, ny, rnd(-12, 12), 6), 6, '#5b4a2e', { prof: 'even', nb: 0, a: .8 })); clump(S, nx, ny, 34, 7, ['#4e7a3c', '#6c9448', '#3d6232'], { l0: 18, l1: 34, w0: 10, w1: 16 }); x = nx; y = ny; } }
    drawList(c, S, 1);
    // awning: cream and blue-grey stripes, a scalloped edge, its shadow
    washPoly(c, ragRect(250, 640, 830, 700, 30, 4), '#6e3a2e', .45, 3, 6, 10);
    for (let i = 0; i < 14; i++) { const x0 = 250 + i * 41.5; drawS(c, mk(qcurve(x0 + 20, 520, x0 + 20, 652, 0, 8), 41, i % 2 ? '#8fa1b3' : '#efe6d6', { prof: 'even', nb: 6, a: .95, rough: .1 }));
      drawS(c, mk(qcurve(x0 + 2, 652, x0 + 40, 652, 14, 8), 14, i % 2 ? '#8fa1b3' : '#efe6d6', { prof: 'even', nb: 0, a: .95 })); }
    drawS(c, mk(qcurve(244, 520, 836, 520, 0, 12), 14, '#5e6a75', { prof: 'even', nb: 4, a: .9 }));
    // the shop window: interior (separate canvas), frame and glass on the front canvas
    F.door = { x0: 390, y0: 760, x1: 690, y1: 1420 };
    F.inside = canvas(W, H); c = F.inside.getContext('2d');
    washPoly(c, ragRect(280, 700, 800, 1440, 40, 6), '#f2d39b', .95, 3, 6, 11);
    const g = c.createRadialGradient(540, 820, 10, 540, 900, 380); g.addColorStop(0, 'rgba(255,236,190,.8)'); g.addColorStop(1, 'rgba(255,236,190,0)'); c.fillStyle = g; c.fillRect(280, 700, 520, 740);
    const mini = PAN.mini;
    for (let r = 0; r < 4; r++) { const y = 900 + r * 150; drawS(c, mk(qcurve(300, y + 50, 780, y + 50, 0, 10), 16, '#7a4e2e', { prof: 'even', nb: 4, a: .9 }));
      for (let q = 0; q < 5; q++) { const k = (r + q) % 4; drawSpr(c, mini[k], 340 + q * 100 + (r % 2) * 20, y - 6); } }
    F.doorPanel = canvas(300, 660); c = F.doorPanel.getContext('2d');
    washPoly(c, ragRect(0, 0, 300, 660, 40, 3), '#b9c6cc', .45, 3, 4, 12);
    for (let i = 0; i < 4; i++) drawS(c, mk(qcurve(40 + i * 60, 40 + i * 30, 120 + i * 60, 300 + i * 30, 0, 6), 22, '#ffffff', { prof: 'even', nb: 3, a: .14 }));
    for (const [a, b, cc, d] of [[6, 0, 6, 660], [294, 0, 294, 660], [0, 6, 300, 6], [0, 654, 300, 654]]) drawS(c, mk(qcurve(a, b, cc, d, 0, 8), 14, '#3c4046', { prof: 'even', nb: 4, a: .95 }));
    drawS(c, mk(qcurve(250, 300, 250, 400, 0, 4), 9, '#c9a55a', { prof: 'even', nb: 0, a: .95 }));
    F.front = canvas(W, H); c = F.front.getContext('2d');
    for (const [a, b, cc, d, w] of [[282, 700, 282, 1440, 22], [798, 700, 798, 1440, 22], [280, 704, 800, 704, 22], [386, 704, 386, 1440, 14], [694, 704, 694, 1440, 14], [280, 1430, 800, 1430, 26]])
      drawS(c, mk(qcurve(a, b, cc, d, 0, 10), w, '#3c4046', { prof: 'even', nb: 5, a: .95 }));
    for (const x0 of [292, 702]) { washPoly(c, ragRect(x0, 714, x0 + 86, 1420, 30, 3), '#b9c6cc', .3, 3, 3, 13); c.drawImage(F.inside, x0, 714, 86, 706, x0, 714, 86, 706); washPoly(c, ragRect(x0, 714, x0 + 86, 1420, 30, 3), '#8fa1b3', .25, 3, 3, 14); }
    // garland: a sagging wire and bulbs
    F.bulbs = []; F.bulbS = []; const wire = [];
    for (let i = 0; i <= 40; i++) { const x = -20 + i * 28, s = Math.sin((x + 20) / 1120 * Math.PI * 3); wire.push([x, 690 + Math.abs(s) * 70]); }
    c = F.front.getContext('2d'); drawS(c, mk(wire, 4, '#3a2a20', { prof: 'even', nb: 0, a: .85 }), 1);
    for (let i = 2; i < 40; i += 3) { const [x, y] = wire[i]; F.bulbs.push([x, y + 14]); F.bulbS.push(mk(qcurve(0, -6, 0, 14, 0, 4), 16, '#f4c25a', { prof: 'leaf', nb: 0, a: .95 })); }
    F.ribbon = mk(qcurve(100, 365, 980, 365, -8, 24), 270, '#f3ebdc', { prof: 'even', nb: 9, a: .97, rough: .1 });
    return F;
  });
}
(async () => {
  PAPER_IMG = new Image(); PAPER_IMG.src = 'assets/paper.jpg'; await PAPER_IMG.decode();
  LOGO = new Image(); LOGO.src = 'assets/logo-white.svg'; await LOGO.decode();
  await Promise.all(['600 100px Cormorant', 'italic 600 100px Cormorant', '700 70px Caveat', '600 70px Caveat'].map(f => document.fonts.load(f)));
  WALL = wallpaper();
  for (const [k, s] of [['classico', 11], ['pista', 12], ['choc', 13], ['avel', 14]]) { PAN[k] = bakeP(panettone(k, 1.1, s)); TINT[k] = tintSheet(FL[k].tint, 30 + s); }
  PAN.mini = ['classico', 'pista', 'choc', 'avel'].map((k, i) => { const P = bakeP(panettone(k, .15, 50 + i)); const cv = canvas(120, 160), c = cv.getContext('2d'); drawPan(c, P, 60, 90); return { cv, x0: -60, y0: -90 }; });
  SECT = { S: section(PAN.classico) }; SECT.spr = sprite(SECT.S);
  DROPS = withSeed(5, () => ({
    drop: mk(qcurve(0, -70, 0, 20, 0, 8), 34, C.oro, { prof: 'tip', nb: 4, a: .95 }),
    bloom: (() => { const cv = canvas(260, 220), c = cv.getContext('2d'); const P = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, r = 100 * (1 + rnd(-.12, .12)); P.push([130 + Math.cos(a) * r, 110 + Math.sin(a) * r * .85]); } washPoly(c, P, C.oroC, .9, 3, 8, 3); return { cv, x0: -130, y0: -110 }; })(),
    knife: mk(qcurve(PX, PY - 300, PX + 4, PY + 410, 0, 24), 5, C.ink, { prof: 'even', nb: 0, a: .9 }),
    leader: mk(qcurve(790, 1468, 735, 1395, -18, 14), 4, C.ink, { prof: 'tip', nb: 0, a: .8 }),
  }));
  STEAM = withSeed(6, () => [0, 1, 2].map(i => { const P = []; for (let j = 0; j <= 16; j++) P.push([Math.sin(j * .7 + i) * 16, -j * 14]); return mk(P, 12, '#b9ada0', { prof: 'leaf', nb: 3, a: .5 }); }));
  NAVY = withSeed(8, () => { const S = []; for (let y = 430; y < 1400; y += 60) S.push(mk(qcurve(110 + rnd(-20, 20), y + rnd(-6, 6), 970 + rnd(-20, 20), y + rnd(-10, 10), rnd(-10, 10), 16), 96, pick([C.noche, '#243256', '#1a2540']), { prof: 'even', nb: 9, a: .96, rough: .14 })); const P = ragRect(150, 440, 930, 1370, 50, 16); S.unshift({ wash: P }); const spr = sprite(S.slice(1)); { const c = spr.cv.getContext('2d'); c.save(); c.globalCompositeOperation = 'destination-over'; c.translate(-spr.x0, -spr.y0); washPoly(c, P, C.noche, .95, 3, 8, 8); c.restore(); } return { S: S.slice(1), P, spr }; });
  if (TL.fac) FAC = buildFacade();
  SCENES = sceneList();
  window.READY = true;
})();
