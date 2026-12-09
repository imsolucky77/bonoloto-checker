// Paper props and the original cast (Leva the yeast, Bacti the bacterium, the scoby "madre"). All drawn around (0, 0).
import { TAU, paper, strip, ptext, circ, ellp, rect, rrect, blob, move, scale, hash, clamp, FONT } from './paper.js';

export const C = {
  ink: '#2b2420', cream: '#f6ecd8', kraft: '#dcc39a', terra: '#c8643c', teal: '#3f8f8a', tea: '#c47a2c', teaDark: '#9a5418',
  water: '#cfe6ec', glass: '#e8f4f6', white: '#fdfaf3', leaf: '#5c7f2e', leafDark: '#3f5a1e', sugar: '#fffdf7', scoby: '#ead2a2', scobyDark: '#c9a66a',
  yeast: '#f4dc8e', bact: '#ec7a64', acid: '#f2e24a', grey: '#b9bcc1', greyDark: '#8b8f96', sky: '#f6e3b4', night: '#2f3b5e',
};
export const CANS = {
  baya:     { name: 'Baya', ing: 'ACAI, JENGIBRE Y PASIONARIA', base: '#c4bcec', blob: '#f1ec8c', band: '#ffffff' },
  clara:    { name: 'Clara', ing: 'LÚPULO, LIMÓN Y ACHICORIA', base: '#e2ec3c', blob: '#9ed27a', band: '#f0ec46' },
  sunny:    { name: 'Sunny', ing: 'PERA Y FLOR DE AZAHAR', base: '#b0e86e', blob: '#7fd6e6', band: '#c8f55a' },
  tropical: { name: 'Tropical', ing: 'ROOIBOS, MANGO E HIBISCUS', base: '#f46896', blob: '#f8a868', band: '#ff5aaa' },
};

// ---------- a can (w 190 x h 340, origin at the centre) ----------
export function can(ctx, key, o = {}) {
  const c = CANS[key], w = 190, h = 340, x = -w / 2, y = -h / 2, sd = hash(key.length * 17 + key.charCodeAt(0));
  paper(ctx, rrect(x, y + 8, w, h - 16, 26), c.base, { z: o.z ?? 1.4, seed: 11 });
  paper(ctx, blob(x + w * .7, y + h * .62, 70, sd * 9, .2), c.blob, { z: .15, seed: 12, a: .85 });
  paper(ctx, blob(x + w * .25, y + h * .3, 52, sd * 5, .25), c.blob, { z: .15, seed: 13, a: .7 });
  paper(ctx, rrect(x - 2, y, w + 4, 30, 12), C.grey, { z: .5, seed: 14 });                  // top rim
  paper(ctx, rect(x + 10, y + 2, w - 20, 9), C.greyDark, { z: 0, seed: 15, a: .6 });
  paper(ctx, rrect(x + 4, y + h - 26, w - 8, 26, 10), C.grey, { z: .5, seed: 16 });           // bottom rim
  paper(ctx, rect(x, y + 58, w, 22), '#1e1b19', { z: .3, seed: 17 });                       // black band
  ctx.save(); ctx.font = `700 9.5px "${FONT}"`; ctx.fillStyle = c.band; ctx.textAlign = 'center'; ctx.fillText(c.ing, 0, y + 73); ctx.restore();
  ptext(ctx, c.name, 0, y + 150, c.name.length > 6 ? 40 : 46, C.ink, { z: .3, w: 500 });
  ptext(ctx, 'kombucha', 0, y + 196, 36, C.ink, { z: .3, w: 450 });
  ptext(ctx, 'LŌV FERMENTS', 0, y + 268, 20, C.ink, { z: .2, w: 600, ls: 1 });
  ptext(ctx, 'TRANSFORMATIVE', 0, y + 290, 9, C.ink, { z: 0, w: 650 }); ptext(ctx, 'NATURE', 0, y + 301, 9, C.ink, { z: 0, w: 650 });
}

// ---------- the big glass jar (w 440 x h 600, origin at the bottom centre); fill(level 0..1, colour) ----------
export function jar(ctx, t, o = {}) {
  const w = o.w ?? 440, h = o.h ?? 600, x = -w / 2;
  const body = rrect(x, -h, w, h, 60), neck = rrect(-w * .36, -h - 52, w * .72, 70, 14);
  paper(ctx, body, C.glass, { z: 1.2, seed: 21, a: .5, texA: .5 });                          // back of the glass
  if (o.level > 0) {
    const top = -h * o.level * .9 - 14, wv = (k) => 6 * Math.sin(k * .02 + Math.floor(t * 12) * .9);
    const L = []; for (let k = 0; k <= 20; k++) L.push([x + 14 + (w - 28) * k / 20, top + wv(k * 20)]);
    paper(ctx, [...L, [x + w - 14, -40], [x + w - 60, -14], [x + 60, -14], [x + 14, -40]], o.col ?? C.tea, { z: .2, seed: 22, a: .92 });
  }
  if (o.inside) o.inside();
  paper(ctx, neck, C.glass, { z: .6, seed: 23, a: .55, texA: .5 });
  // front highlights: white paper slivers
  paper(ctx, rrect(x + 34, -h + 60, 26, h - 150, 13), C.white, { z: .2, seed: 24, a: .75 });
  paper(ctx, rrect(x + 76, -h + 80, 12, h * .35, 6), C.white, { z: .1, seed: 25, a: .6 });
  paper(ctx, rrect(x + w - 60, -h + 120, 14, h * .5, 7), C.white, { z: .1, seed: 26, a: .45 });
}

export function teapot(ctx) {
  paper(ctx, [[-150, -20], [-230, -95], [-215, -110], [-120, -60]], C.terra, { z: 1, seed: 31 });        // spout
  paper(ctx, blob(0, 0, 130, 2, .05), C.terra, { z: 1.4, seed: 32 });
  paper(ctx, rrect(-70, -150, 140, 40, 16), '#a84e2c', { z: .6, seed: 33 });
  paper(ctx, circ(0, -165, 22), '#a84e2c', { z: .6, seed: 34 });
  paper(ctx, circ(150, 0, 70), C.terra, { z: 1, seed: 35, holes: [circ(150, 0, 42)] });                   // handle
  paper(ctx, rect(-130, 20, 260, 24), C.cream, { z: .3, seed: 36 });
}
export function leaf(ctx, s = 1, seed = 1) {
  const P = []; for (let i = 0; i <= 16; i++) { const u = i / 16, a = u * Math.PI; P.push([Math.cos(a) * 34 * s, -Math.sin(a) * 15 * s * (1 - .2 * Math.cos(a * 2))]); }
  const Q = P.slice(1, -1).reverse().map(([x, y]) => [x, -y]);
  paper(ctx, [...P, ...Q], seed % 2 ? C.leaf : C.leafDark, { z: .7, seed: 40 + seed, cut: 1 });
  strip(ctx, [[-30 * s, 0], [30 * s, 0]], 2.5, '#8fb35a', { z: 0, edge: false });
}
export function sugar(ctx, s = 1, seed = 1, bites = 0) {
  const R = 46 * s, P = rrect(-R, -R, 2 * R, 2 * R, 8 * s), holes = [];
  const B = [[R * .9, -R * .8], [R * .95, R * .2], [-R * .1, -R * 1.0]];
  for (let i = 0; i < bites; i++) holes.push(circ(B[i][0], B[i][1], R * .55, 24));
  // bites: drawn by clipping the cube against circles (evenodd holes that cross the border read as bitten edges)
  ctx.save();
  if (holes.length) { ctx.beginPath(); ctx.rect(-4000, -4000, 8000, 8000); for (const h of holes) { ctx.moveTo(h[0][0], h[0][1]); for (const p of h) ctx.lineTo(p[0], p[1]); ctx.closePath(); } ctx.clip('evenodd'); }
  paper(ctx, P, C.sugar, { z: 1, seed: 50 + seed, texA: 1.2 });
  for (let i = 0; i < 7; i++) paper(ctx, circ((hash(seed, i) - .5) * R * 1.5, (hash(seed, i + 9) - .5) * R * 1.5, 3 * s, 8), '#e9e2d2', { z: 0, raw: true, edge: false, tex: false });
  ctx.restore();
}
export function bubble(ctx, r) { paper(ctx, circ(0, 0, r, 28), 'rgba(255,255,255,.9)', { z: .4, seed: 60 + (r | 0), holes: [circ(-r * .1, -r * .1, r * .62, 24)], cut: .6 }); }

// ---------- scoby ----------
export function scoby(ctx, t, o = {}) {
  const r = o.r ?? 200;
  paper(ctx, blob(0, 0, r, 4, .06, 64), C.scobyDark, { z: 1.2, seed: 70, sx: 1 });
  paper(ctx, blob(-r * .04, -r * .05, r * .9, 7, .07, 64), C.scoby, { z: .3, seed: 71 });
  for (let i = 0; i < 9; i++) { const a = hash(i, 3) * TAU, d = hash(i, 4) * r * .7; paper(ctx, blob(Math.cos(a) * d, Math.sin(a) * d, r * (.06 + hash(i, 5) * .07), i, .3, 18), '#f3e3be', { z: .15, seed: 72 + i, a: .8 }); }
  if (o.face) face(ctx, 0, r * .05, r * .5, t, { closed: true, cheeks: true, mood: o.mood });
}
// a face cut from black paper: two eyes and a mouth
export function face(ctx, x, y, s, t, o = {}) {
  const blink = !o.closed && (Math.floor(t * 12) % 41) === 0;
  for (const sx of [-1, 1]) {
    if (o.closed || blink) paper(ctx, ellp(x + sx * s * .32, y - s * .08, s * .13, s * .035, 18), C.ink, { z: .2, seed: 80 + sx });
    else if (o.mood === 'sour') paper(ctx, [[x + sx * s * .45, y - s * .2], [x + sx * s * .2, y - s * .08], [x + sx * s * .45, y + 0]].concat([[x + sx * s * .4, y - .06 * s]]), C.ink, { z: .2, seed: 82 + sx });
    else { paper(ctx, ellp(x + sx * s * .32, y - s * .1, s * .1, s * .14, 20), C.ink, { z: .2, seed: 84 + sx }); paper(ctx, circ(x + sx * s * .32 + s * .03, y - s * .16, s * .035, 10), C.white, { z: 0, seed: 86 + sx, raw: true, edge: false }); }
  }
  if (o.cheeks) for (const sx of [-1, 1]) paper(ctx, ellp(x + sx * s * .55, y + s * .12, s * .12, s * .07, 16), 'rgba(236,122,100,.75)', { z: 0, seed: 88 + sx, edge: false });
  const m = o.mouth ?? (o.mood === 'sour' ? 'sour' : 'smile');
  if (m === 'smile') { const P = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * (.15 + .7 * i / 12); P.push([x + Math.cos(a) * s * .26, y + s * .1 + Math.sin(a) * s * .2]); } for (let i = 12; i >= 0; i--) { const a = Math.PI * (.15 + .7 * i / 12); P.push([x + Math.cos(a) * s * .26, y + s * .1 + Math.sin(a) * s * .12]); } paper(ctx, P, C.ink, { z: .2, seed: 90 }); }
  else if (m === 'open') paper(ctx, ellp(x, y + s * .25, s * .16, s * (.08 + .1 * o.open), 20), '#5a1e16', { z: .2, seed: 91 });
  else if (m === 'sour') { const P = []; for (let i = 0; i <= 8; i++) P.push([x - s * .25 + i * s * .0625, y + s * .25 + (i % 2 ? -1 : 1) * s * .045]); strip(ctx, P, s * .05, C.ink, { z: .2 }); }
}
export function yeast(ctx, t, o = {}) {           // Leva: round body + a bud, little arms
  const s = o.s ?? 1, k = Math.floor(t * 12);
  paper(ctx, circ(130 * s, -105 * s, 62 * s, 36), '#eed079', { z: 1, seed: 101 });                       // bud
  paper(ctx, blob(0, 0, 150 * s, 1, .04), C.yeast, { z: 1.4, seed: 102 });
  for (let i = 0; i < 6; i++) paper(ctx, circ((hash(i, 1) - .5) * 200 * s, (hash(i, 2) - .5) * 200 * s, 9 * s, 12), '#e3c463', { z: 0, seed: 103 + i, edge: false });
  for (const sx of [-1, 1]) { const sw = Math.sin(k * .9 + sx) * .25; strip(ctx, [[sx * 140 * s, 30 * s], [sx * 190 * s, (10 + 30 * sw) * s], [sx * 215 * s, (-20 + 40 * sw) * s]], 16 * s, '#e3c463', { z: .8 }); }
  face(ctx, 0, 0, 150 * s, t, { cheeks: true, mouth: o.mouth, open: o.open });
}
export function bact(ctx, t, o = {}) {            // Bacti: a rod with little flagella
  const s = o.s ?? 1, k = Math.floor(t * 12);
  for (let j = 0; j < 4; j++) { const P = []; for (let i = 0; i <= 10; i++) P.push([-200 * s - i * 12 * s, (j - 1.5) * 34 * s + Math.sin(i * .9 + k * .8 + j) * 10 * s]); strip(ctx, P, 6 * s, '#d65a44', { z: .5 }); }
  paper(ctx, rrect(-210 * s, -95 * s, 420 * s, 190 * s, 95 * s), C.bact, { z: 1.4, seed: 111 });
  paper(ctx, rrect(-170 * s, -70 * s, 300 * s, 40 * s, 20 * s), '#f4a08c', { z: .1, seed: 112, a: .8 });
  for (const sx of [-1, 1]) { const sw = Math.sin(k * .8 + sx * 2) * .3; strip(ctx, [[sx * 60 * s, 80 * s], [sx * 80 * s, 140 * s], [sx * (95 + 30 * sw) * s, 170 * s]], 15 * s, '#d65a44', { z: .8 }); }
  face(ctx, 30 * s, -5 * s, 150 * s, t, { cheeks: !o.mood, mood: o.mood });
}
export function acid(ctx, s = 1, seed = 1) {      // a lemon-yellow drop with a sour little face
  const P = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU; const r = 40 * s * (1 - .55 * Math.max(0, -Math.sin(a)) ** 3); P.push([Math.cos(a) * r * .8, Math.sin(a) * r * (Math.sin(a) < 0 ? 1.45 : 1)]); }
  paper(ctx, P, C.acid, { z: 1, seed: 120 + seed });
  for (const sx of [-1, 1]) strip(ctx, [[sx * 8 * s, -2 * s], [sx * 18 * s, 2 * s]], 3.5 * s, C.ink, { z: 0, edge: false });
  strip(ctx, [[-9 * s, 16 * s], [-3 * s, 12 * s], [3 * s, 16 * s], [9 * s, 12 * s]], 3.5 * s, C.ink, { z: 0, edge: false });
}
// ---------- ingredients ----------
export const ING = {
  acai: (ctx) => { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; paper(ctx, circ(Math.cos(a) * 30 * (i ? 1 : 0), Math.sin(a) * 30 * (i ? 1 : 0), 22, 20), i % 2 ? '#4a1f5c' : '#5e2a74', { z: .8, seed: 200 + i }); } strip(ctx, [[0, -40], [10, -70]], 6, C.leafDark, { z: .5 }); },
  jengibre: (ctx) => { paper(ctx, [[-70, 10], [-40, -20], [-10, -12], [10, -45], [35, -30], [30, -5], [65, 0], [70, 25], [30, 30], [-20, 35], [-60, 32]], '#d9b06a', { z: 1, seed: 210 }); for (const [x, y] of [[-30, 10], [20, 5], [45, 15]]) strip(ctx, [[x, y - 12], [x + 3, y + 12]], 3, '#b48a46', { z: 0, edge: false }); },
  lupulo: (ctx) => { for (let r = 0; r < 5; r++) for (let c = -1; c <= 1; c++) { if (r === 0 && c) continue; const y = -50 + r * 24, x = c * 22 * (1 - r * .1); paper(ctx, ellp(x, y, 22, 18, 20), r % 2 ? '#8fbf4e' : '#a6cf5e', { z: .7, seed: 220 + r * 3 + c }); } strip(ctx, [[0, -70], [8, -95]], 6, C.leafDark, { z: .5 }); },
  limon: (ctx) => { paper(ctx, ellp(-10, 0, 62, 44, 40), '#f6e04a', { z: 1, seed: 230 }); paper(ctx, circ(45, 25, 38, 32), '#fbf3b0', { z: 1.2, seed: 231 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; paper(ctx, [[45, 25], [45 + Math.cos(a) * 30, 25 + Math.sin(a) * 30], [45 + Math.cos(a + .8) * 30, 25 + Math.sin(a + .8) * 30]], '#f6e04a', { z: 0, seed: 232 + i, edge: false }); } },
  pera: (ctx) => { const P = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, y = Math.sin(a), r = y > 0 ? 55 : 55 - 25 * (-y) ** 1.5; P.push([Math.cos(a) * r, y * 70 + (y < 0 ? y * 10 : 0)]); } paper(ctx, P, '#b8d860', { z: 1, seed: 240 }); strip(ctx, [[0, -78], [6, -100]], 6, '#6b4a2a', { z: .5 }); paper(ctx, ellp(22, -96, 18, 8, 16, -.4), C.leaf, { z: .5, seed: 241 }); },
  azahar: (ctx) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; paper(ctx, ellp(Math.cos(a) * 34, Math.sin(a) * 34, 30, 18, 24, a), C.white, { z: .8, seed: 250 + i }); } paper(ctx, circ(0, 0, 16, 18), '#f2d24a', { z: .9, seed: 256 }); },
  rooibos: (ctx) => { for (let i = 0; i < 9; i++) { const a = -1.2 + i * .3; strip(ctx, [[0, 40], [Math.sin(a) * 70, 40 - Math.cos(a) * 80]], 8, i % 2 ? '#a5432a' : '#8a3420', { z: .7 }); } },
  mango: (ctx) => { paper(ctx, blob(0, 0, 62, 3, .1), '#f29a2e', { z: 1, seed: 260 }); paper(ctx, blob(-14, -10, 34, 5, .2), '#f6c14a', { z: .2, seed: 261, a: .8 }); paper(ctx, ellp(30, -62, 22, 10, 16, -.5), C.leaf, { z: .6, seed: 262 }); },
};
export function qmark(ctx, s = 1, col = C.terra) { ptext(ctx, '?', 0, 0, 150 * s, col, { z: 1.2, w: 700 }); }
export function sun(ctx, t) { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.floor(t * 12) * .03; paper(ctx, [[Math.cos(a - .12) * 70, Math.sin(a - .12) * 70], [Math.cos(a) * 110, Math.sin(a) * 110], [Math.cos(a + .12) * 70, Math.sin(a + .12) * 70]], '#f2b53a', { z: .8, seed: 300 + i }); } paper(ctx, circ(0, 0, 72), '#f6c84a', { z: 1, seed: 311 }); }
export function moon(ctx) {
  ctx.save(); ctx.beginPath(); ctx.rect(-4000, -4000, 8000, 8000); ctx.moveTo(34 + 62, -22); ctx.arc(34, -22, 62, 0, TAU); ctx.clip('evenodd');
  paper(ctx, circ(0, 0, 70), '#f3edd8', { z: 1, seed: 320 }); ctx.restore();
}
