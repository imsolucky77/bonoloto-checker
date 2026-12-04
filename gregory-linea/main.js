import { buildPath, headAt, posAt } from './geom.js';
import { SEGS, SIGNS } from './drawing.js';
import { prepare, drawLine, drawBlots } from './ink.js';
import { makePaper, drawPaper, vignette, makeTooth, drawTooth } from './paper.js';
import { DUR, VO, END } from './story.js';
import { subtitle, endCard, sign, BOXES, resetBoxes } from './subs.js';
import { camAt, worldToScreen, BASE } from './cam.js';
import { CAM } from './shots.js';
import { penShadow } from './hands.js';
import { clamp } from '/core/lib.js';

const q = new URLSearchParams(location.search);
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const W = cv.width, H = cv.height;
await document.fonts.load('500 40px Caveat'); await document.fonts.load('700 40px Caveat'); await document.fonts.load('80px Sacramento');

const P = prepare(buildPath(SEGS));
const paper = makePaper(), tooth = makeTooth();
window.PATH = P;
const NOSUB = q.has('nosub') || q.has('clean');

function camFor(t) {
  let cam = camAt(P, CAM, t, W, H);
  const fixed = (x, y, z) => ({ cx: x, cy: y, k: BASE * z, r: 0, z });
  if (q.get('cam')) cam = fixed(...q.get('cam').split(',').map(Number));
  if (q.get('cams')) { const L = q.get('cams').split(';'); cam = fixed(...L[Math.min(L.length - 1, Math.floor(t))].split(',').map(Number)); }
  return cam;
}
// time the pen passes a shop's cornice ≈ when its sign is written
const signT = SIGNS.map(s => { let best = 1e9, bt = 0; for (let i = 0; i < P.N; i += 3) { const d = Math.hypot(P.X[i] - s.x, P.Y[i] - (s.y - 42 - (s.small ? 30 : 0))); if (d < best) { best = d; bt = P.T[i]; } } return bt; });

function render(t) {
  resetBoxes();
  const cam = camFor(t);
  const M = worldToScreen(cam, W, H);
  drawPaper(ctx, paper, cam, W, H);
  const head = q.has('all') ? P.N - 1 : headAt(P, t);
  if (t >= P.T[0] || q.has('all')) drawLine(ctx, P, head, M, cam.k);
  drawBlots(ctx, P, q.has('all') ? 999 : t, M, cam.k);
  SIGNS.forEach((s, i) => sign(ctx, s, q.has('all') ? 0 : signT[i] + .15, t, M, cam.k));
  drawTooth(ctx, tooth, cam, W, H);
  vignette(ctx, W, H);
  if (!q.has('nopen') && !q.has('all')) {
    const tip = M(...posAt(P, head));
    const lift = t < P.T[0] ? clamp((P.T[0] - t) / 0.8) : t > P.T[P.N - 1] ? clamp((t - P.T[P.N - 1]) / 0.8) : 0;
    const appear = clamp((t - 0.15) / 0.6) * (1 - clamp((t - P.T[P.N - 1] - .6) / .8));
    if (appear > 0) penShadow(ctx, tip, [0.56, 0.83], cam.k, { lift, alpha: appear * .6 });
  }
  if (!NOSUB) {
    for (const v of VO) if (v.sub) subtitle(ctx, v.text, v.sub[0], v.sub[1], t, W, H, { y: 1490, size: 60, id: v.id });
    endCard(ctx, END, t, W, H);
  }
}

// events for the mix: pen-speed track at 200 Hz, corners, first touch, narration, segment starts
function events() {
  const ev = [], track = [];
  for (let t = 0; t <= DUR; t += 0.005) {
    const h = headAt(P, t), i = Math.floor(h), cam = camAt(P, CAM, t, W, H), M = worldToScreen(cam, W, H);
    const p = M(...posAt(P, h)); const seg = P.segs[P.SEG[i]];
    const moving = t >= P.T[0] && t <= P.T[P.N - 1];
    track.push([+t.toFixed(3), moving ? Math.round(P.V[i]) : 0, +(p[0] / W).toFixed(3), seg.style, 0]);
  }
  ev.push({ t: 0, type: 'track', data: track });
  const corners = [];
  for (let i = 8; i < P.N - 8; i++) {
    if (P.TURN[i] < 0.5) continue;
    let isMin = true; for (let j = -6; j <= 6; j++) if (P.V[i + j] < P.V[i]) { isMin = false; break; }
    if (isMin && (!corners.length || P.T[i] - corners.at(-1).t > 0.12)) corners.push({ t: +P.T[i].toFixed(3), seg: P.segs[P.SEG[i]].id, turn: +P.TURN[i].toFixed(2) });
  }
  ev.push({ t: 0, type: 'corners', data: corners });
  ev.push({ t: P.T[0], type: 'tap' });
  ev.push({ t: P.T[P.N - 1], type: 'lift' });
  VO.forEach(v => ev.push({ t: v.t0, type: 'vo', id: v.id }));
  P.segs.forEach(s => ev.push({ t: s.t[0], type: 'seg', id: s.id, t1: s.t[1] }));
  return ev;
}

window.DUR = DUR;
window.EV = events();
window.render = render;
window.TEXTS = t => { render(t); return BOXES.slice(); };
window.READY = true;
