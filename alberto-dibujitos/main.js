// "Te lo explico con dibujitos" —— Respuesta a Alberto (versión picante). 1080x1920, Spanish.
import { Board, INK, PAPER, COL, FONT, EMOJI, TAU, clamp, lerp, ss, eio, eo, back, rng, ln, ell, rr, bz, box, arrow, drawItem, pencil } from './draw.js';
import { alberto, mujer, cazador, hamaca, place } from './chars.js';

const q = new URLSearchParams(location.search);
await Promise.all([document.fonts.load(`48px ${FONT}`), document.fonts.load(`48px ${EMOJI}`)]);
const DURS = await (await fetch('voices/dur.json')).json();
const OW = 1080, OH = 1920;

// ---------------- narration timeline (gap before each line; longer gaps before each punchline) ----------------
const PLAN = [['S1a', 1.3], ['S1b', .35], ['S1c', .5], ['S2a', .7], ['S2b', .3], ['S3a', .8], ['S3b', .3], ['S3c', .45], ['S3d', .4], ['S3e', .5], ['S3f', .7],
  ['S4a', .9], ['S4b', .3], ['S4c', .3], ['S4d', .3], ['S4e', .5], ['S5a', .9], ['S5b', .35], ['S5c', .6], ['S5d', .3], ['S6a', .9], ['S6b', .4], ['S6c', .6], ['S6d', .4], ['S6e', .8],
  ['S7a', .9], ['S7b', .1], ['S7c', 1.2], ['S8', 1.0]];
const ABS = { S1b: .55, S2b: .45, S4d: .6, S3a: 1.4, S4a: 1.0, S5a: 1.3, S6a: 1.5, S7a: 1.5, S8: 1.6 };
const V = {}; { let t = 0; for (const [id, gap] of PLAN) { t += ABS[id] ?? gap * (id === 'S1a' ? .9 : .85); V[id] = { t0: +t.toFixed(3), t1: +(t + DURS[id]).toFixed(3) }; t += DURS[id]; } }
const SUB = {
  S1a: 'Alberto me pregunta, y cito textualmente: «Pregunta seria.»', S1b: 'Alberto nunca ha hecho una pregunta seria en su vida.', S1c: 'Así que esto es importante.',
  S2a: 'Alberto, te lo explico con dibujitos.', S2b: 'Porque con palabras ya lo hemos intentado.',
  S3a: 'Este es el cerebro de Alberto.', S3b: 'Tiene tres cajas: cerveza, el Barça y «¿qué hay de comer?».', S3c: 'Y luego está la caja de la nada. Que es la más grande.',
  S3d: 'Alberto pasa ahí el 80 % de su vida.', S3e: 'Su mujer le pregunta «¿en qué piensas?» y él dice «en nada».', S3f: 'Y es verdad. Es lo más aterrador.',
  S4a: 'Ahora, el cerebro de una mujer.', S4b: '47 pestañas abiertas.', S4c: '«¿Cerré la puerta?» «El cumple de mi suegra.»', S4d: '«Lo que me dijo Marta en 2014 y que todavía no he superado.»', S4e: 'Y todo esto, a las 3 de la mañana.',
  S5a: 'Hace 10.000 años, los hombres salían a cazar.', S5b: 'Las mujeres se quedaban juntas, hablando… básicamente de los hombres que salían a cazar.', S5c: 'Hoy es igual. Pero el fuego es una vela de 40 €.', S5d: 'Y la cueva tiene esterillas de yoga.',
  S6a: 'Cuando una mujer le cuenta un problema a Alberto, Alberto le da una solución.', S6b: 'Y luego no entiende por qué ella está más enfadada que antes.', S6c: 'En el curso, nadie da soluciones. Cinco mujeres asienten y dicen «te entiendo, tía».',
  S6d: 'Eso, Alberto, no tiene precio.', S6e: 'Bueno… sí. 300 €.',
  S7a: 'Pero tú, Alberto, te gastaste 3.000 € en irte a México con tres colegas…', S7b: '…para beber tequila durante diez días sin hablar de vuestros sentimientos.', S7c: 'Bueno… salvo cuando perdió el Barça.',
  S8: 'Eso también es un círculo de hombres, cariño.',
};
// subtitles: rows of ≤ 34 characters, shown two rows at a time, each card held for its share of the line (+ the pause after)
const CHUNKS = [];
PLAN.forEach(([id], k) => {
  const rows = []; let cur = '';
  for (const w of SUB[id].split(' ')) { if (cur && (cur + ' ' + w).length > 42) { rows.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
  if (cur) rows.push(cur);
  const cards = []; for (let i = 0; i < rows.length; i += 2) cards.push(rows.slice(i, i + 2));
  if (cards.length > 1 && cards.at(-1).join(' ').length < 16) { const last = cards.pop(); cards.at(-1).push(...last); }
  const v = V[id], next = k + 1 < PLAN.length ? V[PLAN[k + 1][0]].t0 : v.t1 + 1.5, end = Math.min(next - .03, v.t1 + 1.2), n = cards.reduce((a, c) => a + c.join(' ').length, 0);
  let t = v.t0 - (k ? .15 : 0); cards.forEach((c, i) => { const d = (v.t1 - v.t0 + (k ? .15 : 0)) * c.join(' ').length / n; CHUNKS.push({ rows: c, t0: t, t1: i === cards.length - 1 ? end : t + d }); t += d; });
});

// ---------------- scenes ----------------
const EVX = [];
const ev = (t, type, o = {}) => EVX.push({ t: +t.toFixed(3), type, ...o });
const SC = [];
function scene(t0, build) { const b = new Board(); b.at(t0 + .25); build(b); SC.push({ t0, items: b.items }); return b; }
const bubble = (b, x, y, w, h, tail, col = '#ececf0') => { const P = rr(x, y, w, h, Math.min(40, h / 2)); b.f(P, col, { a: .9, d: .15 }); b.s(P, { w: 4, d: .3 }); if (tail) b.s(tail, { w: 4, d: .08 }); };
const sparkle = (cx, cy, r) => { const P = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU - Math.PI / 2, rr2 = i % 2 ? r * .3 : r; P.push([cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2]); } return P; };
const brain = (cx, cy, rx, ry, seed) => ell(cx, cy, rx, ry, -Math.PI / 2, Math.PI * 1.5, 120, a => 1 + .055 * Math.sin(a * 11 + seed) + .025 * Math.sin(a * 23));

// 1 · Hook: the message
scene(0, b => {
  b.at(.15);
  b.s(rr(300, 440, 480, 900, 50), { w: 7, d: .7 }); b.s(ln(480, 470, 600, 470), { w: 6, d: .1 });
  b.s(ln(300, 580, 780, 580), { w: 4, d: .15 });
  b.s(ell(370, 528, 30, 30, 0, TAU, 24), { w: 4, d: .12 }); b.em('🧔', 370, 530, 40, { adv: .05 });
  b.tx('Alberto', 418, 545, { size: 50, align: 'left', d: .35 });
  ev(1.0, 'notif');
  b.at(1.05).fn((ctx, t) => { if (t > 1.65) return; for (let i = 0; i < 3; i++) { ctx.fillStyle = INK; ctx.globalAlpha = .3 + .7 * (Math.sin(t * 12 - i) * .5 + .5); ctx.beginPath(); ctx.arc(360 + i * 26, 640, 8, 0, TAU); ctx.fill(); } }, { t1: 1.65 });
  b.at(1.65); bubble(b, 330, 610, 330, 92);
  b.tx('Pregunta sería.', 352, 670, { size: 44, align: 'left', d: .45 });
  bubble(b, 330, 730, 425, 300);
  ['Qué les pasa por la', 'cabeza a las mujeres', 'para pagar por estos', 'cursos?!'].forEach((s, i) => b.tx(s, 352, 790 + i * 62, { size: 42, align: 'left', d: .38 }));
  b.em('🤔', 880, 700, 110, { t0: V.S1a.t1 - .2, wig: .12 }); ev(V.S1a.t1 - .2, 'pop');
  b.at(V.S1b.t0 + .5).s(ell(492, 652, 205, 72, -2.6, -2.6 + TAU * 1.05, 40), { w: 6, col: COL.rojo, d: .45 });
  b.at(V.S1b.t0 + 1.4).tx('(la primera de su vida)', 540, 1150, { size: 46, col: COL.rojo, rot: -.03 });
  b.at(V.S1c.t0 + .3).fn((ctx, t) => { const k = back(clamp((t - V.S1c.t0 - .3) / .3)); ctx.translate(540, 1270); ctx.rotate(-.08); ctx.scale(k, k); ctx.strokeStyle = COL.rojo; ctx.lineWidth = 7; ctx.strokeRect(-210, -58, 420, 104); ctx.font = `78px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = COL.rojo; ctx.fillText('IMPORTANTE', 0, 22); });
  ev(V.S1c.t0 + .3, 'stamp');
});
const S2 = V.S2a.t0 - .45;
// 2 · Title
scene(S2, b => {
  b.tx('TE LO', 540, 720, { size: 150, d: .4 });
  b.tx('EXPLICO CON', 540, 880, { size: 140, d: .6 });
  b.tx('DIBUJITOS', 540, 1050, { size: 160, col: COL.rojo, d: .6 });
  b.s(bz([250, 1085], [450, 1065], [640, 1105], [840, 1078]), { w: 9, col: COL.rojo, d: .3 });
  b.em('✏️', 180, 560, 100, { rot: -.2 }); b.em('📐', 900, 570, 100, { rot: .2 }); b.em('🖍️', 150, 980, 90, { rot: -.4 });
  ev(S2 + 1.9, 'pop'); ev(S2 + 2.05, 'pop'); ev(S2 + 2.2, 'pop');
  b.at(V.S2b.t0 - .1).tx('(con palabras ya lo intentamos)', 540, 1200, { size: 54, col: COL.gris });
});
const S3 = V.S3a.t0 - .5;
// 3 · Alberto's brain
scene(S3, b => {
  b.tx('EL CEREBRO DE ALBERTO', 540, 430, { size: 64, d: .55 }); b.s(ln(230, 452, 850, 448), { w: 5, d: .2 });
  b.s(brain(540, 860, 440, 310, 1), { w: 6, d: .8 }); b.s(bz([540, 560], [500, 700], [580, 760], [540, 820]), { w: 4, d: .15, a: .6 });
  const boxes = [['🍺', ['Cerveza'], 180, 410, V.S3b.t0 + .9], ['⚽', ['Barça'], 430, 650, V.S3b.t0 + 1.55], ['🍕', ['¿Qué hay', 'de comer?'], 670, 900, V.S3b.t0 + 2.2]];
  for (const [e, lab, x0, x1, t] of boxes) {
    b.at(t - .3);
    if (lab[0] === 'Barça') b.f(box(x0, 615, x1, 800), COL.bA, { stripes: { w: 22, cols: [COL.bA, COL.bG] }, a: .9, d: .2 });
    b.s(box(x0, 615, x1, 800), { w: 5, d: .3 });
    b.em(e, (x0 + x1) / 2, 668, 58, { t0: t }); ev(t, 'pop');
    lab.forEach((l, i) => b.tx(l, (x0 + x1) / 2, (lab.length > 1 ? 738 : 760) + i * 40, { size: lab.length > 1 ? 36 : 44, d: .3, t0: t + .05, white: lab[0] === 'Barça' }));
  }
  b.at(V.S3c.t0 + .9);
  b.f(box(200, 830, 880, 1125), COL.rojo, { a: .12, d: .3 }); b.s(box(200, 830, 880, 1125), { w: 8, col: COL.rojo, d: .5 });
  b.tx('NADA', 330, 905, { size: 84, col: COL.rojo, d: .4 }); ev(V.S3c.t0 + 1.3, 'pop');
  b.em('😌', 820, 875, 60, { t0: V.S3c.t1 - .2 });
  b.at(V.S3c.t1 - .5); alberto(b, place(390, 975, .42), { pose: 'sit', mood: 'flat' });
  b.at(V.S3d.t0 + .9).tx('= 80 % de', 720, 1015, { size: 52, col: COL.rojo }); b.tx('su vida', 720, 1070, { size: 52, col: COL.rojo });
  b.at(V.S3e.t0 + .7); bubble(b, 110, 1235, 410, 96, [[200, 1331], [180, 1370], [240, 1331]]);
  b.tx('¿En qué piensas?', 315, 1298, { size: 46 });
  b.at(V.S3e.t1 - .9); bubble(b, 640, 1235, 280, 96, [[700, 1235], [560, 1110], [760, 1235]]);
  b.tx('En nada.', 780, 1298, { size: 46 });
  b.em('😱', 905, 545, 130, { t0: V.S3f.t0 + .95, wig: .08 }); ev(V.S3f.t0 + .95, 'scream');
});
const S4 = V.S4a.t0 - .5;
// 4 · A woman's brain: 47 tabs, 3 AM
scene(S4, b => {
  b.tx('EL CEREBRO DE UNA MUJER', 540, 430, { size: 64, d: .55 }); b.s(ln(200, 452, 880, 448), { w: 5, d: .2 });
  b.s(brain(540, 660, 330, 175, 3), { w: 6, d: .6 });
  const R = rng(9);
  for (let i = 0; i < 22; i++) { const p = () => { const a = R() * TAU, r = Math.sqrt(R()); return [540 + Math.cos(a) * r * 290, 660 + Math.sin(a) * r * 140]; }; b.s(bz(p(), p(), p(), p(), 30), { w: 4, col: i % 2 ? COL.rosa : COL.azul, d: .09, adv: .8 }); }
  b.at(V.S4b.t0 - .1);
  b.f(rr(110, 880, 860, 500, 26), '#ffffff', { a: .9, d: .2 }); b.s(rr(110, 880, 860, 500, 26), { w: 6, d: .45 }); b.s(ln(110, 950, 970, 950), { w: 4, d: .12 });
  [[150, COL.rojo], [180, COL.amarillo], [210, COL.verde]].forEach(([x, c]) => b.f(ell(x, 915, 10, 10, 0, TAU, 12), c, { a: 1, d: .04 }));
  for (let i = 0; i < 10; i++) { const x = 245 + i * 70; b.s([[x, 950], [x + 8, 925], [x + 58, 925], [x + 66, 950]], { w: 3, d: .05, adv: .6 }); if (i % 3 === 0) ev(b.t, 'click'); }
  b.tx('47 pestañas abiertas', 540, 1030, { size: 56, col: COL.rojo, t0: V.S4b.t0 + .5 });
  b.tx('• ¿Cerré la puerta?', 150, 1110, { size: 44, align: 'left', t0: V.S4c.t0 + .1 }); ev(V.S4c.t0 + .1, 'click');
  b.tx('• Cumple de mi suegra 🎂', 150, 1175, { size: 44, align: 'left', t0: V.S4c.t0 + 1.1 }); ev(V.S4c.t0 + 1.1, 'click');
  b.tx('• Lo que me dijo Marta en 2014', 150, 1240, { size: 44, align: 'left', t0: V.S4d.t0 + .1 }); ev(V.S4d.t0 + .1, 'click');
  b.tx('…y todavía no lo he superado', 185, 1300, { size: 40, align: 'left', col: COL.gris, t0: V.S4d.t0 + 1.9 }); ev(V.S4d.t0 + 1.9, 'click');
  const tA = V.S4e.t0 + .45;
  b.fn((ctx, t) => { const k = back(clamp((t - tA) / .3)); ctx.translate(800, 840); ctx.rotate(.08); ctx.scale(k, k); ctx.fillStyle = '#1d1d1f'; ctx.beginPath(); ctx.roundRect(-170, -62, 340, 124, 26); ctx.fill(); ctx.font = `58px ${EMOJI}`; ctx.textBaseline = 'middle'; ctx.fillText('🌙', -150, 4); ctx.font = `76px ${FONT}`; ctx.fillStyle = '#ffffff'; ctx.fillText('3:00 AM', -78, 8); }, { t0: tA });
  b.add({ k: 't', text: '3:00 AM', x: 800, y: 870, size: 76, col: 'rgba(0,0,0,0)', align: 'center', t0: tA + .2, d: .01, font: FONT, rot: 0, check: true });
  ev(tA, 'pop'); ev(tA + .1, 'tick');
});
const S5 = V.S5a.t0 - .5;
// 5 · 10,000 years ago: the fire becomes a 40 € candle
scene(S5, b => {
  b.tx('HACE 10.000 AÑOS', 540, 430, { size: 68, d: .5 }); b.s(ln(270, 452, 810, 448), { w: 5, d: .2 });
  b.at(V.S5a.t0 + .6); cazador(b, place(330, 560, .72));
  b.tx('a cazar →', 760, 650, { size: 56, t0: V.S5a.t0 + 1.6 });
  const tF = V.S5b.t0, tV = V.S5c.t0 + 1.6;
  b.at(tF);
  // the fire (gone when it turns into a candle)
  b.s(ln(470, 1110, 610, 1080), { w: 9, col: '#8a5a2b', d: .1, t1: tV }); b.s(ln(470, 1080, 610, 1110), { w: 9, col: '#8a5a2b', d: .1, t1: tV });
  b.fn((ctx, t) => { if (t > tV + .2) return; ctx.globalAlpha = 1 - clamp((t - tV) / .2); const fl = (dx, h, w, c, ph) => { const k = 1 + .08 * Math.sin(t * 11 + ph); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(540 + dx - w, 1090); ctx.quadraticCurveTo(540 + dx - w, 1090 - h * .5 * k, 540 + dx + Math.sin(t * 7 + ph) * 8, 1090 - h * k); ctx.quadraticCurveTo(540 + dx + w, 1090 - h * .5 * k, 540 + dx + w, 1090); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke(); };
    const g = eo(clamp((t - tF) / .4)); ctx.translate(540, 1090); ctx.scale(g, g); ctx.translate(-540, -1090); fl(0, 150, 46, COL.rojo, 0); fl(-18, 100, 30, COL.naranja, 2); fl(16, 80, 24, COL.amarillo, 4); }, { t0: tF });
  ev(tF, 'fire', { d: tV - tF });
  const W = [[230, 995, .52, COL.rosa], [380, 935, .48, COL.verde], [700, 935, .48, COL.naranja], [850, 995, .52, COL.azul]];
  b.at(tF + .2); W.forEach(([x, y, s, c], i) => mujer(b, place(x, y, s), { dress: c, mood: i === 3 ? 'roll' : 'smile' }));
  b.at(V.S5b.t0 + 2.2); bubble(b, 120, 830, 200, 80, null); b.tx('bla bla', 220, 884, { size: 44, d: .3 });
  b.at(V.S5b.t0 + 3.6); bubble(b, 560, 770, 280, 86, null, '#ffe3ea'); b.tx('¡HOMBRES!', 700, 828, { size: 52, col: COL.rojo, d: .35 }); ev(V.S5b.t0 + 3.8, 'pop');
  b.em('🙄', 900, 860, 70, { t0: V.S5b.t1 - .3 });
  // the candle
  b.at(tV); ev(tV, 'magic');
  b.f(rr(500, 1000, 80, 110, 10), COL.rosa, { a: .9, d: .15 }); b.s(rr(500, 1000, 80, 110, 10), { w: 5, d: .25 }); b.s(ln(540, 1000, 540, 984), { w: 3, d: .05 });
  b.fn((ctx, t) => { const k = 1 + .1 * Math.sin(t * 13); ctx.fillStyle = COL.naranja; ctx.beginPath(); ctx.ellipse(540, 966, 10 * k, 18 * k, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); }, { t0: tV + .2 });
  b.em('✨', 630, 980, 60, { t0: tV + .3 });
  b.tx('vela de 40€', 540, 1290, { size: 60, col: COL.rojo, t0: V.S5c.t1 - .6 });
  b.at(V.S5d.t0 - .1);
  [[140, COL.verde], [310, '#9b5de5'], [640, COL.azul], [810, COL.verde]].forEach(([x, c]) => { b.f(rr(x, 1195, 150, 26, 12), c, { a: .8, d: .1 }); b.s(rr(x, 1195, 150, 26, 12), { w: 3.5, d: .1, adv: .5 }); });
  b.tx('+ esterillas de yoga', 500, 1380, { size: 52 }); b.em('🧘‍♀️', 860, 1360, 80);
});
const S6 = V.S6a.t0 - .5;
// 6 · A solution vs being listened to
scene(S6, b => {
  b.tx('Ella cuenta un problema a Alberto', 540, 430, { size: 54, d: .8 });
  const row = (y, t0) => { b.at(t0); b.s(rr(60, y - 50, 240, 100, 22), { w: 5, d: .25 }); b.tx('Problema', 180, y + 14, { size: 44, d: .3 }); b.ss(arrow(310, y, 395, y), { w: 5, d: .12 }); };
  row(610, V.S6a.t0 + .5);
  b.at(V.S6a.t0 + 1.9); alberto(b, place(475, 605, .8), { headOnly: true, mood: 'wow' });
  b.at(V.S6a.t0 + 2.6); b.ss(arrow(545, 610, 640, 610), { w: 5, d: .12 });
  b.s(rr(655, 560, 360, 100, 22), { w: 5, d: .25 }); b.em('🔧', 710, 608, 58); b.tx('Solución', 870, 625, { size: 46, d: .3 });
  b.at(V.S6b.t0 + .2); b.s(ln(60, 520, 1020, 705), { w: 13, col: COL.rojo, d: .2 }); b.s(ln(1020, 520, 60, 705), { w: 13, col: COL.rojo, d: .2 }); ev(V.S6b.t0 + .3, 'buzzer');
  b.at(V.S6b.t0 + 1.7).tx('Ella:', 300, 800, { size: 52, col: COL.rojo, d: .25 }); b.em('😠', 390, 784, 60); b.tx('más enfadada', 610, 800, { size: 52, col: COL.rojo, d: .5 });
  b.at(V.S6c.t0 + .3).tx('En grupo:', 70, 905, { size: 50, align: 'left', d: .35 });
  row(1010, V.S6c.t0 + .9);
  b.at(V.S6c.t0 + 1.6); [[440, 1000, COL.castano], [520, 985, '#3a2a20'], [600, 1000, '#c08a4a'], [680, 985, COL.castano], [760, 1000, '#3a2a20']].forEach(([x, y, h]) => mujer(b, place(x, y, .55), { headOnly: true, hair: h }));
  const tD = V.S6c.t1 - 1.4;
  b.at(tD - .3); bubble(b, 330, 1065, 520, 92, [[560, 1065], [600, 1030], [620, 1065]], '#ffd3e0'); b.tx('¡Te entiendo, tía!', 590, 1127, { size: 50, d: .45 });
  b.em('✅', 930, 1010, 90, { t0: tD + .4 }); ev(tD + .4, 'ding');
  b.at(V.S6d.t0 + .5).tx('«No tiene precio»', 540, 1265, { size: 58, d: .5 });
  b.at(V.S6e.t0 + .3).s(ln(300, 1245, 780, 1250), { w: 7, col: COL.rojo, d: .2 });
  b.at(V.S6e.t0 + .55).tx('Bueno… 300€', 540, 1370, { size: 64, col: COL.rojo, d: .45 }); ev(V.S6e.t0 + .9, 'register');
});
const S7 = V.S7a.t0 - .5;
// 7 · Mexico with the colleagues: NADA × 4, then Barça 0–1
const MEX = [[0, .05], [.18, .08], [.42, .13], [.5, .28], [.6, .25], [.68, .42], [.66, .55], [.7, .7], [.8, .78], [.92, .72], [.98, .78], [.95, .88], [.86, .9], [.82, 1], [.7, .95], [.55, .9], [.42, .82], [.33, .65], [.25, .45], [.17, .3], [.12, .2], [.08, .12], [0, .05]];
const BAJA = [[.03, .1], [.08, .26], [.15, .42], [.19, .52], [.14, .5], [.07, .32], [.02, .14]];
scene(S7, b => {
  b.tx('Y tú, Alberto:', 540, 430, { size: 68, d: .5 });
  const mp = ([x, y]) => [110 + x * 430, 480 + y * 300];
  b.f(MEX.map(mp), COL.verde, { a: .25, d: .3 }); b.s(MEX.map(mp), { w: 5, d: .7 }); b.s(BAJA.map(mp), { w: 5, d: .2 });
  const tP = V.S7a.t0 + .3, path = bz([1010, 470], [820, 420], [560, 520], [360, 640], 40);
  b.fn((ctx, t) => { const u = eio(clamp((t - tP) / 1.6)), n = Math.max(1, Math.floor(u * 40)); ctx.setLineDash([12, 12]); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i <= n; i++) i ? ctx.lineTo(...path[i]) : ctx.moveTo(...path[i]); ctx.stroke(); ctx.setLineDash([]);
    const p = path[n], pp = path[Math.max(0, n - 1)]; ctx.translate(p[0], p[1]); ctx.rotate(Math.atan2(p[1] - pp[1], p[0] - pp[0]) + Math.PI * .75 - Math.PI / 2 * 0); ctx.font = `64px ${EMOJI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✈️', 0, 0); }, { t0: tP });
  ev(tP, 'mariachi');
  b.at(V.S7a.t0 + 1.4).tx('Viaje a México', 790, 655, { size: 48, d: .4 }); b.tx('con los colegas', 790, 705, { size: 48, d: .4 });
  const tT = V.S7a.t0 + 2.1;
  b.fn((ctx, t) => { const k = back(clamp((t - tT) / .3)); ctx.translate(790, 775); ctx.rotate(-.06); ctx.scale(k, k); ctx.fillStyle = COL.amarillo; ctx.beginPath(); ctx.moveTo(-120, -40); ctx.lineTo(100, -40); ctx.lineTo(130, 0); ctx.lineTo(100, 40); ctx.lineTo(-120, 40); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.arc(100, 0, 7, 0, TAU); ctx.stroke(); ctx.font = `62px ${FONT}`; ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.fillText('3.000€', -12, 20); }, { t0: tT });
  b.add({ k: 't', text: '3.000€', x: 778, y: 795, size: 62, col: 'rgba(0,0,0,0)', align: 'center', t0: tT + .2, d: .01, font: FONT, rot: 0, check: true }); ev(tT, 'pop');
  const BX = [[110, 840], [560, 840], [110, 1095], [560, 1095]];
  const tB = V.S7a.t1 - .2, step = (V.S7b.t1 - tB) / 4;
  BX.forEach(([x, y], i) => {
    b.at(tB + i * step);
    b.f(box(x, y, x + 410, y + 230), COL.rojo, { a: .08, d: .15 }); b.s(box(x, y, x + 410, y + 230), { w: 6, col: COL.rojo, d: .25 });
    b.tx('NADA', x + 80, y + 50, { size: 44, col: COL.rojo, d: .2 });
    hamaca(b, x + 40, x + 370, y + 150, { alberto: i === 1, shirt: [COL.naranja, null, COL.verde, COL.azul][i], hair: ['#3a2a20', 0, '#c08a4a', '#5a3a2a'][i] });
    b.em('🥃', x + 340, y + 70, 54); ev(b.t, 'pop');
  });
  ev(V.S7b.t1 + .1, 'crickets', { d: V.S7c.t0 - V.S7b.t1 });
  // Barça 0–1: the phone, and Alberto crying fountains
  const tC = V.S7c.t0 + .6;
  b.fn((ctx, t) => { const k = eo(clamp((t - tC) / .25)); ctx.globalAlpha *= k; ctx.fillStyle = 'rgba(251,248,241,.94)'; ctx.fillRect(60, 800, 960, 560); }, { t0: tC });
  b.at(tC + .05); b.f(rr(330, 820, 420, 150, 30), '#1d1d1f', { a: 1, d: .1 });
  b.add({ k: 't', text: 'Barça 0 – 1', x: 540, y: 918, size: 74, col: '#ffffff', align: 'center', t0: tC + .2, d: .35, font: FONT, rot: 0, check: true });
  b.at(tC + .2); b.k = .3; alberto(b, place(540, 1150, 1.25), { headOnly: true, mood: 'cry' }); b.k = 1;
  b.fn((ctx, t) => { const a = t - tC - .5; for (const sd of [-1, 1]) for (let i = 0; i < 9; i++) { const u = ((a * 1.4 + i / 9) % 1); const x = 540 + sd * (28 + u * 210) * 1.25, y = 1138 - Math.sin(u * Math.PI) * 120 + u * 150; ctx.fillStyle = COL.azul; ctx.globalAlpha = .85; ctx.beginPath(); ctx.ellipse(x, y, 9, 13, 0, 0, TAU); ctx.fill(); } }, { t0: tC + .5 });
  b.em('😭', 860, 1040, 120, { t0: tC + .5, wig: .1 }); ev(tC + .5, 'cry');
});
const S8 = V.S8.t0 - .45;
// 8 · Close
scene(S8, b => {
  b.tx('Círculo de hombres,', 540, 780, { size: 104, d: .7, t0: V.S8.t0 + .2 });
  b.tx('cariño.', 540, 930, { size: 120, col: COL.rojo, d: .4, t0: V.S8.t0 + 1.4 });
  b.em('😘', 540, 1180, 260, { t0: V.S8.t1 + .05 }); ev(V.S8.t1 + .05, 'muac');
});
export const DUR = +(V.S8.t1 + 2.4).toFixed(2);
SC.forEach((s, i) => { s.t1 = i + 1 < SC.length ? SC[i + 1].t0 : DUR + 1; });
for (const s of SC.slice(1)) ev(s.t0 - .05, 'whoosh');

// ---------------- render ----------------
const cvs = document.getElementById('c'), ctx = cvs.getContext('2d');
let BOXES = [];
const TAG_T = S3;
function background() {
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, OW, OH);
  ctx.strokeStyle = 'rgba(69,123,157,.09)'; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let x = 30; x < OW; x += 60) { ctx.moveTo(x, 0); ctx.lineTo(x, OH); } for (let y = 20; y < OH; y += 60) { ctx.moveTo(0, y); ctx.lineTo(OW, y); } ctx.stroke();
}
function subtitles(t) {
  const c = CHUNKS.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  ctx.save(); ctx.font = `46px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const w = Math.max(...c.rows.map(r => ctx.measureText(r).width)), lh = 56, y0 = 1505 - (c.rows.length - 1) * lh;
  ctx.fillStyle = 'rgba(0,0,0,.82)'; ctx.beginPath(); ctx.roundRect(540 - w / 2 - 26, y0 - 46, w + 52, 64 + (c.rows.length - 1) * lh, 20); ctx.fill();
  ctx.fillStyle = '#ffffff'; c.rows.forEach((r, i) => ctx.fillText(r, 540, y0 + i * lh)); ctx.restore();
  BOXES.push({ id: 'sub@' + c.t0.toFixed(2), text: c.rows.join(' '), x0: 540 - w / 2, y0: y0 - 36, x1: 540 + w / 2, y1: y0 + (c.rows.length - 1) * lh + 12 });
}
function tag(t) {
  if (t < TAG_T) return; const k = eo(clamp((t - TAG_T) / .4));
  ctx.save(); ctx.globalAlpha = k; ctx.translate(0, (1 - k) * -20);
  ctx.font = `40px ${FONT}`; ctx.textAlign = 'left'; const label = 'TE LO EXPLICO CON DIBUJITOS', w = ctx.measureText(label).width, x = 540 - (w + 50) / 2;
  ctx.font = `34px ${EMOJI}`; ctx.textBaseline = 'middle'; ctx.fillText('✏️', x, 296);
  ctx.font = `40px ${FONT}`; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = COL.rojo; ctx.fillText(label, x + 50, 310);
  ctx.restore();
}
function render(t) {
  BOXES = [];
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  background();
  const boilK = Math.floor(t * 8);
  let tip = null, tipT = -1;
  for (const s of SC) {
    if (t < s.t0 || t > s.t1 + .45) continue;
    const out = clamp((t - s.t1) / .45), M = (x, y) => [x, y - eio(out) * 420];
    ctx.save(); ctx.globalAlpha = 1 - out; ctx.translate(0, -eio(out) * 420);
    for (const it of s.items) { const p = drawItem(ctx, it, t, boilK, out === 0 ? BOXES : null, M); if (p && it.t0 > tipT && out === 0) { tip = p; tipT = it.t0; } }
    ctx.restore();
  }
  tag(t);
  if (tip && !q.has('nopen')) pencil(ctx, tip, .6);
  if (!q.has('nosub')) subtitles(t);
}

// ---------------- sound events ----------------
const EV = [...EVX];
const scratch = [];
for (const s of SC) for (const it of s.items) { if (it.k === 's') scratch.push([+it.t0.toFixed(3), +it.d.toFixed(3), Math.round(it.L), 0]); else if (it.k === 't' && it.d > .05) scratch.push([+it.t0.toFixed(3), +it.d.toFixed(3), it.text.length * it.size * .5 | 0, 1]); }
EV.push({ t: 0, type: 'scratch', data: scratch });
for (const [id] of PLAN) EV.push({ t: V[id].t0, type: 'vo', id });
EV.push({ t: 0, type: 'scenes', data: SC.map(s => +s.t0.toFixed(3)) });
window.V = V;
window.DUR = DUR;
window.EV = EV;
window.render = render;
window.TEXTS = t => { render(t); return BOXES.slice(); };
window.READY = true;
