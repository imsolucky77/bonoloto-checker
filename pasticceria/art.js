// All paper art for "Il libro di Natale": pages (backdrop + ground) and cut-out props. Canvas2D, ink #3a2a24, white borders via finishCut.
import { mulberry, TAU } from './engine/lib.js';
import { cv, finishCut, sh, blob, crescent, paperFill, INK, GRAIN, rr } from './engine/paper.js';

export const PPM = 5200;
const LW = 9, LW2 = 5;
export const B = {
  noche: '#1E2A47', oro: '#B8955A', oroC: '#E2C280', rosa: '#F4EBE6', lav: '#E9EEF8', panBg: '#E8E1DC', azul: '#4183B8', terra: '#AE4535',
  verde: '#008C45', blanco: '#FAF8F2', rojo: '#CD212A',
};
export const FLAV = [
  { name: 'Clásico', line: 'el de toda la vida', bg: '#F7EFE0', glaze: '#F5EAD2', top: 'almond' },
  { name: 'Pistacho', line: 'crema y granillo', bg: '#DCEAC6', glaze: '#B0C870', top: 'pista' },
  { name: 'Chocolate', line: 'para los más golosos', bg: '#3A241C', glaze: '#4E2C1C', top: 'choc' },
  { name: 'Avellana', line: 'tostada y crujiente', bg: '#EED8BA', glaze: '#BA804E', top: 'hazel' },
];
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = c => Math.max(0, Math.min(255, Math.round(c * k))); return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`; };
export const lum = hex => { const n = parseInt(hex.slice(1), 16); return ((n >> 16 & 255) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114) / 255; };

// static cut-out: {c, w, h (m), ax, ay}
export function cut(wm, hm, draw, o = {}) {
  const pad = o.pad ?? 30, w = Math.ceil(wm * PPM) + pad * 2, h = Math.ceil(hm * PPM) + pad * 2;
  const c = cv(w, h), x = c.getContext('2d'); x.translate(pad, pad);
  draw(x, w - pad * 2, h - pad * 2);
  const out = o.raw ? c : finishCut(c, o.border ?? 14, o);
  return { c: out, w: w / PPM, h: h / PPM, ax: o.ax ?? .5, ay: o.ay ?? 1 - pad / h, pad };
}

// ── the brand's 8-petal rosette ──
export function rosette(x, cx, cy, r, col, lw = 0, alpha = 1) {
  x.save(); x.translate(cx, cy); x.globalAlpha = alpha; x.fillStyle = col; x.strokeStyle = col;
  for (let i = 0; i < 8; i++) {   // outer petals (pointed ovals)
    x.save(); x.rotate(i / 8 * TAU);
    x.beginPath(); x.moveTo(0, -r * .18); x.quadraticCurveTo(r * .3, -r * .55, 0, -r); x.quadraticCurveTo(-r * .3, -r * .55, 0, -r * .18); x.fill();
    x.restore();
    x.save(); x.rotate((i + .5) / 8 * TAU);   // small leaves between petals
    x.beginPath(); x.ellipse(0, -r * .62, r * .07, r * .17, 0, 0, TAU); x.fill(); x.restore();
  }
  x.beginPath(); x.arc(0, 0, r * .2, 0, TAU); x.fill();
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 8; i++) { x.save(); x.rotate(i / 8 * TAU); x.beginPath(); x.ellipse(0, -r * .55, r * .05, r * .2, 0, 0, TAU); x.fill(); x.restore(); }
  x.beginPath(); x.arc(0, 0, r * .09, 0, TAU); x.fill();
  x.globalCompositeOperation = 'source-over';
  x.lineWidth = Math.max(2, r * .03); x.beginPath(); x.arc(0, 0, r * 1.12, 0, TAU); x.setLineDash([r * .05, r * .07]); x.stroke(); x.setLineDash([]);
  x.restore();
}
// page canvases, 2048 × 1396 (BW × BD), with rosette wallpaper
export const PW = 2048, PH = 1396;
export function wallpage(bg, ros, a = .35, seed = 1, step = 300, o = {}) {
  const c = cv(PW, PH), x = c.getContext('2d'); paperFill(x, PW, PH, bg, seed, .05);
  for (let j = -1; j * step * .866 < PH + step; j++) for (let i = -1; i * step < PW + step; i++) {
    rosette(x, i * step + (j % 2 ? step / 2 : 0) + 40, j * step * .866 + 60, step * .26, ros, 0, a);
  }
  if (o.band) { x.fillStyle = o.band; x.fillRect(0, PH - 70, PW, 22); }
  if (o.frame) { x.strokeStyle = o.frame; x.lineWidth = 10; x.strokeRect(46, 46, PW - 92, PH - 92); x.lineWidth = 3; x.strokeRect(70, 70, PW - 140, PH - 140); }
  return c;
}
export function plainpage(bg, seed = 2, o = {}) {
  const c = cv(PW, PH), x = c.getContext('2d'); paperFill(x, PW, PH, bg, seed, .06);
  if (o.frame) { x.strokeStyle = o.frame; x.lineWidth = 8; x.strokeRect(46, 46, PW - 92, PH - 92); }
  if (o.slabs) {   // pavement: Barcelona "panot" slabs
    x.strokeStyle = 'rgba(70,60,55,.35)'; x.lineWidth = 4;
    for (let i = 0; i < PW; i += 120) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, PH); x.stroke(); }
    for (let j = 0; j < PH; j += 120) { x.beginPath(); x.moveTo(0, j); x.lineTo(PW, j); x.stroke(); }
    x.fillStyle = 'rgba(70,60,55,.12)';
    for (let i = 0; i < PW; i += 120) for (let j = 0; j < PH; j += 120) for (const [a, b] of [[30, 30], [90, 30], [30, 90], [90, 90]]) { x.beginPath(); x.arc(i + a, j + b, 16, 0, TAU); x.fill(); }
  }
  return c;
}
// the street backdrop: evening sky + neighbouring facades, flat
export function streetSky() {
  const c = cv(PW, PH), x = c.getContext('2d'); paperFill(x, PW, PH, '#2a3657', 4, .05);
  const bands = ['#2a3657', '#34406a', '#46507a', '#6a5f84', '#9a6f7e'];
  bands.forEach((col, i) => { x.fillStyle = col; x.fillRect(0, PH * (i / bands.length) * .9, PW, PH * .2 + 4); });
  // neighbouring buildings
  const R = mulberry(5);
  for (let i = 0; i < 9; i++) {
    const bx = i * 240 - 40, bw = 230, bh = 600 + R() * 300, col = ['#c9a27a', '#b9876a', '#d8b98e', '#a8735c'][i % 4];
    x.fillStyle = col; x.fillRect(bx, PH - bh, bw, bh); x.strokeStyle = INK; x.lineWidth = 6; x.strokeRect(bx, PH - bh, bw, bh);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) {
      const wx = bx + 40 + k * 100, wy = PH - bh + 60 + r * 140; x.fillStyle = R() < .6 ? '#ffd58a' : '#3a3a58'; x.fillRect(wx, wy, 60, 90); x.strokeRect(wx, wy, 60, 90);
      x.fillStyle = INK; x.fillRect(wx - 10, wy + 90, 80, 10);   // balcony
    }
  }
  x.save(); x.globalAlpha = .8; x.fillStyle = x.createPattern(GRAIN, 'repeat'); x.fillRect(0, 0, PW, PH); x.restore();
  return c;
}

// ── hook: a grey, sad, unbranded box; and the NO stamp ──
export function greyBox(stamped) {
  return cut(.10, .085, (x, W, H) => {
    const top = () => { x.beginPath(); x.moveTo(W * .08, H * .22); x.lineTo(W * .3, H * .04); x.lineTo(W * .98, H * .04); x.lineTo(W * .78, H * .22); x.closePath(); };
    top(); sh(x, '#b9b9b4', LW2);
    const side = () => { x.beginPath(); x.moveTo(W * .78, H * .22); x.lineTo(W * .98, H * .04); x.lineTo(W * .98, H * .8); x.lineTo(W * .78, H * .98); x.closePath(); };
    side(); sh(x, '#8f8f8a', LW2);
    rr(x, W * .02, H * .22, W * .76, H * .76, 6); sh(x, '#a6a6a1', LW);
    x.fillStyle = '#6c6c68'; x.font = `700 ${W * .1}px Poppins`; x.textAlign = 'center'; x.fillText('PANETTONE', W * .4, H * .5);
    x.fillStyle = '#8a8a86'; x.fillRect(W * .12, H * .6, W * .56, H * .05);
    for (let i = 0; i < 14; i++) { x.fillStyle = '#555'; x.fillRect(W * .5 + i * W * .016, H * .74, i % 3 ? 3 : 6, H * .14); }   // a barcode
    if (stamped) {
      x.save(); x.translate(W * .4, H * .52); x.rotate(-.18); x.strokeStyle = B.rojo; x.fillStyle = B.rojo; x.lineWidth = 12;
      x.globalAlpha = .92; rr(x, -W * .3, -H * .2, W * .6, H * .4, 18); x.stroke();
      x.font = `700 ${W * .26}px Poppins`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('NO', 0, 6);
      x.globalCompositeOperation = 'destination-out'; const R = mulberry(3); for (let i = 0; i < 90; i++) { x.beginPath(); x.arc((R() - .5) * W * .6, (R() - .5) * H * .4, 2 + R() * 6, 0, TAU); x.fill(); }   // worn ink
      x.restore();
    }
  });
}
export function stamp() {
  return cut(.06, .09, (x, W, H) => {
    blob(x, W / 2, H * .16, W * .2, H * .14, .03, 4); sh(x, '#9a6a3c', LW2 + 1);
    rr(x, W * .4, H * .25, W * .2, H * .35, 10); sh(x, '#b07a46', LW2);
    rr(x, W * .06, H * .58, W * .88, H * .2, 8); sh(x, '#7a4f2c', LW2);
    rr(x, W * .04, H * .76, W * .92, H * .2, 6); sh(x, B.rojo, LW2);
    x.fillStyle = '#fff'; x.font = `700 ${H * .15}px Poppins`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('NO', W / 2, H * .87);
  });
}

// ── photo prints (client photos placed untouched, white border + photo corners) ──
export function photoCard(img, wm, o = {}) {
  const ar = img.height / img.width, hm = wm * ar, pad = 30, bord = o.border ?? 26;
  const w = Math.ceil(wm * PPM) + pad * 2, h = Math.ceil(hm * PPM) + pad * 2;
  const c = cv(w + bord * 2, h + bord * 2 + (o.foot || 0)), x = c.getContext('2d');
  // cardboard edge, white border, the photo, corners
  x.fillStyle = '#b9ad9c'; x.fillRect(pad - 4, pad - 2, w - pad * 2 + bord * 2 + 8, h - pad * 2 + bord * 2 + (o.foot || 0) + 8);
  x.fillStyle = o.paper || '#fffdf7'; x.fillRect(pad, pad, w - pad * 2 + bord * 2, h - pad * 2 + bord * 2 + (o.foot || 0));
  x.drawImage(img, pad + bord, pad + bord, w - pad * 2, h - pad * 2);
  if (o.corners !== false) {
    x.fillStyle = o.corner || '#2a2a2a';
    for (const [cx, cy, a] of [[pad + bord, pad + bord, 0], [w - pad + bord, pad + bord, 1], [w - pad + bord, h - pad + bord, 2], [pad + bord, h - pad + bord, 3]]) {
      x.save(); x.translate(cx, cy); x.rotate(a * Math.PI / 2); x.beginPath(); x.moveTo(-8, -8); x.lineTo(46, -8); x.lineTo(-8, 46); x.closePath(); x.fill(); x.restore();
    }
  }
  x.save(); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .35; x.fillStyle = x.createPattern(GRAIN, 'repeat'); x.fillRect(0, 0, c.width, c.height); x.restore();
  return { c, w: c.width / PPM, h: c.height / PPM, ax: .5, ay: 1 - pad / c.height };
}
// a gilded frame around a photo (for the shop entrance), on a little easel foot
export function framedPhoto(img, wm) {
  const ar = img.height / img.width, hm = wm * ar, f = .012;
  return cut(wm + f * 2, hm + f * 2 + .03, (x, W, H) => {
    const fw = f * PPM, ph = H - .03 * PPM;
    x.beginPath(); x.moveTo(W * .3, ph - 10); x.lineTo(W * .22, H); x.moveTo(W * .7, ph - 10); x.lineTo(W * .78, H); x.lineWidth = 16; x.strokeStyle = '#6b4424'; x.lineCap = 'round'; x.stroke();
    rr(x, 0, 0, W, ph, 10); sh(x, B.oro, LW);
    rr(x, fw * .35, fw * .35, W - fw * .7, ph - fw * .7, 6); sh(x, B.oroC, LW2);
    x.drawImage(img, fw, fw, W - fw * 2, ph - fw * 2); x.strokeStyle = INK; x.lineWidth = LW2; x.strokeRect(fw, fw, W - fw * 2, ph - fw * 2);
    for (const [a, b] of [[0, 0], [W, 0], [0, ph], [W, ph]]) { rosette(x, a + (a ? -fw * .5 : fw * .5), b + (b ? -fw * .5 : fw * .5), fw * .8, '#8a6a36'); }
  });
}

// ── the panettone, as three cards: dome (back), glaze (middle), case (front) ──
const PANW = .1, CASEH = .062, DOMEH = .058;
export const PAN = { w: PANW, caseH: CASEH, domeH: DOMEH };
const domePath = (x, W, H) => { x.beginPath(); x.moveTo(W * .02, H); x.bezierCurveTo(W * .0, H * .15, W * .22, H * .0, W * .5, H * .0); x.bezierCurveTo(W * .78, H * .0, W * 1.0, H * .15, W * .98, H); x.closePath(); };
export function dome() {
  return cut(PANW * 1.04, DOMEH + .012, (x, W, H) => {
    const p = () => domePath(x, W, H);
    crescent(x, p, '#a8682c', -W * .05, -H * .12, '#cf9048'); p(); sh(x, null, LW);
    x.strokeStyle = '#8f5520'; x.lineWidth = LW2; const R = mulberry(8);   // cracks of the crust
    for (let i = 0; i < 5; i++) { const px = W * (.2 + R() * .6), py = H * (.2 + R() * .4); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 30, py - 15, px + 60, py + 5); x.stroke(); }
  });
}
export function glaze(col, seed = 1) {
  return cut(PANW * 1.05, DOMEH * .85, (x, W, H) => {
    const R = mulberry(seed);
    const p = () => {
      x.beginPath(); x.moveTo(W * .03, H * .78);
      x.bezierCurveTo(W * .02, H * .08, W * .24, H * .0, W * .5, H * .0); x.bezierCurveTo(W * .76, H * .0, W * .98, H * .08, W * .97, H * .78);
      const n = 9; for (let i = n; i >= 0; i--) { const px = W * (.03 + .94 * i / n), drip = (i % 2 ? .22 : .06) + R() * .08; x.quadraticCurveTo(px + W * .04, H * (.7 + drip), px, H * (.74 + drip * .4)); }
      x.closePath();
    };
    const light = lum(col) > .5;
    crescent(x, p, shade(col, light ? .9 : .75), W * .04, H * .1, col); p(); sh(x, null, LW);
    x.beginPath(); x.ellipse(W * .32, H * .2, W * .12, H * .05, -.3, 0, TAU); x.fillStyle = 'rgba(255,255,255,.45)'; x.fill();   // gloss
  });
}
export function pcase() {
  return cut(PANW, CASEH, (x, W, H) => {
    const p = () => { x.beginPath(); x.moveTo(0, 0); for (let i = 0; i <= 24; i++) x.lineTo(W * i / 24, (i % 2) * 14); x.lineTo(W * .97, H); x.lineTo(W * .03, H); x.closePath(); };
    crescent(x, p, '#2c1810', W * .05, 0, '#4a2c1a'); p(); sh(x, null, LW);
    x.save(); p(); x.clip();
    x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 4; for (let i = 1; i < 24; i++) { x.beginPath(); x.moveTo(W * i / 24, 14); x.lineTo(W * (.03 + .94 * i / 24), H); x.stroke(); }   // pleats
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) rosette(x, W * (i + .5 + (j % 2) * .5) / 6, H * (.2 + j * .23), H * .075, B.oroC, 0, .95);   // gold flowers
    x.restore();
  });
}
// toppings, tiny cards
export function topping(kind, seed) {
  const R = mulberry(seed);
  if (kind === 'almond') return cut(.012, .007, (x, W, H) => { x.beginPath(); x.ellipse(W / 2, H / 2, W * .48, H * .42, (R() - .5) * .6, 0, TAU); sh(x, '#e8cfa0', 4); x.beginPath(); x.moveTo(W * .2, H * .5); x.lineTo(W * .8, H * .45); x.lineWidth = 3; x.strokeStyle = '#b88f5a'; x.stroke(); }, { border: 6, pad: 14 });
  if (kind === 'pista') return cut(.005, .004, (x, W, H) => { blob(x, W / 2, H / 2, W * .45, H * .42, .2, seed); sh(x, R() < .5 ? '#7fae3c' : '#9cc65a', 3); }, { border: 5, pad: 12 });
  if (kind === 'choc') return cut(.011, .006, (x, W, H) => { x.beginPath(); x.moveTo(0, H * .6); x.bezierCurveTo(W * .3, -H * .2, W * .6, H * 1.2, W, H * .3); x.lineTo(W, H * .7); x.bezierCurveTo(W * .6, H * 1.5, W * .3, H * .2, 0, H); x.closePath(); sh(x, R() < .5 ? '#2b170e' : '#5a3320', 3); }, { border: 6, pad: 14 });
  return cut(.01, .009, (x, W, H) => { x.beginPath(); x.arc(W / 2, H * .55, W * .42, 0, TAU); sh(x, '#9a5d2e', 4); x.beginPath(); x.ellipse(W / 2, H * .25, W * .3, H * .15, 0, 0, TAU); sh(x, '#c99a64', 3); }, { border: 6, pad: 14 });
}

// ── Carrer de Verdi ──
export function facade() {
  return cut(.30, .21, (x, W, H) => {
    rr(x, 0, 0, W, H, 4); crescent(x, () => rr(x, 0, 0, W, H, 4), '#94392b', -18, 0, B.terra); rr(x, 0, 0, W, H, 4); sh(x, null, LW);
    const R = mulberry(2); x.fillStyle = 'rgba(255,220,190,.12)'; for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(R() * W, R() * H, 20 + R() * 60, 0, TAU); x.fill(); }   // stucco
    // side door (arched, grey) and the shop door (glass, warm light inside)
    const dx = W * .07, dw = W * .18, dt = H * .3;
    x.beginPath(); x.moveTo(dx, H); x.lineTo(dx, dt + dw / 2); x.arc(dx + dw / 2, dt + dw / 2, dw / 2, Math.PI, 0); x.lineTo(dx + dw, H); x.closePath(); sh(x, '#6d6a70', LW);
    x.beginPath(); x.moveTo(dx + 30, H * .9); x.lineTo(dx + 30, dt + dw / 2 + 10); x.arc(dx + dw / 2, dt + dw / 2 + 10, dw / 2 - 30, Math.PI, 0); x.lineTo(dx + dw - 30, H * .9); x.closePath(); sh(x, '#3f2c22', LW2);
    const sx = W * .38, sw = W * .3, st = H * .32;
    rr(x, sx, st, sw, H - st, 4); sh(x, '#ffd28a', LW);
    x.fillStyle = 'rgba(255,170,80,.55)'; x.fillRect(sx + 20, st + 20, sw - 40, H - st - 40);
    x.fillStyle = '#c98a4a'; x.fillRect(sx + 40, H * .72, sw - 80, H * .2); x.strokeStyle = INK; x.lineWidth = LW2; x.strokeRect(sx + 40, H * .72, sw - 80, H * .2);   // the counter inside
    x.beginPath(); x.moveTo(sx + sw / 2, st); x.lineTo(sx + sw / 2, H); x.lineWidth = LW; x.stroke();
    // number 58
    x.fillStyle = B.blanco; rr(x, dx + dw * .2, H * .12, dw * .6, H * .09, 8); sh(x, B.blanco, LW2);
    x.fillStyle = INK; x.font = `700 ${H * .065}px "Cormorant"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('58', dx + dw / 2, H * .168);
    // a blue tile (plain: the real logo is shown only as the photo)
    const tx = W * .76, ty = H * .4, ts = W * .12;
    rr(x, tx, ty, ts, ts * 1.4, 4); sh(x, B.azul, LW2);
    x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 5; x.beginPath(); x.moveTo(tx + ts / 2, ty); x.lineTo(tx + ts / 2, ty + ts * 1.4); x.moveTo(tx, ty + ts * .7); x.lineTo(tx + ts, ty + ts * .7); x.stroke();
    // a climbing plant
    x.strokeStyle = '#3f6b2a'; x.lineWidth = 7; x.beginPath(); x.moveTo(W * .93, H); x.bezierCurveTo(W * .9, H * .7, W * .99, H * .5, W * .92, H * .2); x.stroke();
    for (let i = 0; i < 14; i++) { const py = H * (.2 + i * .055), px = W * (.92 + Math.sin(i * 1.7) * .03); blob(x, px, py, 18, 11, .1, i, 12, i); sh(x, i % 2 ? '#5e9a3a' : '#467d2c', 3); }
  });
}
export function awning() {   // grey-and-white stripes, as on the real shop
  return cut(.17, .045, (x, W, H) => {
    const n = 12;
    for (let i = 0; i < n; i++) { x.beginPath(); x.moveTo(W * i / n, 0); x.lineTo(W * (i + 1) / n, 0); x.lineTo(W * (i + 1) / n, H * .75); x.quadraticCurveTo(W * (i + .5) / n, H * 1.0, W * i / n, H * .75); x.closePath(); sh(x, i % 2 ? '#e9ecef' : '#7d8a99', LW2); }
    rr(x, -6, -8, W + 12, 18, 6); sh(x, '#5b6470', LW2);
  }, { ay: 0 });
}
export function plaque() {   // street-name plaque
  return cut(.075, .03, (x, W, H) => {
    rr(x, 0, 0, W, H, 10); sh(x, '#f4f1ea', LW2); x.strokeStyle = '#2b2b2b'; x.lineWidth = 4; x.strokeRect(14, 14, W - 28, H - 28);
    x.fillStyle = '#2b2b2b'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `600 ${H * .38}px "Cormorant"`; x.fillText('Carrer de Verdi', W / 2, H * .43);
    x.font = `600 ${H * .17}px "Cormorant"`; x.fillText('Gràcia', W / 2, H * .78);
  });
}
export function bulb(on) {
  return cut(.006, .009, (x, W, H) => { rr(x, W * .3, 0, W * .4, H * .25, 3); sh(x, '#6b6b6b', 3); blob(x, W / 2, H * .62, W * .42, H * .36, .05, 2); sh(x, on ? '#ffe7a8' : '#d9cfb8', 3); }, { border: 5, pad: 10, ay: 0 });
}
export function pin() {
  return cut(.03, .045, (x, W, H) => {
    const p = () => { x.beginPath(); x.arc(W / 2, W / 2, W * .46, Math.PI * .8, Math.PI * .2); x.lineTo(W / 2, H); x.closePath(); };
    crescent(x, p, '#9e1820', W * .06, 0, B.rojo); p(); sh(x, null, LW);
    x.beginPath(); x.arc(W / 2, W / 2, W * .18, 0, TAU); sh(x, B.blanco, LW2);
  });
}
export function ribbon(wm) {   // tricolour ribbon with forked ends
  return cut(wm, .012, (x, W, H) => {
    const p = () => { x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0); x.lineTo(W - 40, H / 2); x.lineTo(W, H); x.lineTo(0, H); x.lineTo(40, H / 2); x.closePath(); };
    x.save(); p(); x.clip(); [B.verde, B.blanco, B.rojo].forEach((c, i) => { x.fillStyle = c; x.fillRect(0, H * i / 3, W, H / 3 + 1); }); x.restore();
    p(); sh(x, null, LW2);
  }, { border: 10 });
}
export function sparkleCard(col) {   // little gold star card
  return cut(.008, .008, (x, W, H) => { x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2, r = i % 2 ? W * .2 : W * .5; x.lineTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); } x.closePath(); sh(x, col, 3); }, { border: 5, pad: 12, ay: .5 });
}
// the book's cover (cloth azul noche, gold foil rosette and title); also writes the roughness/metal map
export function coverCanvases() {
  const w = 2048, h = 1396, c = cv(w, h), x = c.getContext('2d'), m = cv(w, h), y = m.getContext('2d');
  x.fillStyle = B.noche; x.fillRect(0, 0, w, h); const R = mulberry(3);
  for (let i = 0; i < h; i += 3) { x.fillStyle = `rgba(0,0,0,${.05 + R() * .07})`; x.fillRect(0, i, w, 1.2); }
  y.fillStyle = 'rgb(0,235,0)'; y.fillRect(0, 0, w, h);
  for (const [k, col] of [[x, B.oroC], [y, 'rgb(0,90,255)']]) {
    k.strokeStyle = col; k.lineWidth = 10; k.strokeRect(90, 90, w - 180, h - 180);
    rosette(k, w / 2, h * .42, 260, col);
    k.fillStyle = col; k.textAlign = 'center'; k.font = 'italic 600 150px "Cormorant"'; k.fillText('Il libro di Natale', w / 2, h * .86);
  }
  return { c, m };
}
