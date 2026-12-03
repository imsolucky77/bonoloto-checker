// 2D overlay: every word of the film is printed on a paper card that drops in on strings (as in a pop-up book's title signs).
import { clamp, seg, back, ei, eo, eio } from './engine/lib.js';
import { cv, finishCut } from './engine/paper.js';
import { B, rosette } from './art.js';

export const W = 1080, H = 1920;
const cache = new Map();
const STY = {
  hook: { bg: '#fffdf7', ink: B.noche, font: '700 66px Poppins', sub: '600 40px Poppins', lh: 1.18, gold: false },
  title: { bg: B.rosa, ink: B.noche, font: '600 88px Cormorant', sub: 'italic 600 54px Cormorant', lh: 1.08, gold: true },
  dark: { bg: B.noche, ink: B.oroC, font: '600 96px Cormorant', sub: 'italic 600 56px Cormorant', lh: 1.08, gold: true },
  choc: { bg: '#2a1810', ink: B.oroC, font: '600 88px Cormorant', sub: 'italic 600 54px Cormorant', lh: 1.08, gold: true },
};
// a card canvas (with white border + cardboard edge + grain), cached
function card(key, st, lines, sub, minW = 0) {
  const k = key + st + lines.join('|') + (sub || ''); if (cache.has(k)) return cache.get(k);
  const S = STY[st], m = cv(10, 10).getContext('2d'); m.font = S.font;
  const fs = parseInt(S.font.match(/(\d+)px/)[1]), sfs = parseInt(S.sub.match(/(\d+)px/)[1]);
  let tw = Math.max(...lines.map(l => m.measureText(l).width)); if (sub) { m.font = S.sub; tw = Math.max(tw, m.measureText(sub).width); }
  const pw = Math.max(minW, tw + 120), ph = lines.length * fs * S.lh + (sub ? sfs * 1.35 : 0) + 84, pad = 30;
  const c = cv(pw + pad * 2, ph + pad * 2), x = c.getContext('2d'); x.translate(pad, pad);
  x.beginPath(); x.roundRect(0, 0, pw, ph, 18); x.fillStyle = S.bg; x.fill();
  if (S.gold) { x.strokeStyle = B.oro; x.lineWidth = 6; x.beginPath(); x.roundRect(14, 14, pw - 28, ph - 28, 10); x.stroke(); x.lineWidth = 2; x.beginPath(); x.roundRect(24, 24, pw - 48, ph - 48, 6); x.stroke();
    for (const [a, b] of [[24, 24], [pw - 24, 24], [24, ph - 24], [pw - 24, ph - 24]]) rosette(x, a, b, 16, B.oro); }
  else { x.strokeStyle = '#3a2a24'; x.lineWidth = 7; x.beginPath(); x.roundRect(0, 0, pw, ph, 18); x.stroke(); }
  x.fillStyle = S.ink; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = S.font;
  lines.forEach((l, i) => x.fillText(l, pw / 2, 42 + fs * .82 + i * fs * S.lh));
  if (sub) { x.font = S.sub; x.fillStyle = st === 'title' ? B.oro : S.ink; x.globalAlpha = st === 'title' ? 1 : .85; x.fillText(sub, pw / 2, 42 + fs * .82 + (lines.length - 1) * fs * S.lh + sfs * 1.3); x.globalAlpha = 1; }
  const out = finishCut(c, 12, { grainA: .55 }); cache.set(k, out); return out;
}
// one hanging sign: drops on two strings with a spring and a swing, leaves upwards
function hang(ctx, t, s, img, cx, top) {
  if (t < s.t0 || t > s.t1 + .3) return null;
  const kin = back(seg(t, s.t0, s.t0 + .32), 1.5), kout = ei(seg(t, s.t1, s.t1 + .28));
  const y = top - (1 - kin) * (top + img.height) - kout * (top + img.height + 80);
  const dt = t - s.t0, ang = Math.sin(dt * 8) * .05 * Math.exp(-dt * 3) + Math.sin(t * 1.3 + s.t0) * .006;
  ctx.save(); ctx.translate(cx, y);
  // strings from the top of the frame
  ctx.strokeStyle = 'rgba(70,52,40,.9)'; ctx.lineWidth = 3;
  for (const sx of [-.32, .32]) { const px = sx * img.width * Math.cos(ang), py = sx * img.width * Math.sin(ang); ctx.beginPath(); ctx.moveTo(px, -y - 20); ctx.lineTo(px, py + 34); ctx.stroke(); }
  ctx.rotate(ang);
  const sk = s.flip != null ? flipScale(t, s.flip) : 1;
  ctx.scale(1, Math.max(.02, Math.abs(sk)));
  ctx.shadowColor = 'rgba(20,10,5,.35)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 14;
  ctx.drawImage(img, -img.width / 2, 0);
  ctx.restore();
  return { x0: cx - img.width / 2, y0: y, x1: cx + img.width / 2, y1: y + img.height };
}
const flipScale = (t, ft) => { const k = seg(t, ft - .12, ft + .12); return Math.cos(k * Math.PI); };   // slat flip: 1 → 0 → −1 (shown as 1 again with the new face)

export function drawSigns(ctx, t, SIGNS) {
  const boxes = [];
  for (const s of SIGNS) {
    if (t < s.t0 || t > s.t1 + .3) continue;
    const useB = s.flip != null && t >= s.flip && s.linesB;
    const img = card(s.id, s.style, useB ? s.linesB : s.lines, useB ? s.subB : s.sub, s.minW || 0);
    const b = hang(ctx, t, s, img, s.x ?? W / 2, s.y);
    const flipping = s.flip != null && Math.abs(t - s.flip) < .12;
    if (b && b.y0 >= 0 && !flipping) boxes.push({ id: s.id + (useB ? 'B' : ''), text: (useB ? s.linesB : s.lines).join(' ') + ((useB ? s.subB : s.sub) ? ' ' + (useB ? s.subB : s.sub) : ''), x0: b.x0 + 20, y0: b.y0 + 20, x1: b.x1 - 20, y1: b.y1 - 20, t0: s.t0 });
  }
  return boxes;
}
// the 1/4 counter: a round gold medal on a string, its face flips like a slat
export function drawCounter(ctx, t, C) {
  if (t < C.t0 || t > C.t1 + .3) return null;
  let n = 1; for (let i = 0; i < C.flips.length; i++) if (t >= C.flips[i]) n = i + 2;
  const key = 'ctr' + n; let img = cache.get(key);
  if (!img) {
    const c = cv(230, 230), x = c.getContext('2d');
    x.beginPath(); x.arc(115, 115, 84, 0, Math.PI * 2); x.fillStyle = B.noche; x.fill(); x.lineWidth = 8; x.strokeStyle = B.oroC; x.stroke();
    x.beginPath(); x.arc(115, 115, 70, 0, Math.PI * 2); x.lineWidth = 2; x.stroke();
    x.fillStyle = B.oroC; x.font = '700 64px Poppins'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${n}/4`, 115, 120);
    img = finishCut(c, 10, { grainA: .5 }); cache.set(key, img);
  }
  const fl = C.flips.find(f => t > f - .12 && t < f + .12);
  const s = { t0: C.t0, t1: C.t1, flip: fl };
  hang(ctx, t, s, img, C.x, C.y);
  return { id: 'ctr', text: `${n}/4` };
}
// gold button that beats
export function drawButton(ctx, t, Bt) {
  if (t < Bt.t0) return null;
  let img = cache.get('btn');
  if (!img) {
    const c = cv(720, 210), x = c.getContext('2d'); x.translate(30, 30);
    const g = x.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, B.oroC); g.addColorStop(1, B.oro);
    x.beginPath(); x.roundRect(0, 0, 660, 150, 75); x.fillStyle = g; x.fill(); x.lineWidth = 6; x.strokeStyle = '#7a5a2a'; x.stroke();
    x.fillStyle = B.noche; x.font = '700 76px Cormorant'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Encarga el tuyo', 330, 80);
    img = finishCut(c, 10, { grainA: .45 }); cache.set('btn', img);
  }
  const k = back(seg(t, Bt.t0, Bt.t0 + .35), 2.2);
  const beat = Bt.beats.reduce((a, b0) => Math.max(a, Math.exp(-Math.max(0, t - b0) * 9) * (t >= b0 ? 1 : 0)), 0);
  const s = k * (1 + .06 * beat);
  ctx.save(); ctx.translate(Bt.x, Bt.y); ctx.scale(s, s); ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 12;
  ctx.drawImage(img, -img.width / 2, -img.height / 2); ctx.restore();
  return k >= 1 ? { id: 'btn', text: 'Encarga el tuyo', x0: Bt.x - 320, y0: Bt.y - 70, x1: Bt.x + 320, y1: Bt.y + 70, t0: Bt.t0 } : null;
}
