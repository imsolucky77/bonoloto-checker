// "Te lo explico en un minuto" — la kombucha LŌV, en papel recortado. 1080x1920, español.
import { TAU, clamp, lerp, eio, eo, back, step, hash, ramp, paper, strip, ptext, grp, circ, ellp, rect, rrect, blob, initPaper, FONT } from './paper.js';
import { C, CANS, can, jar, teapot, leaf, sugar, bubble, scoby, face, yeast, bact, acid, ING, qmark, sun, moon } from './props.js';

const q = new URLSearchParams(location.search);
await Promise.all([document.fonts.load(`650 48px "${FONT}"`), document.fonts.load(`450 48px "${FONT}"`)]);
const DURS = await (await fetch('voices/dur.json')).json();
const W = 1080, H = 1920;

// ---------------- narration ----------------
const PLAN = [['L1', .7], ['L2', 1.0], ['L3', 1.0], ['L4', .45], ['L5', 1.0], ['L6', .8], ['L7', .9], ['L8', .8], ['L9', 1.0], ['L10', .45], ['L11', .4], ['L12', 1.0], ['L13', .55]];
const V = {}; { let t = 0; for (const [id, gap] of PLAN) { t += gap; V[id] = { t0: +t.toFixed(3), t1: +(t + DURS[id]).toFixed(3) }; t += DURS[id]; } }
const SUB = {
  L1: 'Te lo explico en un minuto: ¿qué hay dentro de una kombucha LŌV?',
  L2: 'Primero, té de verdad. Se prepara una infusión, y se le añade un poco de azúcar.',
  L3: 'Luego entra el scoby: un disco vivo, lleno de levaduras y bacterias.',
  L4: 'Le llaman «la madre», porque de ella nace cada nueva kombucha.',
  L5: 'Las levaduras se comen el azúcar y sueltan gas. De ahí salen las burbujas.',
  L6: 'Las bacterias transforman el resto en ácidos orgánicos. Por eso tiene ese toque ácido.',
  L7: 'Todo esto pasa despacio. Durante días, sin prisa.',
  L8: 'Al final, buena parte del azúcar se ha quedado por el camino.',
  L9: 'Después llegan las plantas y las frutas.',
  L10: 'Açaí y jengibre en Baya. Lúpulo y limón en Clara.',
  L11: 'Pera y azahar en Sunny. Rooibos y mango en Tropical.',
  L12: 'Burbujas de la fermentación, sabor de las plantas.',
  L13: 'Eso es una kombucha LŌV. LŌV Ferments.',
};
export const DUR = +(V.L13.t1 + 2.3).toFixed(2);
const CHUNKS = [];
PLAN.forEach(([id], k) => {
  const rows = []; let cur = '';
  for (const w of SUB[id].split(' ')) { if (cur && (cur + ' ' + w).length > 34) { rows.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
  if (cur) rows.push(cur);
  const cards = []; for (let i = 0; i < rows.length; i += 2) cards.push(rows.slice(i, i + 2));
  if (cards.length > 1 && cards.at(-1).join(' ').length < 18) { const last = cards.pop(); cards.at(-1).push(...last); }
  const v = V[id], next = k + 1 < PLAN.length ? V[PLAN[k + 1][0]].t0 : v.t1 + 1.6, end = Math.min(next - .05, v.t1 + .9), n = cards.reduce((a, c) => a + c.join(' ').length, 0);
  let t = v.t0 - .1; cards.forEach((c, i) => { const d = (v.t1 - v.t0 + .1) * c.join(' ').length / n; CHUNKS.push({ rows: c, t0: t, t1: i === cards.length - 1 ? end : t + d }); t += d; });
});

// ---------------- events (sound) ----------------
const EVX = []; const ev = (t, type, o = {}) => EVX.push({ t: +t.toFixed(3), type, ...o });

// ---------------- scenes ----------------
const SC = [];
const scene = (t0, bg, draw) => SC.push({ t0, bg, draw });
const pop = (t, a, d = .35) => back(clamp((step(t) - a) / d));     // stop-motion pop-in
const sl = (t, a, d = .5) => eio(clamp((step(t) - a) / d));

// 1 · Hook
const T1 = 0;
scene(T1, C.cream, (ctx, t) => {
  const k = pop(t, .25, .5);
  grp(ctx, t, 1, 540, 560, -.03, 1, () => {
    paper(ctx, rect(-430 * k, -95, 860 * k, 190), C.terra, { z: 1.4, seed: 401 });
    if (k > .6) { ptext(ctx, 'TE LO EXPLICO', 0, -14, 76, C.cream, { z: .6, w: 700, ls: 2 }); ptext(ctx, 'EN UN MINUTO', 0, 66, 76, C.cream, { z: .6, w: 700, ls: 2 }); }
  });
  const kc = pop(t, .8, .45);
  grp(ctx, t, 2, 540, lerp(1700, 1050, kc), .04 * Math.sin(step(t) * 3), 1.25, () => can(ctx, 'tropical'));
  [[250, 900, -.3, 1.6], [830, 860, .25, 1.9], [880, 1180, .15, 2.2], [210, 1230, -.2, 2.5]].forEach(([x, y, r, a], i) => {
    const kk = pop(t, V.L1.t0 + a, .3); if (kk > 0) grp(ctx, t, 10 + i, x, y, r + .1 * Math.sin(step(t) * 4 + i), kk * (i % 2 ? .8 : 1), () => qmark(ctx, 1, i % 2 ? C.teal : C.terra));
  });
});
ev(.25, 'paper'); ev(.8, 'paper'); ev(1.05, 'thud'); [1.6, 1.9, 2.2, 2.5].forEach(a => ev(V.L1.t0 + a, 'pop'));

// 2 · Tea + sugar
const T2 = V.L2.t0 - .55;
scene(T2, '#cfe3dc', (ctx, t) => {
  const lt = t - T2, pourA = .9, pourB = 3.0;
  const lvl = .15 + .5 * eio(clamp((step(t) - T2 - pourA) / (pourB - pourA)));
  const tint = clamp((step(t) - T2 - 1.2) / 2.2);
  const col = `rgb(${lerp(207, 196, tint) | 0},${lerp(230, 122, tint) | 0},${lerp(236, 44, tint) | 0})`;
  grp(ctx, t, 20, 540, 1360, 0, 1, () => jar(ctx, t, { level: lvl, col, inside: () => {
    for (let i = 0; i < 7; i++) { const a = T2 + 1.0 + i * .18, u = clamp((step(t) - a) / 1.6); if (u <= 0) continue;
      grp(ctx, t, 30 + i, -150 + i * 50 + Math.sin(u * 6 + i) * 30, lerp(-640, -60 - (i % 3) * 30, eo(u)), u * 3 + i, 1, () => leaf(ctx, 1, i)); }
    for (let i = 0; i < 3; i++) { const a = V.L2.t0 + 3.0 + i * .22, u = clamp((step(t) - a) / .5); if (u <= 0) continue;
      grp(ctx, t, 40 + i, -90 + i * 90, lerp(-800, -70 - i * 20, u * u), (1 - u) * 1.4 + i * .2, 1, () => sugar(ctx, 1, i)); }
  } }));
  const tp = sl(t, T2 + .2, .5), tilt = sl(t, T2 + .7, .4) * (1 - sl(t, T2 + pourB, .4));
  const tx = lerp(-250, 290, tp), ty = 540, ang = tilt * .55;
  if (tilt > .5) { const lx = 230 * .9, ly = -105 * .9, sx = tx + lx * Math.cos(ang) - ly * Math.sin(ang), sy = ty + lx * Math.sin(ang) + ly * Math.cos(ang); const P = [];
    for (let i = 0; i <= 10; i++) { const u = i / 10; P.push([sx + 10 + u * 30 + Math.sin(i + step(t) * 20) * 3, sy + u * (800 - sy)]); } strip(ctx, P, u => 22 - 8 * u, C.tea, { z: .8 }); }
  grp(ctx, t, 21, tx, ty, ang, .9, () => { ctx.scale(-1, 1); teapot(ctx); });
});
ev(T2 + .2, 'paper'); ev(T2 + .9, 'pour', { d: 2.1 }); for (let i = 0; i < 3; i++) ev(V.L2.t0 + 3.5 + i * .22, 'plop');

// 3 · Scoby (L3) + madre (L4)
const T3 = V.L3.t0 - .55;
scene(T3, C.kraft, (ctx, t) => {
  const zoom = sl(t, V.L3.t0 + 1.7, .6);
  // the jar, receding as we zoom into the scoby
  if (zoom < 1) grp(ctx, t, 50, 540, 1360 + zoom * 500, 0, 1 + zoom * .6, () => jar(ctx, t, { level: .65, col: C.tea, inside: () => {
    const u = sl(t, T3 + .4, .9); grp(ctx, t, 51, 0, lerp(-900, -330, u), .1 * Math.sin(step(t) * 5) * (1 - u), 1, () => { ctx.scale(1, .35); scoby(ctx, t, { r: 190 }); });
  } }));
  if (zoom > 0) {
    ctx.save(); ctx.globalAlpha = zoom;
    const madre = V.L4.t0;
    grp(ctx, t, 52, 540, 880, 0, lerp(.6, 1, zoom), () => scoby(ctx, t, { r: 330, face: step(t) > madre + .2 }));
    const bugs = [[-210, -120, 'y'], [170, -180, 'b'], [-120, 150, 'b'], [220, 120, 'y'], [20, -250, 'y'], [-260, 40, 'b'], [90, 230, 'y'], [260, -40, 'b']];
    bugs.forEach(([x, y, k], i) => { const kk = pop(t, V.L3.t0 + 2.3 + i * .12, .3) * (1 - sl(t, madre + .1, .3)); if (kk > 0) grp(ctx, t, 60 + i, 540 + x, 880 + y, Math.sin(step(t) * 3 + i) * .2, kk * .28, () => k === 'y' ? yeast(ctx, t) : bact(ctx, t, { s: .7 })); });
    const km = pop(t, madre + .3, .4);
    if (km > 0) grp(ctx, t, 70, 540, 470, -.04, km, () => { paper(ctx, rrect(-200, -60, 400, 120, 20), C.cream, { z: 1.2, seed: 501 }); ptext(ctx, 'la madre', 0, 22, 66, C.terra, { z: .3, w: 700 }); });
    const kb = sl(t, madre + 1.6, .8);
    if (kb > 0) grp(ctx, t, 71, lerp(700, 850, kb), lerp(1000, 1250, kb), kb * .5, .35, () => scoby(ctx, t, { r: 330, face: true }));
    ctx.restore();
  }
});
ev(T3 + .4, 'slide'); ev(T3 + 1.3, 'plop'); for (let i = 0; i < 8; i++) ev(V.L3.t0 + 2.3 + i * .12, 'pop', { g: .5 }); ev(V.L4.t0 + .3, 'paper'); ev(V.L4.t0 + 1.6, 'boing');

// 4 · Yeast eats sugar, makes bubbles
const T4 = V.L5.t0 - .55;
const BITES = [V.L5.t0 + .9, V.L5.t0 + 1.3, V.L5.t0 + 1.7];
scene(T4, '#f3dca0', (ctx, t) => {
  const st = step(t), bites = BITES.filter(b => st >= b).length, chew = BITES.some(b => st >= b && st < b + .35);
  const ky = pop(t, T4 + .2, .45);
  grp(ctx, t, 80, 380, 980, Math.sin(st * 4) * .04, ky * 1.05, () => yeast(ctx, t, { mouth: chew ? 'open' : 'smile', open: chew ? .6 + .4 * Math.sin(st * 30) : 0 }));
  const kc = pop(t, T4 + .5, .4);
  if (bites < 3 || st < BITES[2] + .5) grp(ctx, t, 81, 800, 1060, .12, kc * 1.6, () => sugar(ctx, 1, 7, bites));
  for (let i = 0; i < 3 * bites; i++) grp(ctx, t, 82 + i, 690 + hash(i, 1) * 150, 1210 + hash(i, 2) * 40, hash(i, 3) * 3, 1, () => paper(ctx, rrect(-9, -9, 18, 18, 3), C.sugar, { z: .5, seed: 600 + i }));
  // gas → bubbles rising from Leva
  const gas = V.L5.t0 + 2.3;
  for (let i = 0; i < 18; i++) { const a = gas + i * .14; if (st < a) continue; const u = ((st - a) * .45) % 1;
    grp(ctx, t, 90 + i, 380 + Math.sin(i * 2.3) * 160 + Math.sin(u * 8 + i) * 20, lerp(780, 300, u), 0, 1, () => bubble(ctx, 14 + (i % 4) * 9)); }
  const kl = pop(t, gas + .3, .35);
  if (kl > 0) grp(ctx, t, 110, 790, 520, .05, kl, () => { paper(ctx, rrect(-190, -55, 380, 110, 20), C.cream, { z: 1.2, seed: 610 }); ptext(ctx, 'burbujas', 0, 22, 62, C.teal, { z: .3, w: 700 }); });
});
ev(T4 + .2, 'paper'); ev(T4 + .5, 'paper'); BITES.forEach(b => ev(b, 'bite')); for (let i = 0; i < 12; i++) ev(V.L5.t0 + 2.3 + i * .16, 'bubble'); ev(V.L5.t0 + 2.6, 'pop');

// 5 · Bacteria → acids
const T5 = V.L6.t0 - .55;
scene(T5, '#f2c9b8', (ctx, t) => {
  const st = step(t), sour = st > V.L6.t0 + 3.4;
  grp(ctx, t, 120, lerp(-300, 480, sl(t, T5 + .1, .6)), 930, Math.sin(st * 3) * .03, .95, () => bact(ctx, t, { mood: sour ? 'sour' : null }));
  for (let i = 0; i < 6; i++) { const a = V.L6.t0 + .7 + i * .12, u = clamp((st - a) / .6); if (u <= 0 || u >= 1) continue; grp(ctx, t, 130 + i, lerp(900 + hash(i) * 120, 560, eio(u)), lerp(700 + i * 60, 930, eio(u)), u * 4, 1, () => paper(ctx, rrect(-12, -12, 24, 24, 4), C.sugar, { z: .6, seed: 700 + i })); }
  for (let i = 0; i < 5; i++) { const kk = pop(t, V.L6.t0 + 1.6 + i * .2, .35); if (kk <= 0) continue;
    const a = -1.2 + i * .6; grp(ctx, t, 140 + i, 520 + Math.cos(a) * 330, 930 + Math.sin(a) * 330 - 60, Math.sin(st * 4 + i) * .2, kk * 1.2, () => acid(ctx, 1, i)); }
  const kl = pop(t, V.L6.t0 + 2.2, .35);
  if (kl > 0) grp(ctx, t, 150, 540, 1300, -.03, kl, () => { paper(ctx, rrect(-300, -55, 600, 110, 20), C.cream, { z: 1.2, seed: 710 }); ptext(ctx, 'ácidos orgánicos', 0, 20, 58, C.terra, { z: .3, w: 700 }); });
  if (sour) for (let i = 0; i < 3; i++) { const kk = pop(t, V.L6.t0 + 3.4 + i * .08, .25); grp(ctx, t, 160 + i, 300 + i * 60, 690 - i * 20, -.5 + i * .4, kk, () => strip(ctx, [[0, 0], [10, -20], [-6, -36], [6, -56]], 8, C.ink, { z: .5 })); }
});
ev(T5 + .1, 'slide'); for (let i = 0; i < 5; i++) ev(V.L6.t0 + 1.6 + i * .2, 'pop'); ev(V.L6.t0 + 2.2, 'paper'); ev(V.L6.t0 + 3.4, 'sour');

// 6 · Days go by
const T6 = V.L7.t0 - .55;
scene(T6, C.sky, (ctx, t) => {
  const st = step(t), lt = st - T6, cyc = Math.max(0, lt - .5) / .9, night = (Math.floor(cyc) % 2) === 1 && lt > .5 && st < V.L7.t1 + .2;
  if (night) paper(ctx, rect(-20, -20, W + 40, H + 40), C.night, { z: 0, seed: 800, raw: true, tex: true, edge: false });
  const u = cyc % 1, a = Math.PI * (1 - u);
  if (lt > .5 && st < V.L7.t1 + .2) grp(ctx, t, 801, 540 + Math.cos(a) * 380, 760 - Math.sin(a) * 330, 0, .9, () => night ? moon(ctx) : sun(ctx, t));
  grp(ctx, t, 802, 540, 1380, 0, .75, () => jar(ctx, t, { level: .68, col: C.tea, inside: () => {
    grp(ctx, t, 803, 0, -330 * .75 / .75 - 70, 0, 1, () => { ctx.scale(1, .3); scoby(ctx, t, { r: 190 }); });
    for (let i = 0; i < 8; i++) { const v = ((st * .5 + i / 8) % 1); grp(ctx, t, 804 + i, -140 + i * 40, lerp(-40, -360, v), 0, 1, () => bubble(ctx, 9 + (i % 3) * 5)); }
  } }));
  const day = Math.min(7, 1 + Math.floor(cyc / 2));
  grp(ctx, t, 820, 830, 640, .06, 1, () => {
    paper(ctx, rrect(-110, -110, 220, 230, 18), C.white, { z: 1.3, seed: 821 }); paper(ctx, rrect(-110, -110, 220, 60, 18), C.terra, { z: .2, seed: 822 });
    ptext(ctx, 'DÍA', 0, -66, 36, C.white, { z: 0, w: 700 }); ptext(ctx, String(day), 0, 80, 120, C.ink, { z: .3, w: 700 });
  });
});
ev(T6 + .1, 'slide'); for (let d = 1; d < 7; d++) ev(T6 + .5 + d * 1.8 - 1.8 + .9 * 2 - .9, 'page');

// 7 · Before / after sugar
const T7 = V.L8.t0 - .55;
scene(T7, C.cream, (ctx, t) => {
  const st = step(t);
  [['antes', 290, 6, 0], ['después', 790, 2, 1]].forEach(([lab, x, n, j]) => {
    const kk = pop(t, T7 + .2 + j * .5, .4);
    grp(ctx, t, 900 + j, x, 1170, 0, kk * .62, () => jar(ctx, t, { level: .7, col: C.tea, inside: () => {
      for (let i = 0; i < n; i++) grp(ctx, t, 910 + i + j * 10, -110 + (i % 3) * 110, -80 - Math.floor(i / 3) * 95, (i - 2) * .15, 1, () => sugar(ctx, 1, i + j * 5));
    } }));
    if (kk > .5) grp(ctx, t, 920 + j, x, 1250, -.03 * (j ? -1 : 1), 1, () => { paper(ctx, rrect(-150, -48, 300, 96, 20), j ? C.teal : C.terra, { z: 1, seed: 930 + j }); ptext(ctx, lab, 0, 18, 52, C.cream, { z: .3, w: 700 }); });
  });
  const ka = pop(t, V.L8.t0 + 1.3, .35);
  if (ka > 0) grp(ctx, t, 940, 540, 560, 0, ka, () => { paper(ctx, rrect(-230, -60, 460, 120, 24), C.white, { z: 1.2, seed: 941 }); ptext(ctx, 'azúcar  ↓', 0, 24, 70, C.terra, { z: .3, w: 700 }); });
});
ev(T7 + .2, 'paper'); ev(T7 + .7, 'paper'); ev(V.L8.t0 + 1.3, 'ding');

// 8 · Plants & fruit: the four cans
const T8 = V.L9.t0 - .55;
const SLOT = { baya: [290, 700], clara: [790, 700], sunny: [290, 1160], tropical: [790, 1160] };
const INGT = { baya: [['acai', V.L10.t0 + .05, -150, -90], ['jengibre', V.L10.t0 + .65, 150, 110]], clara: [['lupulo', V.L10.t0 + 1.55, 150, -90], ['limon', V.L10.t0 + 2.1, -150, 110]],
  sunny: [['pera', V.L11.t0 + .05, -150, -80], ['azahar', V.L11.t0 + .7, 150, 110]], tropical: [['rooibos', V.L11.t0 + 1.5, 150, -90], ['mango', V.L11.t0 + 2.15, -150, 110]] };
scene(T8, '#e3d6f0', (ctx, t) => {
  const st = step(t);
  Object.entries(SLOT).forEach(([k, [x, y]], i) => {
    const kk = pop(t, T8 + .3 + i * .25, .45), hit = Math.max(...INGT[k].map(([, a]) => st >= a && st < a + .4 ? 1 - (st - a) / .4 : 0));
    grp(ctx, t, 1000 + i, x, lerp(y + 900, y, kk), hit * .08 * Math.sin(st * 40), .95, () => can(ctx, k));
    INGT[k].forEach(([ing, a, dx, dy], j) => { const ki = pop(t, a, .35); if (ki > 0) grp(ctx, t, 1010 + i * 2 + j, x + dx, y + dy, Math.sin(st * 3 + j) * .1, ki * .95, () => ING[ing](ctx)); });
  });
  const kl = pop(t, V.L9.t0 + .9, .4) * (1 - sl(t, V.L10.t0 - .2, .3));
  if (kl > 0) grp(ctx, t, 1030, 540, 930, -.03, kl, () => { paper(ctx, rrect(-280, -60, 560, 120, 24), C.white, { z: 1.4, seed: 1031 }); ptext(ctx, 'plantas y frutas', 0, 22, 60, C.leafDark, { z: .3, w: 700 }); });
});
for (let i = 0; i < 4; i++) ev(T8 + .3 + i * .25, 'paper'); Object.values(INGT).flat().forEach(([, a]) => ev(a, 'pop'));

// 9 · Close
const T9 = V.L12.t0 - .55;
scene(T9, C.cream, (ctx, t) => {
  const st = step(t);
  grp(ctx, t, 1100, 540, 1120, 0, .6, () => jar(ctx, t, { level: .7, col: C.tea, inside: () => grp(ctx, t, 1101, 0, -400, 0, 1, () => { ctx.scale(1, .3); scoby(ctx, t, { r: 190 }); }) }));
  ['baya', 'clara', 'sunny', 'tropical'].forEach((k, i) => {
    const kk = pop(t, T9 + .2 + i * .15, .4);
    grp(ctx, t, 1110 + i, 165 + i * 250, lerp(2100, 1230, kk), (i - 1.5) * .03, .78, () => can(ctx, k));
    for (let b = 0; b < 4; b++) { const v = ((st * .4 + b / 4 + i * .13) % 1); if (st > V.L12.t0) grp(ctx, t, 1120 + i * 4 + b, 165 + i * 250 + Math.sin(v * 7 + b) * 30, lerp(1080, 760, v), 0, 1, () => bubble(ctx, 8 + (b % 3) * 4)); }
  });
  const kt = pop(t, V.L13.t0 + .3, .45);
  if (kt > 0) grp(ctx, t, 1140, 540, 520, -.02, kt, () => {
    paper(ctx, rrect(-420, -110, 840, 230, 30), C.terra, { z: 1.6, seed: 1141 });
    ptext(ctx, 'LŌV FERMENTS', 0, 10, 100, C.cream, { z: .6, w: 700, ls: 2 }); ptext(ctx, 'Transformative nature', 0, 84, 46, C.cream, { z: .4, w: 450 });
  });
});
for (let i = 0; i < 4; i++) ev(T9 + .2 + i * .15, 'paper'); ev(V.L13.t0 + .3, 'ding');

SC.forEach((s, i) => { s.t1 = i + 1 < SC.length ? SC[i + 1].t0 : DUR + 1; });
for (const s of SC.slice(1)) ev(s.t0, 'whoosh');

// ---------------- render ----------------
const cvs = document.getElementById('c'), ctx = cvs.getContext('2d');
initPaper(ctx);
let BOXES = [];
function sheet(s, t) {               // each scene is a new sheet of coloured paper sliding in from the right
  ctx.save(); paper(ctx, rect(-30, -30, W + 60, H + 60), s.bg, { z: 0, seed: 5, raw: true, edge: false, texA: 1 }); s.draw(ctx, t); ctx.restore();
}
function header(t) {
  const k = pop(t, 3.6, .4); if (k <= 0) return;
  grp(ctx, t, 2000, 330, 330, -.02, k, () => { paper(ctx, rrect(-250, -40, 500, 80, 16), C.ink, { z: 1, seed: 2001 }); ptext(ctx, 'TE LO EXPLICO EN UN MINUTO', 0, 13, 32, C.cream, { z: 0, w: 700, ls: 1 }); });
  grp(ctx, t, 2002, 900, 352, 0, k * .9, () => {        // paper stopwatch: the hand ticks once per second through the minute
    paper(ctx, rrect(-16, -98, 32, 26, 6), C.ink, { z: .8, seed: 2003 });
    paper(ctx, circ(0, 0, 76), C.white, { z: 1.3, seed: 2004 }); paper(ctx, circ(0, 0, 76), C.terra, { z: 0, seed: 2005, holes: [circ(0, 0, 64)] });
    const a = Math.floor(t) / 60 * TAU; ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 60, -Math.PI / 2, -Math.PI / 2 + a); ctx.closePath(); ctx.fillStyle = 'rgba(200,100,60,.28)'; ctx.fill(); ctx.restore();
    ctx.save(); ctx.rotate(a); strip(ctx, [[0, 8], [0, -56]], 7, C.ink, { z: .6 }); ctx.restore(); paper(ctx, circ(0, 0, 9, 16), C.ink, { z: .6, seed: 2006 });
  });
}
function subtitles(t) {
  const c = CHUNKS.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  ctx.save(); ctx.font = `600 48px "${FONT}"`; ctx.textAlign = 'center';
  const w = Math.max(...c.rows.map(r => ctx.measureText(r).width)), lh = 62, y0 = 1500 - (c.rows.length - 1) * lh;
  paper(ctx, rrect(540 - w / 2 - 34, y0 - 56, w + 68, 84 + (c.rows.length - 1) * lh, 14), C.white, { z: 1.2, seed: 3000 + Math.round(c.t0 * 10), texA: .6 });
  ctx.fillStyle = C.ink; c.rows.forEach((r, i) => ctx.fillText(r, 540, y0 + i * lh)); ctx.restore();
  BOXES.push({ id: 'sub@' + c.t0.toFixed(2), text: c.rows.join(' '), x0: 540 - w / 2, y0: y0 - 40, x1: 540 + w / 2, y1: y0 + (c.rows.length - 1) * lh + 12 });
}
function render(t) {
  BOXES = []; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  const i = SC.findLastIndex(s => t >= s.t0), s = SC[Math.max(0, i)];
  const u = i > 0 ? eio(clamp((step(t) - s.t0) / .5)) : 1;
  if (u < 1) sheet(SC[i - 1], t);
  ctx.save(); ctx.translate((1 - u) * (W + 40), 0);
  if (u < 1) { ctx.save(); ctx.shadowColor = 'rgba(40,25,10,.45)'; ctx.shadowBlur = 40; ctx.shadowOffsetX = -14; ctx.fillStyle = s.bg; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  sheet(s, t); ctx.restore();
  header(t);
  if (!q.has('nosub')) subtitles(t);
}

// ---------------- export ----------------
const EV = [...EVX]; for (const [id] of PLAN) EV.push({ t: V[id].t0, type: 'vo', id });
window.V = V; window.DUR = DUR; window.EV = EV; window.render = render;
window.TEXTS = t => { render(t); return BOXES.slice(); };
window.READY = true;
