// Written-on text: handwritten Caveat subtitles near the bottom (inside the safe zone), shop signs written on the facades,
// the end card written on the blank paper under the studio. A paper-coloured halo keeps letters clear of the ink line.
import { clamp, ss } from '/core/lib.js';
const INK = 'rgba(29,26,23,';
export let BOXES = [];
export function resetBoxes() { BOXES = []; }
function halo(ctx, text, x, y, w) { ctx.strokeStyle = 'rgba(244,239,228,0.92)'; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.filter = 'blur(3px)'; ctx.strokeText(text, x, y); ctx.filter = 'none'; }

export function subtitle(ctx, text, t0, t1, t, W, H, opt = {}) {
  if (t < t0 - 0.01 || t > t1 + 0.25) return;
  const size = opt.size || 46, y = opt.y ?? H - 100;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.font = `600 ${size}px Caveat`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const w = ctx.measureText(text).width, x0 = W / 2 - w / 2;
  const wt = Math.min(0.45, 0.15 + text.length * 0.01), write = clamp((t - t0) / wt);
  ctx.globalAlpha = 1 - clamp((t - t1) / 0.25);
  ctx.beginPath(); ctx.rect(x0 - 24, y - size * 1.3, (w + 48) * ss(write), size * 2); ctx.clip();
  halo(ctx, text, W / 2, y, 14);
  ctx.fillStyle = INK + '0.86)'; ctx.fillText(text, W / 2, y);
  ctx.restore();
  if (write >= 1 && t <= t1) BOXES.push({ id: opt.id || text, text, x0, y0: y - size * .8, x1: x0 + w, y1: y + size * .25 });
}

// a shop sign written in the band above the awning, in paper space
export function sign(ctx, s, t0, t, M, k) {
  if (t < t0) return;
  const [x, y] = M(s.x, s.y), size = (s.small ? 30 : 46) * k;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.font = `700 ${size}px Caveat`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(s.text).width, write = clamp((t - t0) / .5);
  ctx.beginPath(); ctx.rect(x - w / 2 - 10, y - size, (w + 20) * ss(write), size * 2); ctx.clip();
  ctx.fillStyle = INK + '0.88)'; ctx.fillText(s.text, x, y);
  ctx.restore();
}

// end card, on the blank paper under the studio
export function endCard(ctx, E, t, W, H) {
  if (t < E.t0) return;
  const x = W / 2, y = 1250;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const a1 = clamp((t - E.t0) / 1.0), a2 = clamp((t - E.t0 - .8) / .7), a3 = clamp((t - E.t0 - 1.4) / .6);
  ctx.font = '120px Sacramento';
  let w = ctx.measureText('Hablemos').width;
  ctx.save(); ctx.beginPath(); ctx.rect(x - w / 2 - 30, y - 150, (w + 60) * a1, 220); ctx.clip();
  halo(ctx, 'Hablemos', x, y, 16); ctx.fillStyle = INK + '0.92)'; ctx.fillText('Hablemos', x, y); ctx.restore();
  if (a1 >= 1) BOXES.push({ id: 'end1', text: 'Hablemos', x0: x - w / 2, y0: y - 90, x1: x + w / 2, y1: y + 20 });
  ctx.font = '700 76px Caveat'; w = ctx.measureText('@greglopez.studio').width;
  ctx.save(); ctx.beginPath(); ctx.rect(x - w / 2 - 20, y + 40, (w + 40) * ss(a2), 120); ctx.clip();
  halo(ctx, '@greglopez.studio', x, y + 120, 14); ctx.fillStyle = 'rgba(29,26,23,0.92)'; ctx.fillText('@greglopez.studio', x, y + 120); ctx.restore();
  if (a2 >= 1) BOXES.push({ id: 'end2', text: '@greglopez.studio', x0: x - w / 2, y0: y + 60, x1: x + w / 2, y1: y + 140 });
  ctx.globalAlpha = a3; ctx.font = '500 40px Caveat'; ctx.fillStyle = INK + '0.7)';
  ctx.fillText('Reels animados para comercios · Gràcia, Barcelona', x, y + 190);
  ctx.restore();
}
