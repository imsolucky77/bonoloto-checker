// The cast, drawn as monigotes. Every function adds strokes/fills to a Board at the board's current time.
// tf(x, y) maps the character's local coordinates (head centre = 0,0; unit = pixels at scale 1) to the page.
import { INK, COL, ell, ln, bz, box, rr, TAU, lerp } from './draw.js';
export const place = (x, y, s = 1, rot = 0) => ([px, py]) => { const c = Math.cos(rot), si = Math.sin(rot); return [x + (px * c - py * si) * s, y + (px * si + py * c) * s]; };
const T = (tf, P) => P.map(tf);

// Alberto: bald shiny round head, short grey beard, eyes wide open + open mouth (his usual face), beige fleece,
// blue lanyard with a badge, blaugrana stripes (scarf or shirt, no crest).
export function alberto(b, tf, o = {}) {
  const s = Math.hypot(tf([1, 0])[0] - tf([0, 0])[0], tf([1, 0])[1] - tf([0, 0])[1]), w = o.w ?? Math.max(2.5, 4.5 * s);
  const body = [[-44, 52], [44, 52], [62, 205], [-62, 205], [-44, 52]];
  const mood = o.mood ?? 'wow';
  // fills first (under the line)
  if (!o.headOnly) {
    if (o.shirt) b.f(T(tf, body), COL.bA, { stripes: { w: 15 * s, cols: [COL.bA, COL.bG] }, a: .95 });
    else b.f(T(tf, body), COL.beige, { a: .9 });
  }
  b.f(T(tf, ell(0, 0, 50, 52, 0, TAU, 32)), COL.piel, { a: .95 });
  b.f(T(tf, [[-47, 4], [-40, 34], [-20, 52], [0, 58], [20, 52], [40, 34], [47, 4], [32, 18], [14, 12], [0, 14], [-14, 12], [-32, 18]]), '#b9b6b1', { a: .9 });
  // line
  b.s(T(tf, ell(0, 0, 50, 52, -1.2, -1.2 + TAU, 40)), { w });
  b.s(T(tf, ell(0, 0, 38, 40, -2.5, -1.75, 8)), { w: w * .9, col: '#ffffff', d: .12 });            // shine
  b.s(T(tf, ell(0, 0, 38, 40, -1.6, -1.45, 3)), { w: w * .9, col: '#ffffff', d: .05 });
  for (const sd of [-1, 1]) b.s(T(tf, ell(sd * 52, 2, 9, 13, sd > 0 ? -1.4 : Math.PI + 1.4, sd > 0 ? 1.4 : Math.PI - 1.4, 10)), { w: w * .8, d: .1 });   // ears
  b.s(T(tf, [[-47, 4], [-40, 34], [-20, 52], [0, 58], [20, 52], [40, 34], [47, 4]]), { w: w * .8, col: '#6f6c68', d: .2 });   // beard edge
  for (let i = 0; i < 7; i++) { const x = -34 + i * 11; b.s(T(tf, ln(x, 34 + Math.abs(x) * -.25 + 8, x + 2, 42 + Math.abs(x) * -.25 + 8)), { w: w * .45, col: '#6f6c68', d: .03, adv: 1 }); }
  if (mood === 'cry') {
    for (const sd of [-1, 1]) b.s(T(tf, [[sd * 28, -10], [sd * 18, -14], [sd * 8, -10]]), { w: w * .9, d: .08 });     // shut eyes
    b.s(T(tf, [[-16, 30], [-8, 24], [0, 30], [8, 24], [16, 30]]), { w: w * .9, d: .12 });
  } else {
    for (const sd of [-1, 1]) {
      b.f(T(tf, ell(sd * 18, -8, 12, 13, 0, TAU, 16)), '#ffffff', { a: 1, d: .05 });
      b.s(T(tf, ell(sd * 18, -8, 12, 13, 0, TAU, 18)), { w: w * .8, d: .1 });
      b.f(T(tf, ell(sd * 18 + (o.look ?? 0) * 4, -6, 4.5, 4.5, 0, TAU, 10)), INK, { a: 1, d: .03 });
      b.s(T(tf, ell(sd * 18, -14, 15, 12, Math.PI + .5, TAU - .5, 8)), { w: w * .7, d: .06 });         // raised brows
    }
    if (mood === 'wow') { b.f(T(tf, ell(0, 28, 9, 12, 0, TAU, 14)), '#7a2b2b', { a: 1, d: .05 }); b.s(T(tf, ell(0, 28, 9, 12, 0, TAU, 16)), { w: w * .8, d: .08 }); }
    else if (mood === 'happy') b.s(T(tf, ell(0, 18, 16, 12, .3, Math.PI - .3, 10)), { w: w * .8, d: .1 });
    else if (mood === 'flat') b.s(T(tf, ln(-12, 28, 12, 28)), { w: w * .8, d: .06 });
  }
  if (o.hat) {   // sombrero
    b.f(T(tf, ell(0, -40, 105, 22, 0, TAU, 28)), '#e9c46a', { a: .95, d: .1 });
    b.f(T(tf, [[-40, -44], [-30, -98], [0, -110], [30, -98], [40, -44]]), '#e9c46a', { a: .95, d: .1 });
    b.s(T(tf, ell(0, -40, 105, 22, 0, TAU, 32)), { w, d: .2 });
    b.s(T(tf, [[-40, -46], [-30, -98], [0, -110], [30, -98], [40, -46]]), { w, d: .2 });
    b.s(T(tf, [[-38, -56], [-10, -50], [10, -58], [38, -52]]), { w: w * 1.5, col: COL.rojo, d: .1 });
  }
  if (o.headOnly) return;
  b.s(T(tf, body), { w });
  if (!o.shirt) {   // lanyard + badge, scarf
    b.s(T(tf, [[-22, 56], [0, 118], [22, 56]]), { w: w * .8, col: COL.azul, d: .15 });
    b.f(T(tf, box(-17, 116, 17, 156)), COL.azul, { a: .95, d: .06 }); b.f(T(tf, box(-11, 124, 11, 140)), '#ffffff', { a: 1, d: .05 });
    b.s(T(tf, box(-17, 116, 17, 156)), { w: w * .7, d: .1 });
    if (o.scarf !== false) {
      const sc = [[-46, 48], [46, 48], [44, 70], [-44, 70], [-46, 48]], end = [[18, 64], [40, 64], [44, 130], [24, 132], [18, 64]];
      b.f(T(tf, sc), COL.bA, { stripes: { w: 12 * s, cols: [COL.bA, COL.bG] }, a: .95, d: .1 }); b.f(T(tf, end), COL.bA, { stripes: { w: 10 * s, cols: [COL.bG, COL.bA] }, a: .95, d: .1 });
      b.s(T(tf, sc), { w: w * .8, d: .15 }); b.s(T(tf, end), { w: w * .8, d: .12 });
    }
  }
  const pose = o.pose ?? 'stand';
  b.s(T(tf, o.armL ?? [[-48, 70], [-78, 140], [-70, 190]]), { w, d: .12 }); b.s(T(tf, o.armR ?? [[48, 70], [78, 140], [70, 190]]), { w, d: .12 });
  if (pose === 'stand') { b.s(T(tf, [[-28, 205], [-34, 300], [-56, 304]]), { w, d: .12 }); b.s(T(tf, [[28, 205], [34, 300], [56, 304]]), { w, d: .12 }); }
  else if (pose === 'sit') { b.s(T(tf, [[-30, 205], [40, 215], [44, 285], [64, 288]]), { w, d: .14 }); b.s(T(tf, [[24, 205], [90, 210], [94, 280], [114, 283]]), { w, d: .14 }); }
}

// a woman: long brown hair, smiling
export function mujer(b, tf, o = {}) {
  const s = Math.hypot(tf([1, 0])[0] - tf([0, 0])[0], tf([1, 0])[1] - tf([0, 0])[1]), w = o.w ?? Math.max(2.5, 4.5 * s);
  const hair = [[-46, 10], [-50, -30], [-30, -54], [0, -60], [30, -54], [50, -30], [46, 10], [52, 70], [30, 80], [34, 20], [-34, 20], [-30, 80], [-52, 70], [-46, 10]];
  b.f(T(tf, hair), o.hair ?? COL.castano, { a: .95 });
  b.f(T(tf, ell(0, 0, 36, 42, 0, TAU, 28)), COL.piel, { a: 1 });
  b.f(T(tf, [[-36, -8], [-20, -40], [10, -42], [36, -14], [30, -40], [0, -54], [-30, -42]]), o.hair ?? COL.castano, { a: 1, d: .08 });   // fringe
  b.s(T(tf, hair), { w, d: .3 });
  b.s(T(tf, ell(0, 0, 36, 42, .2, Math.PI - .2, 16)), { w: w * .8, d: .12 });
  for (const sd of [-1, 1]) b.f(T(tf, ell(sd * 13, 2, 4, 5, 0, TAU, 8)), INK, { a: 1, d: .03 });
  if (o.mood === 'angry') { for (const sd of [-1, 1]) b.s(T(tf, ln(sd * 22, -12, sd * 6, -6)), { w: w * .8, d: .05 }); b.s(T(tf, ell(0, 30, 12, 8, Math.PI + .4, TAU - .4, 8)), { w: w * .8, d: .08 }); }
  else if (o.mood === 'roll') { for (const sd of [-1, 1]) b.f(T(tf, ell(sd * 13, -2, 4, 4, 0, TAU, 8)), '#ffffff', { a: 1, d: .03 }); b.s(T(tf, ln(-10, 24, 10, 24)), { w: w * .8, d: .05 }); }
  else b.s(T(tf, ell(0, 16, 14, 10, .3, Math.PI - .3, 10)), { w: w * .8, d: .08 });
  if (o.headOnly) return;
  const dress = [[-24, 46], [24, 46], [52, 190], [-52, 190], [-24, 46]];
  b.f(T(tf, dress), o.dress ?? COL.rosa, { a: .9 });
  b.s(T(tf, dress), { w, d: .2 });
  b.s(T(tf, o.armL ?? [[-26, 60], [-60, 120], [-62, 160]]), { w, d: .1 }); b.s(T(tf, o.armR ?? [[26, 60], [60, 120], [62, 160]]), { w, d: .1 });
  if (o.pose === 'sit') { b.s(T(tf, [[-20, 190], [-50, 240], [-20, 250]]), { w, d: .1 }); b.s(T(tf, [[20, 190], [50, 240], [20, 250]]), { w, d: .1 }); }
  else { b.s(T(tf, [[-20, 190], [-22, 270]]), { w, d: .08 }); b.s(T(tf, [[20, 190], [22, 270]]), { w, d: .08 }); }
}

// a caveman with a spear, walking right
export function cazador(b, tf) {
  const s = Math.hypot(tf([1, 0])[0] - tf([0, 0])[0], tf([1, 0])[1] - tf([0, 0])[1]), w = Math.max(2.5, 4.5 * s);
  const fur = [[-34, 48], [30, 48], [44, 150], [30, 140], [18, 156], [4, 142], [-10, 158], [-22, 142], [-40, 152], [-34, 48]];
  b.f(T(tf, fur), '#a0703f', { a: .9 }); b.f(T(tf, ell(0, 0, 34, 38, 0, TAU, 24)), COL.piel, { a: 1 });
  b.f(T(tf, [[-36, 0], [-40, -30], [-20, -48], [10, -50], [36, -30], [30, -12], [14, -26], [-20, -24], [-30, -6]]), '#3a2a20', { a: 1, d: .1 });
  b.s(T(tf, ell(0, 0, 34, 38, -1, -1 + TAU, 26)), { w, d: .2 });
  b.f(T(tf, ell(14, -2, 4, 5, 0, TAU, 8)), INK, { a: 1, d: .03 }); b.s(T(tf, ln(6, 18, 22, 16)), { w: w * .8, d: .05 });
  b.s(T(tf, fur), { w, d: .3 });
  b.s(T(tf, [[-10, 150], [-30, 230], [-46, 234]]), { w, d: .1 }); b.s(T(tf, [[16, 150], [40, 228], [58, 230]]), { w, d: .1 });
  b.s(T(tf, [[-20, 70], [20, 110], [70, 96]]), { w, d: .1 });
  b.s(T(tf, ln(-40, 150, 120, 30)), { w: w * 1.1, col: '#8a5a2b', d: .15 });
  b.f(T(tf, [[110, 24], [150, 4], [128, 44], [110, 24]]), '#8d8d92', { a: 1, d: .05 }); b.s(T(tf, [[110, 24], [150, 4], [128, 44], [110, 24]]), { w: w * .8, d: .08 });
}

// a colleague in a hammock (lying, head on the left), optional Alberto look
export function hamaca(b, x0, x1, y, o = {}) {
  const mid = (x0 + x1) / 2, sag = 46;
  b.s([[x0, y - 60], [x0, y + 40]], { w: 4, d: .08 }); b.s([[x1, y - 60], [x1, y + 40]], { w: 4, d: .08 });
  const net = [...bz([x0, y - 40], [x0 + 40, y + sag], [x1 - 40, y + sag], [x1, y - 40], 20), ...bz([x1, y - 40], [x1 - 50, y + sag - 22], [x0 + 50, y + sag - 22], [x0, y - 40], 20)];
  // the guy: body along the hammock
  const hx = x0 + 52, hy = y - 4;
  if (o.alberto) { b.f([[hx + 20, hy - 12], [x1 - 40, hy + 8], [x1 - 40, hy + 34], [hx + 20, hy + 20]], COL.bA, { stripes: { w: 9, cols: [COL.bA, COL.bG] }, a: .95, d: .08 }); }
  else b.f([[hx + 20, hy - 12], [x1 - 40, hy + 8], [x1 - 40, hy + 34], [hx + 20, hy + 20]], o.shirt ?? COL.naranja, { a: .9, d: .08 });
  b.s([[hx + 20, hy - 12], [x1 - 40, hy + 8], [x1 - 40, hy + 34], [hx + 20, hy + 20]], { w: 3.5, d: .12 });
  b.f(ell(hx, hy, 22, 22, 0, TAU, 20), COL.piel, { a: 1, d: .05 });
  if (!o.alberto) b.f([[hx - 22, hy - 2], [hx - 18, hy - 20], [hx, hy - 26], [hx + 16, hy - 20], [hx + 10, hy - 12], [hx - 10, hy - 14]], o.hair ?? '#3a2a20', { a: 1, d: .05 });
  else b.f(ell(hx, hy + 8, 20, 14, 0, Math.PI, 10), '#b9b6b1', { a: .9, d: .05 });
  b.s(ell(hx, hy, 22, 22, 0, TAU, 22), { w: 3.5, d: .1 });
  b.s([[hx - 8, hy - 4], [hx - 2, hy - 4]], { w: 3, d: .03 }); b.s([[hx + 6, hy - 4], [hx + 12, hy - 4]], { w: 3, d: .03 });
  b.f(net, '#f4a261', { a: .55, d: .1 }); b.s(net, { w: 3.5, d: .25 });
}
