// Painted objects for "Natale in Gràcia" (Watercolor Brush). Everything is built from engine.js strokes (mk) under fixed seeds:
// panettoni in their brown-and-gold baking paper, the rosette wallpaper, the Carrer de Verdi façade, the night-blue end panel.
// Local coordinates: an object's origin is its base centre, y down (the case top of a panettone is y = 0, the dome goes to negative y).

const C = {
  paper: '#f1e9da', ink: INK, ink2: INK2, rey: '#2B5597', noche: '#1E2A47', oro: '#b8955a', oroC: '#e2c280',
  rojo: '#a8322d', sapin: '#2f5d46', case: ['#3a2216', '#4a2c1d', '#2f1b12', '#432819'], caseGold: '#c9a55a',
};
const FL = {
  classico: { name: 'Classico', price: 'desde 26 €', tint: '#f2e3c6', bread: '#d99a4c', glaze: '#f2e4c4' },
  pista: { name: 'Pistacchio', price: 'desde 34 €', tint: '#dfe7c3', bread: '#d9a55a', glaze: '#e8deac' },
  choc: { name: 'Chocolate', price: 'desde 32 €', tint: '#e6cdb8', bread: '#c98f4f', glaze: '#5a301d' },
  avel: { name: 'Avellana', price: 'desde 32 €', tint: '#f1e0c0', bread: '#d9a55a', glaze: '#efe2c2' },
};

// a watercolour wash: the polygon painted in 3 jittered passes at a third of the opacity (pooled edges)
function washPoly(c, pts, fill, a = .8, passes = 3, jit = 6, seed = 1) {
  withSeed(seed, () => {
    for (let k = 0; k < passes; k++) {
      c.beginPath(); pts.forEach(([x, y], i) => { const X = x + rnd(-jit, jit), Y = y + rnd(-jit, jit); i ? c.lineTo(X, Y) : c.moveTo(X, Y); });
      c.closePath(); c.fillStyle = rgba(fill, a / passes * 1.25); c.fill();
    }
  });
}
// a rectangle as a ragged polygon (for washes)
function ragRect(x0, y0, x1, y1, step = 40, amp = 10) {
  const P = [];
  for (let x = x0; x < x1; x += step) P.push([x, y0 + rnd(-amp, amp)]);
  for (let y = y0; y < y1; y += step) P.push([x1 + rnd(-amp, amp), y]);
  for (let x = x1; x > x0; x -= step) P.push([x, y1 + rnd(-amp, amp)]);
  for (let y = y1; y > y0; y -= step) P.push([x0 + rnd(-amp, amp), y]);
  return P;
}
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function drawSpr(c, s, x, y, sx = 1, sy = 1, a = 1) {
  if (a <= 0) return; const ga = c.globalAlpha; c.globalAlpha = ga * a;
  c.drawImage(s.cv, x + s.x0 * sx, y + s.y0 * sy, s.cv.width * sx, s.cv.height * sy); c.globalAlpha = ga;
}

// ---------- the panettone ----------
// returns { dome, glaze, top, case, edge } stroke lists + geometry; kind ∈ FL keys
function panettone(kind, sc = 1, seed = 1) {
  return withSeed(seed, () => {
    const F = FL[kind], Wc = 520 * sc, Hc = 370 * sc, Hd = 300 * sc, Wd = Wc * 1.1;
    const hw = y => Wd / 2 * Math.pow(Math.max(0, 1 - Math.pow(y / Hd, 2)), .5) * (1 + .035 * Math.exp(-y / (24 * sc)));
    const dome = [], glaze = [], top = [], cs = [], edge = [];
    // dome: horizontal rows of bread colour, bottom to top
    for (let y = -12 * sc; y < Hd * .97; y += 17 * sc) {
      const h = hw(Math.max(0, y)); if (h < 8) continue;
      dome.push(mk(qcurve(-h, -y, h, -y, -10 * sc, 14), 30 * sc, mixc(F.bread, '#a8642c', rnd(0, .35) + y / Hd * .15), { prof: 'even', nb: 5, a: .5, rough: .25 }));
    }
    // glaze: covers the top 85 % of the dome, ragged drips at its lower edge
    const gl = kind === 'classico' ? .7 : .86;
    for (let y = Hd * (1 - gl); y < Hd * .99; y += 15 * sc) {
      const h = hw(y) * .985; if (h < 6) continue;
      glaze.push(mk(qcurve(-h, -y, h, -y, -8 * sc, 14), 26 * sc, mixc(F.glaze, kind === 'choc' ? '#3a1d10' : '#d9c79a', rnd(0, .3)), { prof: 'even', nb: kind === 'choc' ? 3 : 5, a: kind === 'choc' ? .6 : .5, rough: .3 }));
    }
    for (let i = 0; i < 11; i++) {   // drips
      const x = lerp(-Wd * .44, Wd * .44, (i + rnd(-.3, .3)) / 10), y0 = Hd * (1 - gl) + 4 * sc, L = rnd(14, 46) * sc;
      glaze.push(mk(qcurve(x, -y0, x + rnd(-4, 4), -y0 + L, 2, 6), rnd(14, 24) * sc, F.glaze, { prof: 'tip', nb: 0, a: .9 }));
    }
    if (kind === 'choc') {   // gloss
      for (let i = 0; i < 3; i++) glaze.push(mk(qcurve(-Wd * .28 + i * 26 * sc, -Hd * .78 + i * 18 * sc, -Wd * .05 + i * 20 * sc, -Hd * .9 + i * 12 * sc, -10, 8), 9 * sc, '#a2735a', { prof: 'leaf', nb: 0, a: .55 }));
    }
    // solid washes under the dome rows and the glaze rows (drawn each frame, under the strokes)
    const dB = []; for (let i = 0; i <= 30; i++) { const a = Math.PI * i / 30; dB.push([-Math.cos(a) * Wd / 2 * .97, -Hd * Math.sin(a) * .96]); } dB.push([Wd / 2 * .95, 14 * sc], [-Wd / 2 * .95, 14 * sc]);
    const gy = Hd * (1 - gl), gB = []; for (let i = 0; i <= 30; i++) { const a = lerp(Math.asin(gy / Hd), Math.PI - Math.asin(gy / Hd), i / 30); gB.push([-Math.cos(a) * Wd / 2 * .96, -Hd * Math.sin(a) * .95]); }
    P_BASE.set(dome, { pts: dB, col: F.bread, a: .9 }); P_BASE.set(glaze, { pts: gB, col: F.glaze, a: .92 });
    // dome outline: the only "line", a darker edge
    const ol = []; for (let i = 0; i <= 30; i++) { const a = Math.PI * i / 30; ol.push([-Math.cos(a) * Wd / 2 * .99, -Hd * Math.sin(a) * .99]); }
    edge.push(mk(ol, 7 * sc, kind === 'choc' ? '#2a150b' : '#8a5a34', { prof: 'even', nb: 0, a: .55, rough: .4 }));
    // toppings
    const inDome = (fr = .9) => { for (;;) { const y = Hd * rnd(1 - fr, .95), x = rnd(-1, 1) * hw(y) * .93; return [x, -y]; } };
    if (kind === 'pista') for (let i = 0; i < 1300; i++) { const [x, y] = inDome(.86), d = rnd(0, 6.3), l = rnd(6, 14) * sc;
      top.push(mk(qcurve(x, y, x + Math.cos(d) * l, y + Math.sin(d) * l, rnd(-2, 2), 4), rnd(7, 12) * sc, pick(['#8fa832', '#a8bf3c', '#6f8a24', '#9cb33c', '#b8b84a', '#7a5040', '#c9b060']), { prof: 'leaf', nb: 0, a: rnd(.75, .95), rough: .5 })); }
    if (kind === 'choc') for (let i = 0; i < 46; i++) { const [x, y] = inDome(.8);
      top.push(mk(qcurve(x, y + 6 * sc, x + rnd(-2, 2), y - 8 * sc, 0, 4), rnd(11, 15) * sc, pick(['#21100a', '#2e170d', '#3a1f12']), { prof: 'tip', nb: 0, a: .95 })); }
    if (kind === 'avel') for (let i = 0; i < 150; i++) { const [x, y] = inDome(.84), d = rnd(0, 6.3), l = rnd(6, 13) * sc;
      top.push(mk(qcurve(x, y, x + Math.cos(d) * l, y + Math.sin(d) * l, rnd(-3, 3), 4), rnd(7, 12) * sc, pick(['#c98b47', '#e0a861', '#b0763a', '#d99a52']), { prof: 'even', nb: 0, a: rnd(.8, .95), rough: .6 })); }
    if (kind === 'classico') {
      for (let i = 0; i < 110; i++) { const [x, y] = inDome(.7); top.push(mk(qcurve(x, y, x + rnd(-5, 5) * sc, y + rnd(-4, 4) * sc, 0, 3), rnd(6, 11) * sc, pick(['#fbf5e6', '#f6ecd4', '#efe2c4']), { prof: 'leaf', nb: 0, a: .92 })); }
      for (let i = 0; i < 9; i++) { const [x, y] = inDome(.66), d = rnd(-.8, .8) - Math.PI / 2, l = 34 * sc;
        const s = mk(qcurve(x, y, x + Math.cos(d) * l, y + Math.sin(d) * l, 3, 6), 20 * sc, '#a8743f', { prof: 'leaf', nb: 0, a: .95 }); top.push(s, edgeOf(s, 1, 3 * sc, '#6e4a2a', .7)); }
    }
    // case: vertical strokes, pleats, cylinder shading, gold quatrefoils
    const bx = x => Hc + 10 * sc * (1 - Math.pow(x / (Wc / 2), 2));   // a slightly round bottom
    const tx = x => -6 * sc * (1 - Math.pow(x / (Wc / 2), 2));
    const base = []; for (let i = 0; i <= 20; i++) { const x = lerp(-Wc / 2, Wc / 2, i / 20); base.push([x, tx(x) + 4]); } for (let i = 20; i >= 0; i--) { const x = lerp(-Wc / 2, Wc / 2, i / 20); base.push([x, bx(x) - 2]); }
    P_BASE.set(cs, { pts: base, col: '#3a2216', a: 1 });
    for (let i = 0; i <= 22; i++) { const x = lerp(-Wc / 2 + 12 * sc, Wc / 2 - 12 * sc, i / 22);
      cs.push(mk(qcurve(x, tx(x), x + rnd(-2, 2), bx(x), rnd(-3, 3), 10), Wc / 17, pick(C.case), { prof: 'even', nb: 6, a: .93, rough: .15 })); }
    for (let i = 0; i < 46; i++) { const x = lerp(-Wc / 2 + 6, Wc / 2 - 6, i / 45);
      cs.push(mk(qcurve(x, tx(x) + 2, x, bx(x) - 2, 0, 6), 2.2 * sc, '#1c0f08', { prof: 'even', nb: 0, a: .45, rough: .5 })); }
    for (const side of [-1, 1]) cs.push(mk(qcurve(side * (Wc / 2 - 22 * sc), 0, side * (Wc / 2 - 20 * sc), Hc, 0, 8), 46 * sc, '#170c06', { prof: 'even', nb: 7, a: .45 }));
    const rows = 5, cols = 6;
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols + (r % 2 ? 0 : 1); q++) {
      const x = -Wc / 2 + (q + (r % 2 ? .5 : 0) + .04) * Wc / cols, y = (r + .55) * Hc / rows; if (Math.abs(x) > Wc / 2 - 30 * sc) continue;
      const sh = Math.cos(x / (Wc / 2) * 1.2);   // the motif foreshortens towards the cylinder's edges
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, l = 17 * sc;
        cs.push(mk(qcurve(x + Math.cos(a) * 3 * sh, y + Math.sin(a) * 3, x + Math.cos(a) * l * sh, y + Math.sin(a) * l, 3, 5), 13 * sc, C.caseGold, { prof: 'leaf', nb: 0, a: .9 })); }
      cs.push(mk(qcurve(x - 2, y, x + 2, y, 0, 3), 6 * sc, '#e2c280', { prof: 'leaf', nb: 0, a: .9 }));
    }
    cs.push(mk(qcurve(-Wc / 2 + 4, 2, Wc / 2 - 4, 2, -8 * sc, 16), 7 * sc, '#1c0f08', { prof: 'even', nb: 0, a: .6 }));   // the rim
    return { kind, sc, Wc, Hc, Hd, Wd, hw, dome, glaze, top, cs, edge };
  });
}
const P_BASE = new Map();   // the solid paper wash under a case's strokes
function caseBase(c, L) { const B = P_BASE.get(L); if (!B) return; c.beginPath(); B.pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = rgba(B.col, B.a); c.fill(); }
// a base wash revealed upwards (dome, glaze) while its strokes paint in
function baseUp(c, L, p, h) { if (p <= 0) return; c.save(); c.beginPath(); c.rect(-500, 40 - (h + 60) * ss(Math.min(1, p * 1.3)), 1000, h + 120); c.clip(); caseBase(c, L); c.restore(); }
function bakeP(P) {   // sprites: body (dome + glaze + edge), toppings, case
  P.sBody = sprite([...P.dome, ...P.glaze, ...P.edge]); P.sTop = sprite(P.top.length ? P.top : [P.edge[0]]); P.sCase = sprite(P.cs);
  return P;
}
// draw a panettone at (x, y) (case top centre). p: paint-in 0..1 (case → dome → glaze → toppings), puff: dome vertical scale, topFall: toppings rain 0..1
function drawPan(c, P, x, y, { p = 1, puff = 1, topFall = 1, a = 1 } = {}) {
  if (p <= 0) return; c.save(); c.globalAlpha = a;
  const pc = seg(p, 0, .4), pd = seg(p, .3, .7), pg = seg(p, .55, .9);
  c.save(); c.translate(x, y); c.scale(1, puff);
  baseUp(c, P.dome, pd, P.Hd); baseUp(c, P.glaze, pg, P.Hd);
  if (pd >= 1 && pg >= 1) drawSpr(c, P.sBody, 0, 0); else { drawList(c, P.dome, pd); drawList(c, P.glaze, pg); if (pg >= 1) drawList(c, P.edge, 1); }
  if (topFall > 0) {
    if (topFall >= 1) drawSpr(c, P.sTop, 0, 0);
    else { const N = P.top.length; for (let i = 0; i < N; i++) { const k = seg(topFall, i / N * .55, i / N * .55 + .45); if (k <= 0) continue;
      c.save(); c.translate(0, -(1 - eo(k)) * 420 * P.sc); drawS(c, P.top[i], 1, null, ss(k * 3)); c.restore(); } }
  }
  c.restore();
  c.save(); c.translate(x, y); if (pc >= 1) { caseBase(c, P.cs); drawSpr(c, P.sCase, 0, 0); } else { c.save(); c.beginPath(); c.rect(-400, -50, 800, P.Hc * 1.3 * ss(pc * 2.2) + 50); c.clip(); c.globalAlpha *= .9; caseBase(c, P.cs); c.restore(); drawList(c, P.cs, pc); } c.restore();
  c.restore();
}
// cross-section of the Classico: crumb, raisins, candied orange, almond crust, the paper at the sides
function section(P, seed = 5) {
  return withSeed(seed, () => {
    const S = [], { Wc, Hc, Hd, hw } = P;
    const crumb = ['#f0c063', '#f3cc78', '#eab65a', '#f5d488'];
    for (let y = -Hc + 8; y < Hd * .97; y += 15 * P.sc) {
      const h = y < 0 ? Wc / 2 - 16 * P.sc : hw(y) * .97; if (h < 8) continue;
      S.push(mk(qcurve(-h, -y, h, -y, -6, 14), 24 * P.sc, pick(crumb), { prof: 'even', nb: 5, a: .9, rough: .3 }));
    }
    const inside = () => { for (;;) { const y = rnd(-Hc * .9, Hd * .85), h = y < 0 ? Wc / 2 - 40 * P.sc : hw(y) * .85, x = rnd(-h, h); return [x, -y]; } };
    for (let i = 0; i < 70; i++) { const [x, y] = inside(), d = rnd(0, 6.3); S.push(mk(polar(x, y, d, rnd(8, 18) * P.sc, 2, 4), rnd(4, 9) * P.sc, '#fbf1d8', { prof: 'leaf', nb: 0, a: .8 })); }   // air
    for (let i = 0; i < 34; i++) { const [x, y] = inside(); S.push(mk(polar(x, y, rnd(0, 6.3), rnd(9, 15) * P.sc, 3, 4), rnd(11, 16) * P.sc, pick(['#3e2124', '#4b2a2c', '#2e181a']), { prof: 'leaf', nb: 0, a: .92 })); }   // raisins
    for (let i = 0; i < 28; i++) { const [x, y] = inside(); S.push(mk(polar(x, y, rnd(0, 6.3), rnd(10, 18) * P.sc, 0, 4), rnd(9, 13) * P.sc, pick(['#e0892c', '#ec9d3c', '#d47a22']), { prof: 'even', nb: 0, a: .9, rough: .5 })); }   // orange
    const ol = []; for (let i = 0; i <= 30; i++) { const a = Math.PI * i / 30; ol.push([-Math.cos(a) * P.Wd / 2 * .97, -Hd * Math.sin(a) * .97]); }
    S.push(mk(ol, 18 * P.sc, '#a8642c', { prof: 'even', nb: 5, a: .9 }));   // crust
    for (const side of [-1, 1]) S.push(mk(qcurve(side * (Wc / 2 - 8), 0, side * (Wc / 2 - 8), Hc, 0, 8), 16 * P.sc, C.case[0], { prof: 'even', nb: 4, a: .95 }));
    S.push(mk(qcurve(-Wc / 2 + 6, Hc - 4, Wc / 2 - 6, Hc - 4, 0, 10), 14 * P.sc, C.case[0], { prof: 'even', nb: 4, a: .95 }));
    return S;
  });
}

// ---------- rosette wallpaper (the shop's photo backdrop, painted): faint gold rosettes on a staggered grid ----------
function rosetteSprite(r = 70, seed = 3) {
  return withSeed(seed, () => {
    const S = [];
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4;
      S.push(mk(polar(Math.cos(a) * r * .18, Math.sin(a) * r * .18, a, r * .62, 6, 6), 15, C.oro, { prof: 'leaf', nb: 3, a: .55 }));
      S.push(mk(polar(Math.cos(a + .39) * r * .5, Math.sin(a + .39) * r * .5, a + .39, r * .38, -4, 5), 7, C.oro, { prof: 'leaf', nb: 0, a: .45 })); }
    const ring = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; ring.push([Math.cos(a) * r, Math.sin(a) * r]); }
    S.push(mk(ring, 4, C.oro, { prof: 'even', nb: 0, a: .4, rough: .5 }));
    S.push(mk(polar(-4, 0, 0, 8, 0, 3), 10, C.oro, { prof: 'leaf', nb: 0, a: .6 }));
    return sprite(S);
  });
}
function wallpaper(seed = 4) {   // a full-frame canvas of rosettes, drawn at low alpha over tints
  const cv = canvas(W, H), c = cv.getContext('2d'), R = rosetteSprite();
  withSeed(seed, () => { for (let r = 0; r < 12; r++) for (let q = 0; q < 6; q++) { const x = (q + (r % 2 ? .5 : 0)) * 230 - 40 + rnd(-6, 6), y = r * 190 - 40 + rnd(-6, 6); c.save(); c.translate(x, y); c.rotate(rnd(-.2, .2)); drawSpr(c, R, 0, 0); c.restore(); } });
  return cv;
}
// a full-frame tinted wash (flavour backgrounds), with a darker pooled edge
function tintSheet(col, seed) {
  const cv = canvas(W, H), c = cv.getContext('2d');
  withSeed(seed, () => { washPoly(c, ragRect(-40, -40, W + 40, H + 40, 60, 14), col, .9, 3, 10, seed);
    for (let i = 0; i < 26; i++) { const y = rnd(-50, H + 50); c.globalAlpha = 1; drawS(c, mk(qcurve(-60, y, W + 60, y + rnd(-60, 60), rnd(-40, 40), 16), rnd(90, 180), mixc(col, '#c9a06a', rnd(.05, .2)), { prof: 'even', nb: 9, a: .18 })); } });
  return cv;
}
