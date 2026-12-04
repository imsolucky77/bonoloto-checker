// Whiteboard engine: strokes that draw themselves (a pencil follows the tip), marker fills swept in, handwritten text
// written left to right, emoji that pop, a light "boil" (the line redrawn by hand 8 times a second).
export const INK = '#1d1d1f', PAPER = '#fbf8f1';
export const COL = { rojo: '#e63946', rosa: '#ff5d8f', verde: '#2a9d8f', naranja: '#f4a261', azul: '#457b9d', bA: '#004d98', bG: '#a50044', amarillo: '#f6d33c', gris: '#8d8d92', piel: '#f2d2b6', beige: '#d8c3a0', castano: '#7b4a2a' };
export const FONT = '"Patrick Hand"', EMOJI = '"Noto Color Emoji"';
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const eo = t => 1 - Math.pow(1 - clamp(t), 3);
export const back = t => { t = clamp(t); const c = 2.2; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// ---------- shapes (point lists) ----------
export const ln = (x1, y1, x2, y2) => [[x1, y1], [x2, y2]];
export function ell(cx, cy, rx, ry, a0 = -Math.PI / 2, a1 = a0 + TAU, n = 44, rf) { const P = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), k = rf ? rf(a) : 1; P.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); } return P; }
export function rr(x, y, w, h, r) { const P = [], c = (cx, cy, a0) => { for (let i = 0; i <= 6; i++) { const a = a0 + i / 6 * Math.PI / 2; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  c(x + w - r, y + r, -Math.PI / 2); c(x + w - r, y + h - r, 0); c(x + r, y + h - r, Math.PI / 2); c(x + r, y + r, Math.PI); P.push(P[0]); return P; }
export function bz(p0, p1, p2, p3, n = 24) { const P = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; P.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); } return P; }
export const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
export function arrow(x1, y1, x2, y2, h = 22) { const a = Math.atan2(y2 - y1, x2 - x1); return [ln(x1, y1, x2, y2), [[x2 - Math.cos(a - .45) * h, y2 - Math.sin(a - .45) * h], [x2, y2], [x2 - Math.cos(a + .45) * h, y2 - Math.sin(a + .45) * h]]]; }
function resample(P, step) { const out = [P[0]]; let carry = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = step - carry; while (d <= L) { const k = d / L; out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); d += step; } carry = L - (d - step); } const last = P[P.length - 1]; if (Math.hypot(last[0] - out.at(-1)[0], last[1] - out.at(-1)[1]) > .5) out.push(last); return out; }

// ---------- builder ----------
let SEED = 1;
export class Board {
  constructor() { this.items = []; this.t = 0; this.k = 1; }
  at(t) { this.t = t; return this; }
  wait(dt) { this.t += dt; return this; }
  add(it) { this.items.push(it); return it; }
  s(pts, o = {}) {           // stroke
    const R = rng(SEED++), w = o.w ?? 4.5;
    let P = resample(pts, 5);
    const ph = R() * 9, amp = o.wob ?? 1.2;
    P = P.map(([x, y], i) => { const k = i * .05 + ph; return [x + Math.sin(k * 1.3) * amp * .6, y + Math.cos(k * .9) * amp * .6]; });
    const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const L = S.at(-1) || 1, d = (o.d ?? clamp(L / 1500, .1, .8)) * this.k;
    const boil = [0, 1, 2].map(() => P.map(() => [(R() - .5) * 1.5, (R() - .5) * 1.5]));
    const it = this.add({ k: 's', P, S, L, w, col: o.col ?? INK, t0: o.t0 ?? this.t, d, boil, t1: o.t1, alpha: o.a ?? 1, dash: o.dash });
    if (o.t0 === undefined) this.t += d * (o.adv ?? .9);
    return it;
  }
  ss(list, o = {}) { return list.map(p => this.s(p, o)); }
  f(poly, col, o = {}) {     // marker fill, swept in from the left
    const it = this.add({ k: 'f', poly, col, a: o.a ?? .85, t0: o.t0 ?? this.t, d: (o.d ?? .3) * this.k, t1: o.t1, stripes: o.stripes, angle: o.angle ?? -.35 });
    if (o.t0 === undefined) this.t += (o.adv ?? .08) * this.k;
    return it;
  }
  tx(text, x, y, o = {}) {   // handwritten text
    const d = o.d ?? clamp(text.length * .04, .25, 1.3);
    const it = this.add({ k: 't', text, x, y, size: o.size ?? 48, col: o.col ?? INK, align: o.align ?? 'center', t0: o.t0 ?? this.t, d, t1: o.t1, font: o.font ?? FONT, rot: o.rot ?? 0, check: o.check ?? true, white: o.white });
    if (o.t0 === undefined) this.t += d * (o.adv ?? .95);
    return it;
  }
  em(ch, x, y, size, o = {}) {
    const it = this.add({ k: 'e', ch, x, y, size, t0: o.t0 ?? this.t, t1: o.t1, rot: o.rot ?? 0, wig: o.wig ?? 0 });
    if (o.t0 === undefined) this.t += o.adv ?? .15;
    return it;
  }
  fn(draw, o = {}) { return this.add({ k: 'fn', draw, t0: o.t0 ?? this.t, t1: o.t1 }); }
}

// ---------- drawing ----------
const pathPoly = (ctx, P) => { ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); };
export function fadeOf(it, t) { return it.t1 === undefined ? 1 : 1 - clamp((t - it.t1) / .2); }
export function drawItem(ctx, it, t, boilK, boxes, M) {
  if (t < it.t0) return null;
  const u = it.k === 'e' || it.k === 'fn' ? 1 : clamp((t - it.t0) / it.d), fade = fadeOf(it, t);
  if (fade <= 0) return null;
  ctx.save(); ctx.globalAlpha *= fade;
  let tip = null;
  if (it.k === 's') {
    const end = it.L * u, B = it.boil[boilK % 3];
    ctx.strokeStyle = it.col; ctx.lineWidth = it.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha *= it.alpha;
    if (it.dash) ctx.setLineDash(it.dash);
    ctx.beginPath(); let last = null;
    for (let i = 0; i < it.P.length; i++) {
      let [x, y] = it.P[i]; x += B[i][0]; y += B[i][1];
      if (it.S[i] > end) { const a = it.P[i - 1], k = (end - it.S[i - 1]) / (it.S[i] - it.S[i - 1] || 1); x = lerp(a[0] + B[i - 1][0], x, k); y = lerp(a[1] + B[i - 1][1], y, k); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); last = [x, y]; break; }
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); last = [x, y];
    }
    ctx.stroke();
    if (u < 1) tip = last;
  } else if (it.k === 'f') {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of it.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const h = y1 - y0, sweep = x0 - h * .4 + (x1 - x0 + h * .8) * ss(u);
    ctx.beginPath(); ctx.moveTo(x0 - h, y0 - 10); ctx.lineTo(sweep + h * .2, y0 - 10); ctx.lineTo(sweep - h * .2, y1 + 10); ctx.lineTo(x0 - h, y1 + 10); ctx.closePath(); ctx.clip();
    pathPoly(ctx, it.poly); ctx.closePath();
    if (it.stripes) { ctx.save(); ctx.clip(); const sw = it.stripes.w; let k = 0; for (let x = x0 - 2; x < x1 + 2; x += sw, k++) { ctx.fillStyle = it.stripes.cols[k % it.stripes.cols.length]; ctx.globalAlpha = it.a * fade; ctx.fillRect(x, y0 - 2, sw + .6, h + 4); } ctx.restore(); }
    else { ctx.fillStyle = it.col; ctx.globalAlpha *= it.a; ctx.fill(); }
  } else if (it.k === 't') {
    ctx.font = `${it.size}px ${it.font}`; ctx.textBaseline = 'alphabetic';
    const w = ctx.measureText(it.text).width, xl = it.align === 'center' ? it.x - w / 2 : it.align === 'right' ? it.x - w : it.x;
    ctx.translate(it.x, it.y); ctx.rotate(it.rot); ctx.translate(-it.x, -it.y);
    ctx.translate((boilK % 3 - 1) * .5, ((boilK + 1) % 3 - 1) * .4);
    ctx.beginPath(); ctx.rect(xl - 10, it.y - it.size * 1.3, (w + 20) * u, it.size * 1.9); ctx.clip();
    if (it.white) { ctx.strokeStyle = PAPER; ctx.lineWidth = 10; ctx.lineJoin = 'round'; ctx.strokeText(it.text, xl, it.y); }
    ctx.fillStyle = it.col; ctx.fillText(it.text, xl, it.y);
    if (u < 1) tip = [xl + w * u, it.y - it.size * .25];
    else if (it.check && boxes && fade >= 1) { const a = M(xl, it.y - it.size * .78), b = M(xl + w, it.y + it.size * .22); boxes.push({ id: it.text.slice(0, 18) + '@' + it.t0.toFixed(1), text: it.text, x0: a[0], y0: a[1], x1: b[0], y1: b[1] }); }
  } else if (it.k === 'e') {
    const p = clamp((t - it.t0) / .32), sc = back(p);
    if (sc > 0) { ctx.translate(it.x, it.y); ctx.rotate(it.rot + (it.wig ? Math.sin(t * 9) * it.wig : 0)); ctx.scale(sc, sc); ctx.font = `${it.size}px ${EMOJI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.ch, 0, 0); }
  } else if (it.k === 'fn') it.draw(ctx, t, boilK);
  ctx.restore();
  return tip;
}
// the pencil (✏️ drawn): tip at p, leaning right
export function pencil(ctx, p, k = 1) {
  ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(-.75); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(18, 30, 10, 60, -.4, 0, TAU); ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(-11, -210, 22, 170);
  ctx.fillStyle = '#e0a93a'; ctx.fillRect(4, -210, 7, 170);
  ctx.fillStyle = '#c9cbd1'; ctx.fillRect(-11, -232, 22, 22);
  ctx.fillStyle = '#ff8fa3'; ctx.beginPath(); ctx.moveTo(-11, -232); ctx.lineTo(-11, -248); ctx.quadraticCurveTo(0, -256, 11, -248); ctx.lineTo(11, -232); ctx.fill();
  ctx.fillStyle = '#e8c9a0'; ctx.beginPath(); ctx.moveTo(-11, -40); ctx.lineTo(11, -40); ctx.lineTo(0, -6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-4, -18); ctx.lineTo(4, -18); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(-11, -210, 22, 170); ctx.beginPath(); ctx.moveTo(-11, -40); ctx.lineTo(0, -6); ctx.lineTo(11, -40); ctx.stroke();
  ctx.restore();
}
