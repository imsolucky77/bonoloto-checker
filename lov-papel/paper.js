// Paper cut-out engine (Canvas 2D): shapes with slightly irregular cut edges, paper fibre texture, cast shadows,
// stop-motion timing (motion stepped at 12 fps, each piece "boils" a little on every step).
export const TAU = Math.PI * 2, FPS_SM = 12;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const eio = u => u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
export const eo = u => 1 - (1 - u) ** 3;
export const back = u => { const c = 1.9; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; };
export const step = t => Math.floor(t * FPS_SM) / FPS_SM;          // stop-motion clock
export const hash = (a, b = 0) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const ramp = (t, a, d) => clamp((t - a) / d);
export const FONT = 'Instrument Sans';

// ---------- shapes (arrays of [x, y]) ----------
export const circ = (cx, cy, r, n = 56) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * TAU) * r, cy + Math.sin(i / n * TAU) * r]);
export const ellp = (cx, cy, rx, ry, n = 56, rot = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]; });
export const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export function rrect(x, y, w, h, r, n = 6) {
  const P = []; r = Math.min(r, w / 2, h / 2);
  for (const [cx, cy, a0] of [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]])
    for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return P;
}
export function blob(cx, cy, r, seed, k = .12, n = 40) {
  return Array.from({ length: n }, (_, i) => { const a = i / n * TAU; const m = 1 + k * (Math.sin(a * 2 + seed) * .6 + Math.sin(a * 3 + seed * 1.7) * .4 + Math.sin(a * 5 + seed * 2.3) * .25); return [cx + Math.cos(a) * r * m, cy + Math.sin(a) * r * m]; });
}
export const move = (P, dx, dy) => P.map(([x, y]) => [x + dx, y + dy]);
export const scale = (P, cx, cy, s, sy = s) => P.map(([x, y]) => [cx + (x - cx) * s, cy + (y - cy) * sy]);

// cut edges: subdivide and nudge each point along the edge normal (scissors are never perfect)
const CUT = new Map();
export function cut(P, seed = 1, amt = 1.6, seg = 14) {
  const key = seed + ':' + P.length + ':' + P[0][0].toFixed(1) + ':' + P[0][1].toFixed(1) + ':' + P[1][0].toFixed(1);
  if (CUT.has(key)) return CUT.get(key);
  const out = [];
  for (let i = 0; i < P.length; i++) {
    const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % P.length], L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / seg)), nx = -(y1 - y0) / (L || 1), ny = (x1 - x0) / (L || 1);
    for (let k = 0; k < n; k++) { const u = k / n, j = (hash(seed * 131 + i, k) - .5) * 2 * amt; out.push([x0 + (x1 - x0) * u + nx * j, y0 + (y1 - y0) * u + ny * j]); }
  }
  if (CUT.size > 4000) CUT.clear(); CUT.set(key, out); return out;
}

// ---------- paper texture ----------
let PAT = null;
export function initPaper(ctx) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2600; i++) { g.globalAlpha = .05 + r() * .07; g.fillStyle = r() < .5 ? '#b9ab95' : '#d8ccb8'; g.beginPath(); g.arc(r() * 512, r() * 512, .6 + r() * 2.2, 0, TAU); g.fill(); }
  g.lineWidth = .8;
  for (let i = 0; i < 420; i++) { g.globalAlpha = .06 + r() * .08; g.strokeStyle = '#a8987e'; g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - .5) * 26; y += (r() - .5) * 26; g.lineTo(x, y); } g.stroke(); }
  g.globalAlpha = 1; PAT = ctx.createPattern(c, 'repeat');
}
function pathOf(ctx, P) { ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.closePath(); }

// one paper piece. o.z = height above the sheet below (shadow size), o.seed for the cut, o.holes = list of shapes cut out of it
export function paper(ctx, P, col, o = {}) {
  const z = o.z ?? 1, seed = o.seed ?? 1, C = o.raw ? P : cut(P, seed, o.cut ?? 1.6);
  const H = (o.holes || []).map(h => o.raw ? h : cut(h, seed + 7, o.cut ?? 1.6));
  const draw = () => { pathOf(ctx, C); for (const h of H) { ctx.moveTo(h[h.length - 1][0], h[h.length - 1][1]); for (let i = h.length - 2; i >= 0; i--) ctx.lineTo(h[i][0], h[i][1]); ctx.closePath(); } };
  ctx.save();
  if (z > 0) { ctx.shadowColor = `rgba(45,28,12,${o.sa ?? .34})`; ctx.shadowBlur = 5 + 7 * z; ctx.shadowOffsetX = 2.5 * z; ctx.shadowOffsetY = 5 * z; }
  ctx.fillStyle = col; ctx.globalAlpha *= o.a ?? 1; draw(); ctx.fill('evenodd');
  ctx.restore();
  if (o.tex !== false && PAT) { ctx.save(); draw(); ctx.clip('evenodd'); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha *= (o.a ?? 1) * (o.texA ?? .9); ctx.fillStyle = PAT; ctx.fillRect(-2000, -2000, 5000, 6000); ctx.restore(); }
  if (o.edge !== false) { ctx.save(); draw(); ctx.strokeStyle = `rgba(255,255,255,${o.ea ?? .22})`; ctx.lineWidth = 1.6; ctx.globalAlpha *= o.a ?? 1; ctx.stroke(); ctx.restore(); }
}
// a strip / line of paper (thin piece along a polyline)
export function strip(ctx, pts, w, col, o = {}) {
  const L = [], R = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ww = (typeof w === 'function' ? w(i / (pts.length - 1)) : w) / 2;
    L.push([pts[i][0] - dy / l * ww, pts[i][1] + dx / l * ww]); R.push([pts[i][0] + dy / l * ww, pts[i][1] - dx / l * ww]);
  }
  paper(ctx, [...L, ...R.reverse()], col, { cut: .8, ...o });
}
// cut-out letters: text with a cast shadow and the paper texture
export function ptext(ctx, s, x, y, size, col, o = {}) {
  ctx.save(); ctx.font = `${o.w ?? 650} ${size}px "${FONT}"`; ctx.textAlign = o.align ?? 'center'; ctx.textBaseline = 'alphabetic';
  if ((o.z ?? 1) > 0) { const z = o.z ?? 1; ctx.shadowColor = 'rgba(45,28,12,.32)'; ctx.shadowBlur = 4 + 5 * z; ctx.shadowOffsetX = 2 * z; ctx.shadowOffsetY = 4 * z; }
  ctx.fillStyle = col; if (o.ls) ctx.letterSpacing = o.ls + 'px'; ctx.fillText(s, x, y); ctx.restore();
  const w = (() => { ctx.save(); ctx.font = `${o.w ?? 650} ${size}px "${FONT}"`; if (o.ls) ctx.letterSpacing = o.ls + 'px'; const m = ctx.measureText(s).width; ctx.restore(); return m; })();
  return w;
}
// a group transform with stop-motion boil: every 1/12 s each group shifts by a hair
export function grp(ctx, t, seed, x, y, rot = 0, s = 1, f, boil = 1) {
  const k = Math.floor(t * FPS_SM), bx = (hash(seed, k) - .5) * 2.4 * boil, by = (hash(seed + 3, k) - .5) * 2.4 * boil, br = (hash(seed + 5, k) - .5) * .008 * boil;
  ctx.save(); ctx.translate(x + bx, y + by); ctx.rotate(rot + br); ctx.scale(s, s); f(); ctx.restore();
}
