// LŌV Ferments: "La vida dentro de la lata". 1080×1920, 25 s, 120 BPM (1 beat = 0.5 s, 1 bar = 2 s).
// Plates (channels of the plate canvas): R = Teal, G = Fluorescent Pink, B = Yellow. A colour is [teal, pink, yellow] densities 0..1.
import { g, W, H, clear, rect, rrect, line, circle, ellipse, poly, over, layer, blob, ring, ik, curve } from './draw.js';
import { clamp, lerp, seg, ss, eio, eo, ei, back, hash, spring } from '/core/lib.js';

export const DUR = 25;
export const SHOTS = [
  ['can', 0, 3], ['workshop', 3, 7], ['macro', 7, 12], ['runner', 12, 13.5], ['runnerCU', 13.5, 15.5], ['table', 15.5, 19.5], ['sunset', 19.5, 25],
];
const shotAt = t => { for (let i = SHOTS.length - 1; i >= 0; i--) if (t >= SHOTS[i][1]) return [SHOTS[i], i]; return [SHOTS[0], 0]; };

// ───────── Sound / cue events (read by mix.py through events.json) ─────────
export const EV = [];
const ev = (t, type, o = {}) => EV.push({ t, type, ...o });
ev(0.5, 'roller', { plate: 'pink' }); ev(3.0, 'roller', { plate: 'teal' }); ev(9.0, 'roller', { plate: 'pink' });
ev(4.5, 'clang'); ev(5.0, 'glow');
[5.0, 5.5, 6.0, 6.5].forEach((t, i) => ev(t, 'jar', { i }));
ev(7.0, 'plunge'); ev(10.0, 'bud'); ev(10.5, 'bud', { k: 1 });
ev(12.0, 'pssht'); ev(13.7, 'gulp'); ev(14.15, 'gulp'); ev(14.6, 'gulp', { k: 1 }); ev(15.0, 'swish');
ev(16.0, 'slide'); ev(18.0, 'clink');
ev(21.0, 'wave'); ev(21.25, 'splash'); ev(23.0, 'wave', { k: 1 }); ev(23.25, 'splash', { k: 1 });
[21.5, 21.625, 21.75, 21.875].forEach((t, i) => ev(t, 'stamp', { i })); ev(22.0, 'wipe');
ev(0, 'amb', { kind: 'press', t1: 3 }); ev(3, 'amb', { kind: 'workshop', t1: 7 }); ev(7, 'amb', { kind: 'fizz', t1: 12 });
ev(12, 'amb', { kind: 'sea', t1: 15.5 }); ev(15.5, 'amb', { kind: 'terrace', t1: 19.5 }); ev(19.5, 'amb', { kind: 'beach', t1: 25 });

// ───────── Print parameters ─────────
const KICKS = [[0.5, 10], [3, 9], [5, 5], [5.5, 4], [6, 4], [6.5, 5], [7, 6], [9, 12], [13.5, 6], [15, 7], [15.5, 8], [18, 14], [19.5, 8], [21.25, 9], [21.5, 7], [21.75, 5], [22, 5], [23.25, 7], [24, 6]];
function regist(t) {
  const st = shotAt(t)[1] + 1;
  const base = [[0, 0], [3, -2], [-3, 2.5]];
  const off = base.map((b, i) => [b[0] + (hash(st * 3 + i) - .5) * (i ? 3 : 1), b[1] + (hash(st * 7 + i + 50) - .5) * (i ? 3 : 1)]);
  for (const [tk, amp] of KICKS) {
    const x = t - tk; if (x < 0 || x > .5) continue;
    const e = Math.exp(-x * 11) * Math.cos(x * 34);
    for (let i = 0; i < 3; i++) { const a = hash(tk * 13 + i * 5) * 6.283; off[i][0] += Math.cos(a) * amp * e * (i ? 1 : .5); off[i][1] += Math.sin(a) * amp * e * (i ? 1 : .5); }
  }
  // the held bar before the drop: plates drift apart, snap back into register on the downbeat at 12.0
  if (t >= 11 && t < 12.5) {
    const d = t < 12 ? ss(seg(t, 11.02, 11.95)) : Math.exp(-(t - 12) * 16) * Math.cos((t - 12) * 40);
    const dv = [[-8, 6], [22, -16], [-20, 18]];
    for (let i = 0; i < 3; i++) { off[i][0] += dv[i][0] * d; off[i][1] += dv[i][1] * d; }
  }
  return off;
}
function plates(t) {
  const sw = a => lerp(-60, W + 200, eio(seg(t, a, a + .55)));
  if (t < 3) return { gate: [0, 1, 1], sweep: [1e5, sw(0.5), 1e5] };
  if (t < 9) return { gate: [1, 0, 1], sweep: [t < 4 ? sw(3.0) : 1e5, 1e5, 1e5] };
  return { gate: [1, 1, 1], sweep: [1e5, t < 10 ? sw(9.0) : 1e5, 1e5] };
}

// ───────── Helpers ─────────
const cam = (z, px, py, dx = 0, dy = 0, r = 0) => {
  const c = Math.cos(r) * z, s = Math.sin(r) * z;
  // scale z and rotate r about (px, py), then shift
  g.setTransform(c, s, -s, c, px - c * px + s * py + dx, py - s * px - c * py + dy);
};
const id = () => g.setTransform(1, 0, 0, 1, 0, 0);
const step = t => Math.floor(t * 12) / 12;   // characters on twos
const SKIN = [0, 0, .3], SKIN_FAR = [0, .12, .36];
const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

// A standing can: centre-bottom at (x, y), width w, height h, angle a (top direction rotated clockwise), colour bands
function can(x, y, w, h, a, bands, o = {}) {
  g.save(); g.translate(x, y); g.rotate(a);
  const r = w / 2, ry = w * .1, top = -h;
  // body
  g.beginPath(); g.moveTo(-r, top + ry); g.lineTo(-r, -ry); g.ellipse(0, -ry, r, ry, 0, Math.PI, 0, true); g.lineTo(r, top + ry); g.closePath();
  g.save(); g.clip();
  const n = bands.length;
  bands.forEach((c, i) => rect(-r - 2, top + (h * i) / n, w + 4, h / n + 1, c));
  rect(-r * .62, top + h * .2, w * .1, h * .72, o.hi || [0, 0, 0]);               // highlight, a paper knockout
  if (o.stripe !== false) rect(-r, top + h * .12, w, h * .05, o.band || [0, .35, .1]);   // the label's shoulder band
  rect(r * .55, top, w * .16, h, o.shade || bands[n - 1]);                        // shaded edge
  if (o.drops) for (let i = 0; i < 26; i++) {                                    // condensation
    const dx = (hash(i * 7.1) - .5) * w * .9, dy = top + h * (.2 + hash(i * 3.3) * .75), rr = 2 + hash(i * 1.7) * w * .02;
    circle(dx, dy, rr, [0, 0, 0]);
  }
  g.restore();
  // lid
  ellipse(0, top + ry, r * .98, ry, 0, o.rim || [.18, .12, .18]);
  ellipse(0, top + ry * 1.15, r * .84, ry * .78, 0, o.lid || [.32, .2, .3]);
  if (o.tab !== false) {
    const tl = o.tabLift || 0;
    g.save(); g.translate(r * .05, top + ry * 1.1); g.rotate(-tl * .9);
    rrect(-r * .12, -ry * .35, r * .5, ry * .7, ry * .3, o.rim || [.18, .12, .18]);
    g.restore();
    if (tl > .5) ellipse(-r * .3, top + ry * 1.1, r * .16, ry * .3, 0, [.8, .6, .4]);   // the opening
  }
  g.restore();
}

// Bubbles: paper rings rising. seed, rate (per s), area, speed
function bubbles(t, t0, seed, n, x0, x1, y0, y1, vmin, vmax, rmin, rmax, col = [0, 0, 0], wf = 1) {
  for (let i = 0; i < n; i++) {
    const h1 = hash(seed + i * 1.37), h2 = hash(seed + i * 2.91), h3 = hash(seed + i * 4.13);
    const born = t0 + h1 * 3 - 1, v = lerp(vmin, vmax, h2), age = t - born;
    const span = (y1 - y0) / v;
    const a = ((age % span) + span) % span;
    const y = y1 - a * v, x = lerp(x0, x1, h3) + Math.sin(a * 4 + i) * 10 * wf;
    const r = lerp(rmin, rmax, hash(seed + i * 6.7)) * (.7 + .3 * clamp(a * 3));
    ring(x, y, r, Math.max(2, r * .22), col);
    circle(x - r * .35, y - r * .35, Math.max(1.5, r * .16), col);
  }
}

// ───────── 1. The can, 0–3 ─────────
function sCan(t) {
  clear([0, 0, 1]);
  const z = lerp(1, 1.12, eio(seg(t, 0, 3)));
  cam(z, 540, 1000);
  rect(-200, 1440, W + 400, 800, [0, .18, 1]);                     // the table surface, a warmer step of the same field
  ellipse(565, 1468, 340, 52, 0, [0, .45, 1]);                    // shadow
  bubbles(t, 0, 11, 26, 40, 1040, 300, 1500, 260, 520, 8, 30);
  layer(() => can(540, 1470, 500, 1000, 0, [[0, 1, 0], [0, 1, .3], [0, 1, .6], [0, 1, .85]], { drops: true, shade: [0, 1, 1] }), 6);
  bubbles(t + 7, 0, 23, 12, 60, 1020, 200, 1600, 360, 620, 14, 44);
}

// ───────── 2. The workshop, 3–7 (Teal plate; Yellow lights up in the jars) ─────────
const JARS = [];
(function () {
  const shelves = [330, 610, 890];
  shelves.forEach((sy, s) => {
    let x = -80; let k = 0;
    while (x < 1500) {
      const w = 70 + hash(s * 31 + k * 7) * 80, h = 110 + hash(s * 17 + k * 3) * 120;
      JARS.push({ x: x + w / 2, y: sy, w, h, grp: Math.floor(hash(s * 13 + k * 5) * 4), fill: .45 + hash(k * 9 + s) * .4, fruit: hash(k * 11 + s * 2) > .5 });
      x += w + 18 + hash(s * 5 + k) * 30; k++;
    }
  });
})();
function brewer(t, hand) {
  // side view, facing right; feet at (210, 1830)
  const tt = step(t);
  const breathe = Math.sin(tt * 2.4) * 3;
  const hip = [215, 1440], sh = [235, 1185 + breathe], neck = [238, 1160 + breathe], hc = [246, 1085 + breathe];
  // legs
  line([[hip[0] - 15, hip[1]], [190, 1640], [180, 1815]], 70, [1, 0, 0]);
  line([[hip[0] + 20, hip[1]], [250, 1640], [262, 1815]], 70, [.75, 0, 0]);
  rrect(140, 1792, 95, 40, 16, [1, 0, 0]); rrect(225, 1792, 95, 40, 16, [1, 0, 0]);
  // far arm
  line([[sh[0] - 10, sh[1] + 10], [215, 1340], [265, 1430]], 46, [.8, 0, 0]);
  // torso: shirt + apron
  blob([[160, 1180], [310, 1175], [320, 1300], [300, 1470], [150, 1470], [145, 1300]], [1, 0, 0]);
  poly([[205, 1250], [312, 1250], [318, 1560], [200, 1560]], [.45, 0, 0]);
  // head
  rect(neck[0] - 22, neck[1] - 10, 44, 40, [0, 0, 0]);
  circle(hc[0], hc[1], 66, [0, 0, 0]);
  blob([[190, 1040], [230, 1010], [290, 1020], [310, 1060], [270, 1050], [215, 1075], [185, 1100]], [1, 0, 0]);   // hair
  blob([[250, 1110], [305, 1095], [318, 1125], [295, 1160], [255, 1155]], [1, 0, 0]);                              // beard
  circle(290, 1072, 6, [1, 0, 0]);
  poly([[310, 1080], [326, 1100], [308, 1104]], [0, 0, 0]);
  // near arm: shoulder → hand on the lid handle (2-bone IK)
  const [el, wr] = ik(sh, hand, 175, 170, 1);
  line([sh, el], 50, [1, 0, 0]);
  line([el, wr], 42, [0, 0, 0]);
  circle(wr[0], wr[1], 26, [0, 0, 0]);
}
function tank(x, y, w, h, lidA, glow) {
  const r = w / 2;
  // legs
  rect(x - r + 30, y + h - 10, 26, 120, [1, 0, 0]); rect(x + r - 56, y + h - 10, 26, 120, [1, 0, 0]);
  // body
  rrect(x - r, y, w, h, 40, [.45, 0, 0]);
  g.save(); g.beginPath(); g.roundRect(x - r, y, w, h, 40); g.clip();
  for (let row = 0; row < 14; row++) for (let c = 0; c < 9; c++) {   // quilted cooling jacket
    const yy = y + 160 + row * 42, xx = x - r + 20 + c * 66 + (row % 2) * 33;
    if (yy < y + h * .25 || yy > y + h * .8) continue;
    ellipse(xx, yy, 22, 13, 0, [.68, 0, 0]);
  }
  rect(x - r * .62, y, w * .08, h, [.15, 0, 0]); rect(x - r * .45, y, w * .03, h, [.15, 0, 0]);
  rect(x + r * .6, y, w * .14, h, [.7, 0, 0]);
  g.restore();
  // valve and pipe
  circle(x + r * .2, y + h * .88, 26, [1, 0, 0]); rect(x + r * .2, y + h * .88 - 9, r, 18, [1, 0, 0]);
  // glow from inside when open
  if (glow > 0) {
    over(() => poly([[x - r * .85, y + 2], [x + r * .85, y + 2], [x + r * 1.4, y - 900 * glow], [x - r * 1.4, y - 900 * glow]], [0, 0, .35]));
    ellipse(x, y + 4, r * .86, 26, 0, [0, 0, 1]);
  } else ellipse(x, y + 4, r * .86, 26, 0, [.9, 0, 0]);
  // lid on a hinge at the right edge
  const hinge = [x + r - 10, y - 4];
  g.save(); g.translate(hinge[0], hinge[1]); g.rotate(lidA);
  ellipse(-r + 10, 0, r, 30, 0, [.75, 0, 0]);
  ellipse(-r + 10, -10, r * .9, 22, 0, [.35, 0, 0]);
  rrect(-2 * r + 2, -28, 40, 22, 8, [1, 0, 0]);   // handle at the free end
  g.restore();
  circle(hinge[0], hinge[1], 14, [1, 0, 0]);
  return add(hinge, rot([-2 * r + 22, -18], lidA));
}
function sWorkshop(t) {
  clear([.15, 0, 0]);
  const cx = -40 + (t - 3) * 55;
  id(); g.translate(cx, 0);
  // pipes
  rect(-200, 120, 1800, 26, [.55, 0, 0]); rect(-200, 168, 1800, 14, [.4, 0, 0]); rect(1180, 120, 26, 760, [.55, 0, 0]);
  // shelves and jars
  for (const sy of [330, 610, 890]) {
    rect(-200, sy, 1800, 24, [.75, 0, 0]);
    for (let bx = 0; bx < 1600; bx += 360) poly([[bx, sy + 24], [bx + 40, sy + 24], [bx, sy + 80]], [.75, 0, 0]);
  }
  for (const j of JARS) {
    const lit = t >= 5 + j.grp * .5;
    const pop = lit ? back(seg(t, 5 + j.grp * .5, 5.25 + j.grp * .5), 2.2) : 0;
    const top = j.y - j.h;
    rrect(j.x - j.w / 2, top + 16, j.w, j.h - 16, 14, [.3, 0, 0]);
    const ly = top + 16 + (j.h - 16) * (1 - j.fill);
    if (lit) {
      const s = .9 + .1 * pop;
      rrect(j.x - j.w / 2 * s + 6, ly, j.w * s - 12, j.y - ly - 6, 10, [0, 0, 1]);
      if (j.fruit) for (let f = 0; f < 3; f++) circle(j.x + (hash(j.x + f) - .5) * j.w * .5, j.y - 20 - hash(j.y + f * 3 + j.x) * (j.y - ly - 40), 9 + f * 3, [.2, 0, 1]);
    } else {
      rrect(j.x - j.w / 2 + 6, ly, j.w - 12, j.y - ly - 6, 10, [.55, 0, 0]);
      if (j.fruit) for (let f = 0; f < 3; f++) circle(j.x + (hash(j.x + f) - .5) * j.w * .5, j.y - 20 - hash(j.y + f * 3 + j.x) * (j.y - ly - 40), 9 + f * 3, [.85, 0, 0]);
    }
    rect(j.x - j.w / 2 + 4, top, j.w - 8, 20, [1, 0, 0]);
    rect(j.x - j.w * .32, top + 26, j.w * .07, j.h - 40, [.12, 0, 0]);
  }
  // floor
  rect(-200, 1800, 1800, 200, [.3, 0, 0]); rect(-200, 1800, 1800, 8, [.6, 0, 0]);
  // second tank, further right
  tank(1250, 1180, 520, 620, 0, 0);
  // hero tank + brewer
  const lidA = .4 * eio(seg(t, 4.5, 5.15)) - .03 * ss(seg(t, 4.2, 4.5)) * (1 - seg(t, 4.5, 4.6));
  const glow = eo(seg(t, 4.75, 5.6));
  const handle = tank(620, 1200, 540, 600, Math.max(0, lidA), glow);
  const reach = eio(seg(t, 3.3, 4.2));
  const BX = -95, rest = [300, 1420];   // the brewer stands back from the tank, so his arm reaches out to the handle
  const hand = [lerp(rest[0], handle[0] - BX, reach), lerp(rest[1], handle[1], reach)];
  layer(() => { g.translate(BX, 0); brewer(t, hand); }, 5);
}

// ───────── 3. Into the jar, 7–12 ─────────
function cell(x, y, r, a, bud, c) {
  ellipse(x, y, r, r * .78, a, c);
  if (bud > 0) { const d = rot([r * .95, 0], a); circle(x + d[0], y + d[1], r * .5 * bud, c); }
}
function sMacro(t) {
  clear([0, 0, 1]);
  const u = t - 7;
  if (t < 8) {
    // the jar close up, pushing in
    const z = lerp(1, 3.2, ei(seg(t, 7, 8)));
    cam(z, 540, 1050);
    rect(-50, 0, 170, H, [.3, 0, 0]); rect(960, 0, 170, H, [.3, 0, 0]);
    rect(120, 0, 26, H, [.12, 0, 0]);
    rect(150, 0, 790, 260, [.12, 0, 0]);                                   // the air above the liquid
    for (let i = 0; i < 12; i++) rect(150, 250 + i * 6, 790, 3, [.6, 0, 0]);  // meniscus
    for (let f = 0; f < 9; f++) blob([[0, -40], [45, -10], [30, 40], [-35, 30], [-40, -10]].map(([x, y]) => [x * (1 + hash(f * 2)) + 220 + hash(f * 3.1) * 650, y * (1 + hash(f * 2)) + 420 + hash(f * 5.7) * 1300 - u * 40]), [.85, 0, 1]);
    bubbles(t, 7, 41, 60, 150, 950, 260, 2000, 300, 600, 10, 34);
    bubbles(t, 7, 59, 18, 150, 950, 260, 2000, 500, 800, 30, 60);
    id();
    return;
  }
  // the halftone field: dots grow into bubbles, then the cultures arrive with the pink plate
  const z = Math.pow(2, (t - 8) * .9);
  const sp = 46 * z, rr = sp * .2;
  const ox = 540 + Math.sin(u * .5) * 30, oy = 960 - (t - 8) * 60;
  const nx = Math.ceil(700 / sp) + 1;
  const bubbleness = ss(seg(t, 8.3, 9));
  for (let i = -nx; i <= nx; i++) for (let j = -Math.ceil(1100 / sp) - 1; j <= Math.ceil(1100 / sp) + 1; j++) {
    const hx = hash(i * 17.3 + j * 3.1), hy = hash(i * 5.9 + j * 11.7);
    const x = ox + i * sp + (hx - .5) * sp * .6 * bubbleness, y = oy + j * sp + (hy - .5) * sp * .6 * bubbleness - bubbleness * (t - 8) * 60 * (1 + hx);
    if (x < -200 || x > W + 200 || y < -200 || y > H + 200) continue;
    const r = rr * (1 + bubbleness * (hy * 1.4)) * clamp((t - 8) * 3);
    if (bubbleness > .1 && hx > .45) { ring(x, y, r, Math.max(2, r * .2), [0, 0, 0]); circle(x - r * .35, y - r * .35, r * .16, [0, 0, 0]); }
    else circle(x, y, r, [.9, 0, 0]);
  }
  if (t >= 9) {
    // cultures: yeast cells (budding), rods, a SCOBY strand; overprinted on the field
    const life = t - 9;
    over(() => {
      for (let k = 0; k < 9; k++) {
        const a = hash(k * 4.1) * 6.28, d = 120 + hash(k * 2.3) * 360;
        const x = 540 + Math.cos(a + life * .15) * d, y = 900 + Math.sin(a + life * .15) * d * 1.4 - life * 40;
        const r = (50 + hash(k * 9.2) * 60) * spring(seg(t, 9 + hash(k) * .6, 10.2 + hash(k) * .6) * 1.4, 7, .45);
        const bud = k % 3 === 0 ? ss(seg(t, 10 + (k % 2) * .5, 10.6 + (k % 2) * .5)) : 0;
        cell(x, y, r, a + life * .4, bud, [0, .95, 0]);
      }
      for (let k = 0; k < 7; k++) {
        const x = 120 + hash(k * 7.7) * 840, y = 300 + hash(k * 3.9) * 1300 - life * 70;
        const a = Math.sin(life * 3 + k) * .4 + k;
        const p = rot([46, 0], a);
        const sc = clamp((t - 9.2 - k * .1) * 3);
        if (sc > 0) line([[x - p[0] * sc, y - p[1] * sc], [x + p[0] * sc, y + p[1] * sc]], 30 * sc, [0, .8, 0]);
      }
      const sx = clamp((t - 9.4) * 1.2);
      if (sx > 0) {
        const pts = []; for (let i = 0; i <= 16; i++) pts.push([i / 16 * W * sx, 1500 + Math.sin(i * .9 + life * 2) * 50 - life * 30]);
        curve(pts, 34, [.55, .6, 0]);
      }
    });
  }
  if (t >= 10.6) {
    // one bubble rises to the centre and swells: it becomes the morning sun of the next shot
    const k = ss(seg(t, 10.6, 11.9));
    const x = lerp(700, 540, k), y = lerp(1500, 700, k), r = lerp(40, 180, ss(seg(t, 10.9, 12)));
    circle(x, y, r + 8, [0, 0, 0]);
    ring(x, y, r, r * .14, [.9, 0, 0]);
    circle(x - r * .4, y - r * .4, r * .14, [.9, 0, 0]);
  }
}

// ───────── 4. The runner on the seafront, 12–15.5 ─────────
// unit figure: feet at (0, 0), ~1000 tall, facing left. p = { tab, drink, raise, smile, t }
function runner(p) {
  const tt = p.t, br = Math.sin(tt * 5.5) * 5 * (1 - p.drink);   // still breathing hard after the run
  const tilt = .55 * p.drink + .12 * p.raise;
  const neck = [8, -800 + br], hc = add(neck, rot([-6, -82], tilt));
  // legs (shorts on top)
  line([[18, -470], [40, -260], [36, -40]], 70, SKIN_FAR); rrect(0, -58, 110, 46, 20, [1, .55, 0]);
  line([[-22, -470], [-40, -260], [-70, -40]], 72, SKIN); rrect(-128, -58, 116, 48, 20, [1, .55, 0]);
  rrect(-70, -540, 140, 120, 30, [1, 0, 0]);
  // far arm (right): on the tab, then down at the side
  const sF = [24, -770 + br];
  const canC = farCan(p);
  const tabPos = add(canC.top, [10, 6]);
  const restF = [70, -470];
  const fT = p.tab < 1 ? tabPos : [lerp(tabPos[0], restF[0], ss(p.tabOff)), lerp(tabPos[1], restF[1], ss(p.tabOff))];
  const [e1, w1] = ik(sF, fT, 165, 160, -1);
  line([sF, e1], 44, SKIN_FAR); line([e1, w1], 40, SKIN_FAR); circle(w1[0], w1[1], 24, SKIN_FAR);
  // torso: tank top
  blob([[-78, -790 + br], [78, -790 + br], [88, -640], [70, -470], [-70, -470], [-86, -640]], [0, 1, 0]);
  rect(-70, -560, 140, 22, [0, 0, 0]);
  // head
  g.save(); g.translate(neck[0], neck[1]); g.rotate(tilt);
  rrect(-26, -40, 52, 60, 20, SKIN);
  g.restore();
  g.save(); g.translate(hc[0], hc[1]); g.rotate(tilt);
  circle(0, 0, 78, SKIN);
  poly([[-74, -8], [-98, 14], [-72, 22]], SKIN);                                   // nose
  blob([[-60, -60], [0, -86], [62, -60], [80, 0], [58, 30], [40, -20], [-30, -40]], [1, .5, 0]);   // hair
  rect(-80, -64, 150, 20, [0, 1, 0]);                                              // headband
  circle(16, 4, 16, SKIN_FAR);                                                     // ear
  const eye = p.smile > .5 ? 'shut' : 'open';
  if (eye === 'open') circle(-44, -12, 7, [1, .5, 0]); else line([[-54, -10], [-34, -14]], 6, [1, .5, 0]);
  line([[-56, -28], [-30, -32]], 7, [1, .5, 0]);
  if (p.drink < .4) line([[-66, 36], [-46, 40 - 8 * p.smile]], 7, [.6, .6, 0]);
  g.restore();
  // near arm (left) with the can
  const sN = [-12, -768 + br];
  const [e2, w2] = ik(sN, canC.c, 165, 160, -1);
  line([sN, e2], 48, SKIN); line([e2, w2], 44, SKIN);
  can(canC.base[0], canC.base[1], 120, 220, canC.a, [[.75, 0, .85], [.75, 0, .6], [.55, 0, .9]], { tabLift: clamp(p.tab), rim: [.2, .1, .2], lid: [.32, .15, .3] });
  // fist around the can
  circle(w2[0] + 10, w2[1], 34, SKIN);
  for (let f = 0; f < 3; f++) circle(w2[0] - 20, w2[1] - 20 + f * 20, 13, SKIN);
  // fizz spray when the tab opens
  if (p.spray > 0 && p.spray < 1) for (let i = 0; i < 16; i++) {
    const a = -1.2 - hash(i) * .9 + canC.a, v = 120 + hash(i * 3) * 220, s = p.spray;
    circle(canC.top[0] + Math.cos(a) * v * s, canC.top[1] + Math.sin(a) * v * s + 200 * s * s, 6 * (1 - s) + 2, [.75, 0, .2]);
  }
}
function farCan(p) {
  // the can's centre and angle: chest height → mouth (drink) → up to the sun (raise)
  const tilt = .55 * p.drink;
  const mouth = add([8, -800], rot([-6, -82], tilt)); const m = add(mouth, rot([-62, 34], tilt));
  const hl = 110;
  const a = lerp(0, 1.95, ss(p.drink)) + lerp(0, -.25, p.raise);
  const dir = [Math.sin(a), -Math.cos(a)];
  const chest = [-150, -600];
  const drinkC = [m[0] - dir[0] * (hl + 6) , m[1] - dir[1] * (hl + 6)];
  let c = [lerp(chest[0], drinkC[0], ss(p.drink)), lerp(chest[1], drinkC[1], ss(p.drink))];
  c = [lerp(c[0], -150, p.raise), lerp(c[1], -1060, p.raise)];
  const base = [c[0] - dir[0] * hl, c[1] - dir[1] * hl];
  return { c, a, base, top: [c[0] + dir[0] * hl, c[1] + dir[1] * hl] };
}
function seafront(t, sun) {
  // sky bands, morning sun, sea, railing, promenade, palms
  rect(0, 0, W, 520, [0, .1, .28]); rect(0, 520, W, 420, [0, .05, .45]); rect(0, 940, W, 420, [0, 0, .62]);
  circle(sun[0], sun[1], sun[2], [0, 0, 1]);
  rect(0, 1330, W, 190, [.72, 0, 0]);
  for (let i = 0; i < 9; i++) rect(80 + hash(i * 3) * 900, 1350 + i * 18, 40 + hash(i) * 90, 6, [0, 0, 0]);
  rect(0, 1500, W, 420, [0, .14, .4]);
  for (let i = 0; i < 7; i++) rect(0, 1530 + i * 60 + i * i * 6, W, 6, [0, .3, .55]);
  rect(0, 1440, W, 14, [1, 0, 0]); for (let x = 10; x < W; x += 110) rect(x, 1440, 12, 70, [1, 0, 0]);
}
function palm(x, y, h, bend, t) {
  const pts = []; for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push([x + Math.sin(k * 1.4) * bend * k, y - h * k]); }
  curve(pts, 46, [1, .3, 0]);
  const top = pts[8];
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * .5 + Math.sin(t * 1.6 + i) * .05, L = 230 + (i % 2) * 60;
    const q = []; for (let k = 0; k <= 6; k++) { const s = k / 6; q.push([top[0] + Math.cos(a) * L * s, top[1] + Math.sin(a) * L * s + s * s * 120]); }
    curve(q, 36 * (1 - .4), [1, 0, .75]);
  }
}
function runnerPose(t) {
  return {
    t: step(t),
    tab: seg(t, 11.85, 12.05), tabOff: seg(t, 12.3, 12.8), spray: seg(t, 12.0, 12.6),
    drink: eio(seg(t, 12.6, 13.4)) * (1 - eio(seg(t, 14.6, 15.0))),
    raise: back(seg(t, 15.0, 15.4), 1.4),
    smile: t > 14.7 ? 1 : 0,
  };
}
function sRunner(t) {
  clear([0, 0, .28]);
  seafront(t, [540, 700, 180]);
  palm(-40, 1520, 1100, 160, t); palm(1120, 1540, 900, -140, t + 1);
  layer(() => { g.save(); g.translate(560, 1830); g.scale(.92, .92); runner(runnerPose(t)); g.restore(); }, 6);
}
function sRunnerCU(t) {
  clear([0, 0, .28]);
  const z = lerp(1, 1.06, seg(t, 13.5, 15.5));
  cam(z, 540, 900);
  seafront(t, [250, 500, 165]);
  palm(-60, 1700, 1500, 200, t);
  layer(() => { g.save(); g.translate(600, 2950); g.scale(2.3, 2.3); runner(runnerPose(t)); g.restore(); }, 8);
}

// ───────── 5. The table, top-down, 15.5–19.5 ─────────
const HANDS = [
  { a: -2.36, col: [1, 0, 0], can: [[0, 1, .35], [0, 1, .6]] },        // Tropical: pink → coral
  { a: -.78, col: [0, .55, .1], can: [[.75, 0, .85], [.55, 0, .9]] },  // Sunny: green
  { a: .78, col: [.65, .65, 0], can: [[.3, .35, 0], [.38, .4, 0]] },   // Baya: lavender
  { a: 2.36, col: [.5, 0, 1], can: [[.15, 0, 1], [.3, 0, 1]] },        // Clara: lime yellow
];
function topCan(x, y, a, cols) {
  g.save(); g.translate(x, y); g.rotate(a);
  // a can seen from above, tilted toward the centre: body runs outward, the lid is at the inner end
  rrect(-24, -66, 230, 132, 30, cols[0]); rect(120, -66, 90, 132, cols[1]); rect(46, -66, 16, 132, [0, 0, 0]);
  ellipse(-24, 0, 40, 66, 0, [.2, .12, .2]); ellipse(-26, 0, 31, 53, 0, [.32, .2, .3]); rrect(-40, -9, 26, 18, 6, [.2, .12, .2]);
  g.restore();
}
function food() {
  // patatas bravas
  circle(250, 560, 170, [0, 0, 0]); ring(250, 560, 160, 10, [.12, .05, .1]);
  for (let i = 0; i < 14; i++) { g.save(); g.translate(250 + (hash(i * 3) - .5) * 200, 560 + (hash(i * 7) - .5) * 200); g.rotate(hash(i) * 3); rrect(-26, -22, 52, 44, 10, [0, .15, .95]); g.restore(); }
  for (let i = 0; i < 6; i++) blob([[0, 0], [40, -10], [60, 20], [20, 40]].map(([x, y]) => [x + 190 + hash(i * 4) * 90, y + 500 + hash(i * 9) * 90]), [0, 1, 1]);
  for (let i = 0; i < 8; i++) circle(200 + hash(i * 13) * 110, 520 + hash(i * 17) * 110, 9, [0, 0, 0]);
  // pan con tomate
  circle(830, 600, 165, [0, 0, 0]); ring(830, 600, 155, 10, [.12, .05, .1]);
  for (let i = 0; i < 3; i++) { g.save(); g.translate(830, 600); g.rotate(i * 2.1 + .3); ellipse(60, 0, 70, 48, 0, [0, .15, .75]); ellipse(62, 0, 52, 34, 0, [0, .85, .55]); g.restore(); }
  // olives
  circle(260, 1380, 120, [.3, 0, 0]); circle(260, 1380, 100, [.12, 0, .05]);
  for (let i = 0; i < 11; i++) ellipse(260 + (hash(i * 5) - .5) * 140, 1380 + (hash(i * 8) - .5) * 140, 24, 17, hash(i) * 3, [.95, 0, .85]);
  // jamón
  circle(820, 1360, 170, [0, 0, 0]); ring(820, 1360, 160, 10, [.12, .05, .1]);
  for (let i = 0; i < 5; i++) { g.save(); g.translate(820, 1360); g.rotate(i * 1.25); blob([[20, -40], [110, -60], [130, 10], [60, 40], [10, 10]], [0, .6, .12]); line([[30, -30], [110, -48]], 8, [0, .15, 0]); g.restore(); }
  // napkins and forks
  poly([[460, 230], [620, 200], [640, 330], [480, 350]], [0, 0, 0]);
  rect(980, 900, 16, 180, [.35, 0, 0]); rect(70, 960, 16, 180, [.35, 0, 0]);
}
function sTable(t) {
  clear([0, .22, .62]);
  cam(lerp(1, 1.12, eio(seg(t, 15.5, 19.5))), 540, 960, 0, 0, lerp(-.06, .08, seg(t, 15.5, 19.5)));
  for (let x = -400; x < 1500; x += 190) rect(x, -400, 10, 2800, [0, .34, .8]);
  food();
  const tt = step(t);
  for (const [i, hd] of HANDS.entries()) {
    const k = seg(tt, 15.9 + i * .12, 17.9);
    const r = lerp(820, 150, eio(k)) + (t > 18 ? -10 * Math.exp(-(t - 18) * 9) * Math.cos((t - 18) * 40) + 26 * ss(seg(t, 18.9, 19.5)) : 0);
    const dir = [Math.cos(hd.a), Math.sin(hd.a)];
    const hand = [540 + dir[0] * r, 960 + dir[1] * r];
    const sh = [540 + dir[0] * 1400, 960 + dir[1] * 1400];
    layer(() => {
      line([sh, add(hand, [dir[0] * 250, dir[1] * 250])], 110, hd.col);
      line([add(hand, [dir[0] * 270, dir[1] * 270]), add(hand, [dir[0] * 150, dir[1] * 150])], 80, SKIN);
      topCan(hand[0] - dir[0] * 40, hand[1] - dir[1] * 40, hd.a, hd.can);
      for (let f = 0; f < 4; f++) { const p = add(hand, rot([96 + f * 24, 70], hd.a)); circle(p[0], p[1], 17, SKIN); }
      const th = add(hand, rot([110, -70], hd.a)); circle(th[0], th[1], 19, SKIN);
    }, 5);
  }
  if (t >= 18) {   // the clink: three plates, three rings
    const k = t - 18;
    over(() => {
      [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((c, i) => {
        const r = 30 + eo(clamp(k * 1.6)) * (300 + i * 90);
        const w = 26 * (1 - clamp(k * 1.2));
        if (w > .5) ring(540 + (i - 1) * 8, 960 - (i - 1) * 6, r, w, c);
      });
      for (let i = 0; i < 18; i++) {
        const a = i / 18 * 6.28 + hash(i), d = 60 + eo(clamp(k * 2)) * (200 + hash(i * 3) * 200);
        const c = [[1, 0, 0], [0, 1, 0], [0, 0, 1]][i % 3];
        if (k < .7) circle(540 + Math.cos(a) * d, 960 + Math.sin(a) * d, 12 * (1 - k / .7) + 3, c);
      }
    });
  }
}

// ───────── 6. Sunset over Barcelona, 19.5–25 ─────────
function sagrada(x, y, s) {
  // a silhouette of spires of different heights (pinnacles as small discs)
  const sp = [[-150, 330, 30], [-95, 400, 34], [-40, 460, 36], [0, 560, 44], [45, 470, 36], [100, 410, 34], [155, 340, 30], [-200, 250, 26], [205, 260, 26]];
  for (const [dx, h, w] of sp) {
    const bx = x + dx * s, by = y, ww = w * s, hh = h * s;
    poly([[bx - ww, by], [bx - ww * .8, by - hh * .55], [bx - ww * .25, by - hh * .97], [bx + ww * .25, by - hh * .97], [bx + ww * .8, by - hh * .55], [bx + ww, by]], [.85, .7, 0]);
    circle(bx, by - hh, ww * .42, [.85, .7, 0]);
  }
  rect(x - 230 * s, y - 150 * s, 460 * s, 150 * s, [.85, .7, 0]);
  rect(x - 6 * s, y - 640 * s, 12 * s, 70 * s, [.85, .7, 0]); rect(x - 22 * s, y - 620 * s, 44 * s, 12 * s, [.85, .7, 0]);   // top cross
}
function sSunset(t) {
  clear([0, .8, .3]);
  cam(1, 540, 960, 0, lerp(-30, 0, eio(seg(t, 19.5, 25))));
  const bands = [[0, .8, .3], [0, .62, .55], [0, .45, .78], [0, .28, .95], [0, .14, 1]];
  bands.forEach((c, i) => rect(-50, -100 + i * 230, W + 100, i === 4 ? 400 : 232, c));
  circle(540, 860, 230, [0, 0, .3]);
  // hills and city
  blob([[-100, 1000], [100, 900], [300, 940], [520, 880], [760, 930], [980, 870], [1200, 960], [1200, 1060], [-100, 1060]], [.3, .45, .1]);
  for (let i = 0; i < 24; i++) { const x = -40 + i * 50, h = 30 + hash(i * 3.7) * 70; rect(x, 1010 - h, 46, h + 40, [.7, .6, 0]); }
  sagrada(560, 1020, .95);
  // Torre Glòries
  g.beginPath(); g.moveTo(870, 1020); g.lineTo(870, 820); g.quadraticCurveTo(870, 720, 915, 720); g.quadraticCurveTo(960, 720, 960, 820); g.lineTo(960, 1020); g.closePath(); g.fillStyle = 'rgb(179,153,0)'; g.fill();
  palm(110, 1060, 330, 40, t); palm(1000, 1060, 280, -30, t + 2);
  // beach
  rect(-50, 1040, W + 100, 1000, [0, .25, .55]);
  rect(-50, 1040, W + 100, 16, [.5, .5, 0]);
  rect(-50, 1430, W + 100, 700, [.22, .35, .6]);
  // sun on the wet sand: a broken reflection
  for (let i = 0; i < 9; i++) { const y = 1450 + i * 46, w = 260 - i * 18 + Math.sin(t * 3 + i) * 20; rect(540 - w / 2, y, w, 16, [0, .1, .9]); }
  // long shadows toward us, then the cans
  const CANS = [[230, [[0, 1, .35], [0, 1, .6]], -.04], [420, [[.75, 0, .85], [.55, 0, .9]], .03], [660, [[.3, .35, 0], [.38, .4, 0]], -.02], [860, [[.15, 0, 1], [.3, 0, 1]], .05]];
  for (const [x] of CANS) over(() => poly([[x - 66, 1636], [x + 66, 1636], [x + 170, 1920], [x - 10, 1920]], [.35, .3, 0]));
  // waves: the foam edge runs up from the bottom at 21.0 and 23.0
  const wv = t => Math.max(0, Math.sin(Math.PI * clamp((t - 20.7) / 1.8))) * 1 + Math.max(0, Math.sin(Math.PI * clamp((t - 22.7) / 1.9))) * .85;
  const wl = 1830 - 300 * wv(t);
  for (const [x, cols, a] of CANS) {
    const bob = Math.sin(t * 3 + x) * 2 + (t > 21.25 && t < 22.5 ? Math.sin((t - 21.25) * 20) * 3 * Math.exp(-(t - 21.25) * 3) : 0);
    layer(() => can(x, 1640 + bob, 150, 270, a, cols, { drops: true }), 5);
  }
  // water from the bottom of the frame
  const pts = []; for (let i = 0; i <= 24; i++) { const x = i / 24 * (W + 100) - 50; pts.push([x, wl + Math.sin(i * 1.3 + t * 4) * 16 + Math.sin(i * .5 - t * 2) * 22]); }
  g.beginPath(); g.moveTo(-50, 2100); pts.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(W + 50, 2100); g.closePath(); g.fillStyle = 'rgb(179,64,51)'; g.fill();
  line(pts, 22, [0, 0, 0]);
  for (let i = 0; i < 10; i++) rect(80 + hash(i * 5) * 900, wl + 60 + i * 40, 60 + hash(i) * 120, 7, [0, 0, 0]);
  // splashes around the cans
  for (const [ts, amp] of [[21.25, 1], [23.25, .8]]) {
    const k = t - ts; if (k < 0 || k > .9) continue;
    for (let i = 0; i < 40; i++) {
      const x0 = CANS[i % 4][0], a = -Math.PI / 2 + (hash(i * 3.3) - .5) * 2.2, v = (300 + hash(i * 7) * 500) * amp;
      const x = x0 + Math.cos(a) * v * k, y = 1610 + Math.sin(a) * v * k + 1200 * k * k;
      circle(x, y, 7 + hash(i) * 8, i % 3 ? [0, 0, 0] : [.5, 0, .1]);
    }
  }
  // bubbles rise from the foam toward the sun: the echo of the first shot
  if (t > 23.4) bubbles(t, 23.4, 77, 22, 200, 880, 700, 1700, 250, 420, 6, 22);
  id();
  logo(t);
}
// The LŌV ferments logo, printed into the sky: paper-white letters (knockouts) over a Pink double-hit that settles into register.
export const LOGO = { t0: 21.5, full: 22.35, box: [290, 50, 810, 420] };
function logoShapes(t, dx, dy, c) {
  const pop = (a, d = .22) => back(seg(t, a, a + d), 2.4);
  // O: the bubble that became the sun becomes the letter
  const o = pop(21.5, .3); if (o > 0) circle(545 + dx, 218 + dy, 92 * o, c);
  // L
  const l = pop(21.625); if (l > 0) { g.save(); g.translate(330 + dx, 307 + dy); g.scale(l, l); rect(-30, -180, 62, 180, c); rect(-30, -52, 132, 52, c); g.restore(); }
  // V
  const v = pop(21.75); if (v > 0) { g.save(); g.translate(725 + dx, 218 + dy); g.scale(v, v); poly([[-80, -90], [-16, -90], [0, -30], [16, -90], [80, -90], [28, 90], [-28, 90]], c); g.restore(); }
  // macron
  const m = eo(seg(t, 21.875, 22.05)); if (m > 0) rect(450 + dx, 64 + dy, 190 * m, 28, c);
  // ferments: rolled on from left to right
  const w = eio(seg(t, 22.0, 22.35));
  if (w > 0) { g.save(); g.beginPath(); g.rect(0, 300, 300 + 520 * w, 140); g.clip(); g.font = '400 112px "IM Fell English"'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = Array.isArray(c) ? `rgb(${c.map(v => Math.round(v * 255)).join(',')})` : c; g.fillText('ferments', 545 + dx, 400 + dy); g.restore(); }
}
function logo(t) {
  if (t < LOGO.t0) return;
  const k = ss(seg(t, 21.5, 23.2));
  const ox = lerp(26, 9, k), oy = lerp(-18, 6, k);
  over(() => logoShapes(t, ox, oy, [0, .9, 0]));   // the Pink plate hit, out of register
  logoShapes(t, 0, 0, [0, 0, 0]);                   // paper knockout on top
}

const SCENE = { can: sCan, workshop: sWorkshop, macro: sMacro, runner: sRunner, runnerCU: sRunnerCU, table: sTable, sunset: sSunset };

// ───────── Frame ─────────
export function renderFilm(t) {
  t = clamp(t, 0, DUR - 1e-3);
  const [shot, si] = shotAt(t);
  id(); g.globalCompositeOperation = 'source-over';
  SCENE[shot[0]](t);
  id();
  const pl = plates(t);
  return { off: regist(t), seed: Math.floor(t * 12), sheet: si * 3.7 + 1, boil: .35, ...pl };
}
