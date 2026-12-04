// "Gràcia, a todo color" —— Gregory walks two streets of Gràcia drawn in a sketchbook. The street is pen line only; colour
// follows his steps, and each shop he passes fills with colour while the little reel in its window starts to play.
import { clamp, lerp, ss, TAU, rng, n2, hex, mix3, INK, PAPER, rgba, arrivalField, sampleField, compositor, figure, drawPrims, penStroke, drawPen, dab, wash, handwrite, ellipse, sparkle } from './engine.js';
import { buildWorld, W, H, GA, GB, WALK_Y, SHOPS, geom } from './world.js';
import { walk, stand, wave, mixPose } from './poses.js';

const q = new URLSearchParams(location.search);
await Promise.all([document.fonts.load('600 80px Caveat'), document.fonts.load('700 80px Caveat'), document.fonts.load('80px "Reenie Beanie"')]);
const OW = 1080, OH = 1920;
export const DUR = 24.9;
const TERRA = hex('#c8553d');

// ---------------- helpers ----------------
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eo = t => 1 - Math.pow(1 - clamp(t), 3);
// trapezoid velocity: ease in over a, out over d (fractions of the move)
function trap(u, a, d) { u = clamp(u); const v = 1 / (1 - a / 2 - d / 2); if (u < a) return v * u * u / (2 * a); if (u < 1 - d) return v * (u - a / 2); return 1 - v * (1 - u) * (1 - u) / (2 * d); }

// ---------------- Gregory ----------------
// Strip A: stands by the florist, then walks right and out of the drawing; strip B: walks in, past the bakery, stops at his door.
const A = { t0: 2.4, t1: 10.6, x0: 260, x1: 2330 }, B = { t0: 11.3, t1: 17.2, x0: 280, x1: 1990 };
const STRIDE = 222;
function gx(t) {
  if (t < B.t0 - .3) return t < A.t0 ? A.x0 : A.x0 + (A.x1 - A.x0) * trap((t - A.t0) / (A.t1 - A.t0), .05, .001);
  return t < B.t0 ? B.x0 : B.x0 + (B.x1 - B.x0) * trap((t - B.t0) / (B.t1 - B.t0), .03, .09);
}
const stripOf = t => t < (A.t1 + B.t0) / 2 ? 0 : 1;
const visible = t => t <= A.t1 + .02 || t >= B.t0 - .02;
const GREG = { skin: hex('#dcaa88'), top: hex('#e6dac2'), bottom: hex('#3d4352'), hair: hex('#2b2321'), shoe: hex('#ece8de'), sleeve: 'long', pants: 1, torso: [.09, .1, .122], hairVol: 1.1 };
const FIG_S = 325;
function greg(t) {
  const s = stripOf(t), g = s ? GB : GA, x = gx(t), place = { x, y: g + WALK_Y, S: FIG_S, yaw: Math.PI / 2 };
  const walking = s === 0 ? t > A.t0 && t < A.t1 + .1 : t > B.t0 - .1 && t < B.t1 + .05;
  let pose;
  if (walking) {
    const ph = (x - (s ? B.x0 : A.x0)) / STRIDE * TAU;
    const look = SHOPS.filter(sh => sh.strip === s).reduce((a, sh) => a + Math.exp(-(((x - geom(sh).phone.x) / 230) ** 2)), 0);
    pose = walk(ph, { headYaw: -.55 * look, nod: -.04 });
    const k = s === 0 ? ss(seg(t, A.t0, A.t0 + .35)) : ss(seg(t, B.t1 + .05, B.t1 - .3));
    if (k < 1) pose = mixPose(stand({ headYaw: pose.headYaw }), pose, k);
  } else pose = stand({ headYaw: 0 });
  if (s === 0 && t < A.t0 + .2) {                 // the opening: three-quarters to us, then turns to walk
    const u = ss(seg(t, 1.9, 2.5)); place.yaw = lerp(Math.PI * .8, Math.PI / 2, u);
    pose.headYaw = lerp(.15, 0, u); pose.nod = .04 * (1 - u);
  }
  if (s === 1 && t > B.t1) {                      // turns to us at his door, waves
    const u = ss(seg(t, B.t1, B.t1 + .5)); place.yaw = lerp(Math.PI / 2, Math.PI * .8, u);
    const wv = ss(seg(t, 17.65, 17.95)) * (1 - ss(seg(t, 19.4, 19.8)));
    if (wv > 0) pose = mixPose(stand({ headYaw: .1 }), wave((t - 17.65) * 8), wv);
  }
  return { pose, place, strip: s };
}
// his head, drawn over the figure's own: short tousled dark hair with volume on top, a full beard greying at the chin,
// a moustache; the face stays blank except for one nose tick (the style's rule). Angles: 0 = up, + toward where he faces.
function headPrims(head, S, sd) {
  const { c, fwd } = head, r = head.r * 1.14, lw = Math.max(1.1, .005 * S);
  const sgn = Math.sign(fwd[0]) || 1, side = clamp(Math.abs(fwd[0]) * 1.25), away = clamp(fwd[2] * 1.4);
  const P = (a, R) => [c[0] + Math.sin(a) * sgn * R, c[1] - Math.cos(a) * R];
  const arc = (a0, a1, Rf, n = 14) => [...Array(n + 1)].map((_, i) => { const a = lerp(a0, a1, i / n); return P(a, Rf(a)); });
  const skull = arc(-Math.PI, Math.PI, () => r, 24).slice(0, 24).map(([x, y]) => [x, lerp(c[1], y, 1.06)]);
  const prims = [{ k: 'knock', poly: arc(-Math.PI, Math.PI, () => r * 1.02, 24) }, { k: 'wash', poly: skull, col: GREG.skin, a: .55, seed: sd, dx: lw * .5 }];
  // hair: outer edge with tufts on top, inner edge = hairline (the whole back of the head when seen in profile)
  const aF = lerp(.58, .36, side) * Math.PI * (1 - .55 * away), aB = -lerp(.55, .78, Math.max(side, away)) * Math.PI;
  const outer = arc(aB, aF, a => r * (1.06 + .16 * Math.max(0, Math.cos(a)) ** 2 + .06 * Math.sin(a * 9 + sd)), 22);
  const inner = arc(aF, aB, a => r * (a > 0 ? .8 : lerp(.8, .8 - .42 * Math.max(side, away), clamp(-a / (Math.PI / 2)))), 12);
  const hair = [...outer, ...inner];
  prims.push({ k: 'wash', poly: hair, col: GREG.hair, a: .88, seed: sd + 1, j: 1.4 });
  // beard: b = 0 straight down, + toward the face
  const fb = Math.PI * lerp(.5, .42, side) * (1 - .7 * away), bb = -Math.PI * lerp(.5, .28, side);
  const Q = (b, R) => [c[0] + Math.sin(b) * sgn * R, c[1] + Math.cos(b) * R];
  const bOut = [...Array(15)].map((_, i) => { const b = lerp(bb, fb, i / 14); return Q(b, r * (1.04 + .2 * Math.max(0, Math.cos(b)) ** 2)); });
  const mouth = [c[0] + sgn * lerp(0, .72, side) * r, c[1] + lerp(.48, .4, side) * r];
  const cheek = [c[0] + sgn * lerp(-.5, -.05, side) * r, c[1] + lerp(.2, .12, side) * r];
  const beard = away > .9 ? null : [...bOut, [c[0] + sgn * lerp(.5, .98, side) * r, c[1] + .3 * r], mouth, [c[0] + sgn * lerp(.45, .3, side) * r * (side > .4 ? 1 : 0) + (side > .4 ? 0 : 0), c[1] + .28 * r], cheek];
  if (beard) {
    prims.push({ k: 'wash', poly: beard, col: hex('#3a2e28'), a: .86, seed: sd + 2, j: 1.2 });
    const chin = Q(lerp(0, .38, side), r * 1.1);
    prims.push({ k: 'fn', fn: (ctx, o) => { const k = Math.min(1, o.color ?? 1); if (k <= 0) return; ctx.save(); if (o.clip) { o.clip(ctx); ctx.clip(); } ctx.globalCompositeOperation = 'source-over'; dab(ctx, chin[0], chin[1], r * .24, .3, hex('#8c847b'), .55 * k, sd); ctx.restore(); } });
    prims.push({ k: 'ink', st: penStroke(bOut, { w: lw, wob: lw * .3, seed: sd + 3, over: lw }) });
    prims.push({ k: 'ink', st: penStroke([[c[0] + sgn * lerp(-.32, .62, side) * r, c[1] + .36 * r], [c[0] + sgn * lerp(0, .86, side) * r, c[1] + .3 * r], [c[0] + sgn * lerp(.32, 1.02, side) * r, c[1] + .36 * r]], { w: lw * .8, wob: .2, seed: sd + 4, over: 0 }), alpha: .9 });
  }
  // nose tick (profile and three-quarters)
  if (side > .35 && away < .7) { const nx = c[0] + sgn * lerp(.55, 1.0, side) * r; prims.push({ k: 'ink', st: penStroke([[nx, c[1] - .12 * r], [nx + sgn * .2 * r, c[1] + .14 * r], [nx - sgn * .02 * r, c[1] + .22 * r]], { w: lw * .85, wob: .2, seed: sd + 5, over: 1 }) }); }
  // ear (profile)
  if (side > .55) { const ex = c[0] - sgn * .12 * r, ey = c[1] + .02 * r; prims.push({ k: 'ink', st: penStroke([[ex + sgn * .02 * r, ey - .16 * r], [ex - sgn * .16 * r, ey - .1 * r], [ex - sgn * .14 * r, ey + .12 * r], [ex + sgn * .02 * r, ey + .16 * r]], { w: lw * .7, wob: .2, seed: sd + 6, over: 0 }), alpha: .85 }); }
  // outlines: hair (outer edge, tufts) and the forehead
  prims.push({ k: 'ink', st: penStroke(outer, { w: lw, wob: lw * .4, seed: sd + 7, over: lw * 2 }) });
  for (let i = 0; i < 4; i++) { const a = lerp(aB * .5, aF * .8, i / 3); prims.push({ k: 'ink', st: penStroke([P(a, r * .9), P(a + .25, r * 1.18)], { w: lw * .6, wob: .3, seed: sd + 10 + i, over: 0, smooth: false }), alpha: .7 }); }
  if (away < .7) prims.push({ k: 'ink', st: penStroke(arc(aF, Math.PI * .6, () => r, 6), { w: lw * .8, wob: .2, seed: sd + 8, over: 0 }), alpha: .8 });
  return prims;
}
// step times for the sound (one per half stride)
const STEPS = [];
for (let t = 0; t < DUR; t += 1 / 200) { const t2 = t + 1 / 200; if (!visible(t) || stripOf(t) !== stripOf(t2)) continue; const s = stripOf(t), x0 = s ? B.x0 : A.x0; const a = Math.floor((gx(t) - x0) / (STRIDE / 2)), b = Math.floor((gx(t2) - x0) / (STRIDE / 2)); if (b > a && b > 0) STEPS.push({ t: +t2.toFixed(3), x: gx(t2) }); }

// ---------------- moments: when he reaches each shop's window ----------------
const passT = x => { for (let t = 0; t < DUR; t += .01) if (visible(t) && gx(t) >= x) return t; return DUR; };
const SH = SHOPS.map(s => { const G = geom(s); const tStrip = s.strip ? B.t0 : A.t0; let tw = 0; for (let t = tStrip; t < DUR; t += .01) if (stripOf(t) === s.strip && gx(t) >= G.phone.x - 300) { tw = t; break; } return { ...s, G, tw }; });
window.SH = SH.map(s => [s.id, +s.tw.toFixed(2)]);

// ---------------- world + colour arrival ----------------
const world = buildWorld();
const src = [];
src.push({ x: A.x0, y: GA + 40, t: .7, v: 420, R: 240, sy: 1.6 });
for (let t = A.t0; t <= B.t1 + .01; t += .08) { if (!visible(t)) continue; const g = stripOf(t) ? GB : GA; src.push({ x: gx(t), y: g + 60, t: t + .08, v: 650, R: 250, sy: 1.5, mask: (px, py) => py > g - 170 && py < g + 260 }); }
for (const s of SH) { const { x0, x1, g } = s; src.push({ x: gx(s.tw), y: g - 150, t: s.tw - .1, v: 1150, R: 1400, hard: 1, noise: .35, mask: (px, py) => px >= x0 - 4 && px <= x1 + 4 && py > g - 1030 && py < g + 8 }); }
src.push({ x: 1990, y: GB - 300, t: 18.9, v: 1700, R: 1e5 });     // at the end the whole page takes colour
const GW = 480, GH = 700;
const arr = q.has('full') ? new Float32Array(GW * GH).fill(0) : arrivalField(W, H, GW, GH, src, { amp: 150 });
const T = (x, y) => sampleField(arr, W, H, GW, GH, x, y);
const colorAt = (x, y, t) => clamp((t - T(x, y) - .05) / .45);

// ---------------- camera ----------------
const ZF = 1.1, CYA = GA - 290 / ZF, CYB = GB - 290 / ZF, FINAL = [1200, 2150, .48];
const follow = (t, s) => [clamp(gx(t - .25) + 110, OW / 2 / ZF + 8, s ? 1715 : W - OW / 2 / ZF - 8), s ? CYB : CYA, ZF];
const mixc = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
function camera(t) {
  let c;
  const open0 = [430, GA - 205, 1.3], open1 = [445, GA - 215, 1.36];
  if (t < 1.8) c = mixc(open0, open1, ss(t / 1.8));
  else if (t < 3.6) c = mixc(open1, follow(t, 0), eio(seg(t, 1.8, 3.6)));
  else if (t < 10.35) c = follow(t, 0);
  else if (t < 11.65) { const u = eio(seg(t, 10.35, 11.65)); c = mixc(follow(10.35, 0), follow(11.65, 1), u); c[2] = ZF - .33 * Math.sin(Math.PI * u); }
  else if (t < 18.9) { const settle = [1700, GB - 262, 1.2]; c = mixc(follow(t, 1), settle, ss(seg(t, 16.6, 18.0))); }
  else { const settle = [1700, GB - 262, 1.2], u = eio(seg(t, 18.9, 20.9)); c = mixc(settle, FINAL, u); c[2] = 1 / lerp(1 / settle[2], 1 / FINAL[2], u); }
  if (q.get('cam')) c = q.get('cam').split(',').map(Number);
  return { cx: c[0], cy: c[1], z: c[2], rot: 0 };
}
const toScreen = (cam, x, y) => [OW / 2 + (x - cam.cx) * cam.z, OH / 2 + (y - cam.cy) * cam.z];

// ---------------- picture ----------------
const cvs = document.getElementById('c'), ctx = cvs.getContext('2d');
const glc = document.createElement('canvas'); glc.width = OW; glc.height = OH;
const comp = compositor(glc, { ...world, arr, gw: GW, gh: GH });
const tooth = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); const im = x.createImageData(512, 512); const R = rng(77);
  for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) { const v = n2(i * .35, j * .35, 3) * .6 + n2(i * .09, j * .09, 5) * .4; const g = 255 - Math.max(0, (v - .55)) * 55 - (R() < .004 ? 25 : 0); const k = (j * 512 + i) * 4; im.data[k] = g; im.data[k + 1] = g * .995; im.data[k + 2] = g * .985; im.data[k + 3] = 255; }
  x.putImageData(im, 0, 0); return c; })();
const toothPat = ctx.createPattern(tooth, 'repeat');
const boilOf = t => Math.floor(t * 12);
const bloomClip = (cx, cy, R, seed) => c2 => { c2.beginPath(); const n = 24; for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = R * (.8 + .4 * n2(Math.cos(a) * 2 + seed, Math.sin(a) * 2, seed)); const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; i ? c2.lineTo(x, y) : c2.moveTo(x, y); } c2.closePath(); };
function inkProgress(prims, t, t0, t1) { const inks = prims.filter(p => p.k === 'ink'), n = inks.length, u = clamp((t - t0) / (t1 - t0)); const m = new Map(); inks.forEach((p, i) => m.set(p, clamp(u * n - i * .75))); return p => m.get(p) ?? 1; }
function shadow(x, y, S, a) { if (a <= 0) return; ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = rgba(hex('#8f8aa8'), a); ctx.beginPath(); ctx.ellipse(x + S * .06, y + S * .01, S * .2, S * .035, 0, 0, TAU); ctx.fill(); ctx.restore(); }

// the reel playing in each window (drawn inside the phone's screen once the shop has its colour)
function reel(s, t) {
  const P = s.G.phone, u = t - s.tw - .15; if (u < 0) return;
  const x0 = P.x - P.w / 2 + 9, x1 = P.x + P.w / 2 - 9, y0 = P.y0 + 13, y1 = P.y1 - 13, w = x1 - x0, h = y1 - y0, on = eo(u / .35), sd = s.id.length * 31 + boilOf(t);
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h * on); ctx.clip();
  const bg = { flors: hex('#dfe8c8'), cafe: hex('#f0d9bf'), forn: hex('#f5e0ac'), studio: TERRA }[s.id];
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = rgba(bg, s.id === 'studio' ? .85 : .9); ctx.fillRect(x0, y0, w, h); ctx.restore();
  const cx = P.x, by = y1 - 22;
  if (s.id === 'flors') {                       // stems grow, flowers open, loop
    const L = (u % 2.4) / 2.4;
    [[-30, .9, hex('#e07b8f')], [0, 1.15, hex('#f2c14e')], [30, .85, hex('#d0643f')]].forEach(([dx, hk, col], i) => {
      const g = clamp((L - i * .08) / .45), top = by - 120 * hk * eo(g);
      drawPen(ctx, penStroke([[cx + dx, by], [cx + dx + 4 * Math.sin(i), lerp(by, top, .5)], [cx + dx, top]], { w: 1.8, wob: .5, seed: 60 + i }), 1, hex('#4f7a3a'), .9);
      const b = clamp((L - .4 - i * .08) / .25); if (b > 0) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; for (let p = 0; p < 5; p++) { const a = p / 5 * TAU + i; dab(ctx, cx + dx + Math.cos(a) * 9 * b, top + Math.sin(a) * 9 * b, 8 * b, a, col, .75, sd + p); } ctx.restore(); }
    });
  } else if (s.id === 'cafe') {                 // a cup, steam curling up
    const cup = [[cx - 28, by - 54], [cx - 24, by - 8], [cx + 24, by - 8], [cx + 28, by - 54]];
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; wash(ctx, cup, TERRA, { a: .7, j: 1.5, layers: 2, seed: 4, dx: 2 }); ctx.restore();
    drawPen(ctx, penStroke([...cup, [cx - 28, by - 54]], { w: 2, wob: .4, seed: 5, smooth: false }), 1, INK, .95);
    drawPen(ctx, penStroke([[cx + 27, by - 44], [cx + 42, by - 40], [cx + 40, by - 24], [cx + 25, by - 22]], { w: 1.8, wob: .3, seed: 6 }), 1, INK, .9);
    for (let k = 0; k < 3; k++) { const a = ((u + k * .53) % 1.6) / 1.6, xs = cx - 14 + k * 14; const pts = [...Array(8)].map((_, i) => [xs + Math.sin(i * .9 + k) * 6, by - 62 - i * 11]); drawPen(ctx, penStroke(pts, { w: 1.5, wob: .3, seed: 70 + k, over: 0 }), clamp(a * 2), INK, .7, clamp(a * 2 - 1)); }
  } else if (s.id === 'forn') {                 // a croissant drops in, squashes, sparkles
    const L = (u % 2.2), drop = L < .35 ? -90 * (1 - L / .35) ** 2 : 0, sq = Math.exp(-(((L - .38) / .06) ** 2)) * .18;
    const cyc = by - 40 + drop, cro = ellipse(cx, cyc, 40 * (1 + sq), 22 * (1 - sq), 18).map(([x, y]) => [x, y + Math.abs(x - cx) * .35 - 8]);
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; wash(ctx, cro, hex('#c98b45'), { a: .8, j: 1.5, layers: 2, seed: 8, dx: 2 }); ctx.restore();
    drawPen(ctx, penStroke([...cro, cro[0]], { w: 1.8, wob: .4, seed: 9 }), 1, INK, .9);
    for (let k = -1; k <= 1; k++) drawPen(ctx, penStroke([[cx + k * 14, cyc - 14], [cx + k * 16, cyc + 8]], { w: 1.2, wob: .2, seed: 20 + k, smooth: false }), 1, INK, .7);
    const sp = clamp((L - .4) / .5); if (sp > 0 && sp < 1) for (let k = 0; k < 3; k++) { const sx = cx + [-36, 30, 4][k], sy = cyc - [48, 40, 70][k], r = 10 * Math.sin(sp * Math.PI); drawPen(ctx, penStroke(sparkle(sx, sy, r).concat([sparkle(sx, sy, r)[0]]), { w: 1.4, wob: .2, seed: 30 + k, smooth: false }), 1, INK, .85); }
  } else {                                      // the studio: a play triangle on terracotta, a progress bar running
    const pulse = 1 + .08 * Math.sin(u * 5);
    const tri = [[cx - 18 * pulse, by - 110 - 24 * pulse], [cx + 26 * pulse, by - 110], [cx - 18 * pulse, by - 110 + 24 * pulse]];
    ctx.save(); ctx.fillStyle = rgba(PAPER, .95); ctx.beginPath(); ctx.moveTo(...tri[0]); ctx.lineTo(...tri[1]); ctx.lineTo(...tri[2]); ctx.closePath(); ctx.fill(); ctx.restore();
    drawPen(ctx, penStroke([...tri, tri[0]], { w: 1.8, wob: .3, seed: 41, smooth: false }), 1, INK, .85);
    for (let k = 0; k < 3; k++) { const a = (u * .7 + k / 3) % 1; const sx = cx + Math.cos(k * 2.1) * 40, sy = by - 110 + Math.sin(k * 2.1) * 52; const r = 9 * Math.sin(a * Math.PI); drawPen(ctx, penStroke(sparkle(sx, sy, r).concat([sparkle(sx, sy, r)[0]]), { w: 1.2, wob: .2, seed: 50 + k, smooth: false }), 1, PAPER, .95); }
  }
  // progress bar (it is a video)
  const pr = (u % 3) / 3; ctx.fillStyle = rgba(s.id === 'studio' ? PAPER : INK, .35); ctx.fillRect(x0 + 8, y1 - 10, w - 16, 3); ctx.fillStyle = rgba(s.id === 'studio' ? PAPER : TERRA, .95); ctx.fillRect(x0 + 8, y1 - 10, (w - 16) * pr, 3);
  ctx.restore();
}

// ---------------- written text ----------------
let BOXES = [];
const FONT_SIGN = '"Caveat"';
function signs(t, cam) {
  for (const s of SH) {
    const p = seg(t, s.tw + .05, s.tw + .05 + (s.name.length > 10 ? .8 : .45)); if (p <= 0) continue;
    const x = (s.G.wx0 + s.G.wx1) / 2, y = s.G.fy1 - 20, size = s.id === 'studio' ? 60 : 66;
    const w = handwrite(ctx, s.name, x, y, size, p, { font: FONT_SIGN, weight: 700, align: 'center', col: s.id === 'studio' ? INK : mix3(INK, s.awn, .25) });
    if (p >= 1) { const a = toScreen(cam, x - w / 2, y - size * .75), b = toScreen(cam, x + w / 2, y + size * .2); BOXES.push({ id: 'sign_' + s.id, text: s.name, x0: a[0], y0: a[1], x1: b[0], y1: b[1] }); }
  }
}
export const VO = [
  { id: 'L1', text: 'Soy Gregory. Trabajo en Gràcia.', t0: .8, sub: [.7, 3.7] },
  { id: 'L2', text: 'Cada comercio del barrio tiene una historia.', t0: 3.85, sub: [3.75, 7.38] },
  { id: 'L3', text: 'Yo la cuento en movimiento.', t0: 7.6, sub: [7.45, 10.1] },
  { id: 'L4', text: 'Reels animados, a medida, para tu negocio.', t0: 12.25, sub: [12.15, 15.6] },
  { id: 'L5', text: '¿El próximo es el tuyo?', t0: 15.85, sub: [15.75, 18.1] },
  { id: 'L6', text: 'Hablemos. Escríbeme en Instagram.', t0: 19.6, sub: null },
];
function halo(text, x, y, w) { ctx.strokeStyle = 'rgba(245,238,222,0.93)'; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.filter = 'blur(3px)'; ctx.strokeText(text, x, y); ctx.filter = 'none'; }
function subtitle(v, t) {
  const [t0, t1] = v.sub; if (t < t0 - .01 || t > t1 + .25) return;
  const size = 60, y = 1490;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.font = `600 ${size}px Caveat`; ctx.textAlign = 'center';
  const w = ctx.measureText(v.text).width, x0 = OW / 2 - w / 2, wt = Math.min(.45, .15 + v.text.length * .01), p = clamp((t - t0) / wt);
  ctx.globalAlpha = 1 - clamp((t - t1) / .25);
  ctx.beginPath(); ctx.rect(x0 - 24, y - size * 1.3, (w + 48) * ss(p), size * 2); ctx.clip();
  halo(v.text, OW / 2, y, 16); ctx.fillStyle = rgba(INK, .9); ctx.fillText(v.text, OW / 2, y);
  ctx.restore();
  if (p >= 1 && t <= t1) BOXES.push({ id: v.id, text: v.text, x0, y0: y - size * .8, x1: x0 + w, y1: y + size * .25 });
}
const END = [
  { text: 'Hablemos.', y: 2990, size: 230, t0: 19.75, d: .9, weight: 700 },
  { text: '@greglopez.studio', y: 3165, size: 140, t0: 20.45, d: .8, weight: 700 },
  { text: 'Reels animados para comercios · Gràcia', y: 3290, size: 92, t0: 21.0, d: .8, weight: 500 },
];
function endCard(t, cam) {
  for (const e of END) {
    const p = seg(t, e.t0, e.t0 + e.d); if (p <= 0) continue;
    const w = handwrite(ctx, e.text, 1200, e.y, e.size, p, { font: 'Caveat', weight: e.weight, align: 'center', alpha: e.size < 100 ? .8 : .93 });
    if (p >= 1) { const a = toScreen(cam, 1200 - w / 2, e.y - e.size * .72), b = toScreen(cam, 1200 + w / 2, e.y + e.size * .22); BOXES.push({ id: 'end_' + e.size, text: e.text, x0: a[0], y0: a[1], x1: b[0], y1: b[1] }); }
  }
  // a terracotta underline under "Hablemos."
  const p = seg(t, 20.45, 20.9); if (p > 0) drawPen(ctx, penStroke([[860, 3030], [1050, 3042], [1250, 3036], [1470, 3026]], { w: 7, wob: 2, seed: 88, over: 6 }), eo(p), TERRA, .9);
}

function render(t) {
  BOXES = [];
  const cam = camera(t);
  comp(cam, t);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.drawImage(glc, 0, 0);
  ctx.setTransform(cam.z, 0, 0, cam.z, OW / 2 - cam.z * cam.cx, OH / 2 - cam.z * cam.cy);
  for (const s of SH) reel(s, t);
  signs(t, cam);
  if (visible(t)) {
    const G = greg(t), sd = 70 + G.strip * 7;
    const prims = figure(GREG, G.pose, G.place, { seed: sd, boil: boilOf(t) });
    const all = [...prims, ...headPrims(prims.head, FIG_S, sd + 300 + boilOf(t) * 3)];
    const col = clamp((t - .55) / .5), clip = col < 1 ? bloomClip(G.place.x, G.place.y - FIG_S * .5, FIG_S * 1.1 * eo(col), 3) : null;
    shadow(G.place.x, G.place.y, FIG_S, .32 * col);
    drawPrims(ctx, all, { color: col, ink: inkProgress(all, t, .05, .7), clip });
  }
  endCard(t, cam);
  // paper grain over everything on the page
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = toothPat; ctx.setTransform(cam.z * .8, 0, 0, cam.z * .8, OW / 2 - cam.z * cam.cx, OH / 2 - cam.z * cam.cy);
  ctx.fillRect((cam.cx - 700 / cam.z) / .8, (cam.cy - 1100 / cam.z) / .8, 1400 / cam.z / .8, 2200 / cam.z / .8); ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!q.has('nosub')) for (const v of VO) if (v.sub) subtitle(v, t);
}

// ---------------- sound events ----------------
const EV = [];
for (const st of STEPS) { const t = st.t; EV.push({ t, type: 'step', pan: +clamp((toScreen(camera(t), st.x, 0)[0] / OW - .5) * 1.4, -1, 1).toFixed(2) }); }
EV.push({ t: 0, type: 'strokes', data: world.strokes });
for (const s of SH) EV.push({ t: +(s.tw - .1).toFixed(3), type: 'bloom', id: s.id }, { t: +(s.tw + .15).toFixed(3), type: 'reel', id: s.id }, { t: +(s.tw + .05).toFixed(3), type: 'write', d: s.name.length > 10 ? .8 : .45 });
for (const e of END) EV.push({ t: e.t0, type: 'write', d: e.d });
EV.push({ t: .55, type: 'bloom', id: 'greg' }, { t: 10.35, type: 'swoop' }, { t: 17.65, type: 'wave' }, { t: 18.9, type: 'pageBloom' }, { t: 20.45, type: 'underline' });
for (const v of VO) EV.push({ t: v.t0, type: 'vo', id: v.id });

window.DUR = DUR;
window.EV = EV;
window.render = render;
window.TEXTS = t => { render(t); return BOXES.slice(); };
window.READY = true;
