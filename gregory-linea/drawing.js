// "Una línea por Gràcia": one continuous line draws Gregory's portrait, then the street he walks down.
// Paper units, y down. The final picture: portrait on top (face centre 0,-640), a lamp post from his right shoulder,
// row 1 (ground y = 0) runs right → left: Flors (florist), Gregory walking, Cafè; the line curves down the left margin;
// row 2 (ground y = 560) runs left → right: Forn (bakery), Gregory walking, his studio. Every shop window holds a little reel
// on a stand; the studio's reel is the one stretch of red.
// Gregory: short tousled hair with volume on top, a full beard greying at the chin, an oversized crew-neck sweater.

const n = v => +v.toFixed(1);
function smoothPts(pts) {   // Catmull-Rom → Bézier, current point must be pts[0]
  let d = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${n(c1[0])},${n(c1[1])} ${n(c2[0])},${n(c2[1])} ${p2[0]},${p2[1]}`;
  }
  return d;
}

// ---------- portrait ----------
// eyes and nose first (macro opening), then brows, ears, beard line + moustache, hair, beard outline, neck, shoulders
const almond = (xi, xo, y, s) => ` C ${xi + s * 10},${y - 12} ${xo - s * 12},${y - 12} ${xo},${y} C ${xo - s * 12},${y + 8} ${xi + s * 10},${y + 8} ${xi},${y}`;
const pupil = (x, y) => ` C ${x - 3},${y - 6} ${x + 5},${y - 6} ${x + 5},${y} C ${x + 5},${y + 5} ${x - 3},${y + 5} ${x - 3},${y}`;
const HAIR = [[96, -724], [104, -748], [94, -776], [70, -794], [44, -798], [30, -812], [8, -816], [-6, -804], [-28, -808], [-54, -798], [-78, -782], [-94, -760], [-100, -736], [-98, -716]];
const FACE = `M 22,-676` + almond(22, 66, -676, 1) + ` C 30,-678 36,-680 41,-679` + pupil(43, -678) + ` C 36,-680 30,-678 22,-676`   // right eye
  + ` C 18,-686 16,-696 16,-704 C 32,-714 56,-713 78,-700`                                   // up to the right brow, outwards
  + ` C 92,-694 100,-682 100,-664 C 110,-670 122,-662 120,-644 C 118,-628 108,-622 100,-626`   // right temple, right ear
  + ` C 88,-612 72,-598 60,-580 C 42,-588 18,-588 0,-580 C -18,-588 -42,-588 -60,-580`        // beard line on the cheek, moustache
  + ` C -72,-598 -88,-612 -100,-626 C -108,-622 -118,-628 -120,-644 C -122,-662 -110,-670 -100,-664`   // left ear
  + ` C -100,-682 -92,-694 -78,-700 C -56,-713 -32,-714 -16,-704 C -16,-696 -18,-686 -22,-676`  // left brow inwards, down to the eye
  + almond(-22, -66, -676, -1) + ` C -30,-678 -36,-680 -41,-679` + pupil(-43, -678) + ` C -36,-680 -30,-678 -22,-676`
  + ` C -16,-650 -20,-626 -24,-608 C -28,-596 -18,-589 -8,-594 C -4,-588 4,-588 8,-594 C 18,-589 28,-596 24,-608 C 20,-626 16,-650 22,-676`   // nose
  + ` C 18,-686 16,-696 16,-704 C 32,-714 56,-713 78,-700 C 88,-704 94,-712 96,-724`          // back up the right brow (retrace) to the temple
  + smoothPts(HAIR)                                                                         // tousled hair, right to left, open over the forehead
  + ` C -98,-700 -100,-682 -100,-664 C -110,-670 -122,-662 -120,-644 C -118,-628 -108,-622 -100,-626`;   // down the left temple, retrace the ear
const FACE2 = `M -100,-626 C -108,-584 -104,-536 -80,-504 C -64,-484 -50,-480 -40,-484 C -30,-474 -14,-470 0,-472 C 14,-470 30,-474 40,-484 C 50,-480 64,-484 80,-504`
  + ` C 104,-536 108,-584 100,-626`;                                                     // beard outline, left to right
const NECK = `M 100,-626 C 108,-584 104,-536 80,-504 C 72,-488 66,-468 64,-446`         // retrace the right side, the neck
  + ` C 36,-428 -36,-428 -64,-446 C -66,-468 -70,-488 -78,-504 C -70,-488 -66,-468 -64,-446`   // crew-neck collar, left side of the neck
  + ` C -110,-440 -220,-426 -282,-332 C -220,-426 -110,-440 -64,-446`                     // left shoulder, out and back (retrace)
  + ` C -36,-428 36,-428 64,-446 C 130,-440 240,-428 300,-370`                              // collar (retrace), right shoulder
  + ` C 330,-342 380,-362 410,-392 C 430,-412 452,-404 450,-384 C 448,-366 432,-366 434,-380`;  // the shoulder line becomes a lamp post's curl
const POST = `M 434,-470 C 438,-420 440,-360 440,-300 L 440,0`;
const PY = -90;   // the portrait sits higher than the street

// ---------- a shop, drawn while the line travels left (mirror it with fx:-1 for row 2) ----------
// local: ground y = 0, from x = +a (arrival) to x = -a (exit). Window on the right with a little reel on a stand, door on the left.
function shop(a, opt = {}) {
  const m = opt.m || 1;   // −1 when the shop will be mirrored: keeps the play triangle pointing right
  const h = opt.h || 300, aw = h * .72, sc = 22, xd0 = -a + 18, xd1 = -a + 84, xw0 = -a + 104, xw1 = a - 18, xr = (xw0 + xw1) / 2;
  let d = `M ${a},0 L ${-a},0 L ${-a},${-h} L -36,${-h} C -26,${-h} -18,${-h - 30} 0,${-h - 30} C 18,${-h - 30} 26,${-h} 36,${-h} L ${a},${-h}`;   // facade + modernista crest
  d += ` L ${a},${-aw} L ${-a},${-aw} L ${-a},${-aw + 20}`;                                  // awning top
  for (let x = -a; x < xw1 - 1; x += sc) { const x2 = Math.min(xw1, x + sc); d += ` Q ${n((x + x2) / 2)},${-aw + 44} ${n(x2)},${-aw + 20}`; }   // scalloped valance
  const y0 = -aw + 20;
  d += ` L ${xw1},-28 L ${xr + 8},-28`;   // (the stand sits at xr ∓ 8)                                                   // window right frame, sill (to the stand)
  const b = xr - 8 * m, tip = xr + 18 * m;
  const reel = ` L ${b},-28 L ${b},-44 L ${b},-80 L ${b},-112 L ${tip},-96 L ${b},-80 L ${b},-44`
    + ` L ${xr - 30},-44 L ${xr - 30},-150 L ${xr + 30},-150 L ${xr + 30},-44 L ${b},-44 L ${b},-28`;
  const rest = ` L ${xw0},-28 L ${xw0},${y0} L ${xd1},${y0} L ${xd1},0 L ${xd0},0 L ${xd0},-168 L ${xd1},-168 L ${xd1},0 L ${-a},0`;
  return opt.split ? [d, `M ${xr + 8},-28` + reel, `M ${b},-28` + rest] : [d + reel + rest];
}

// ---------- Gregory walking (facing left; the line arrives at his back foot) ----------
const WALK = `M 50,0 L 30,0 C 34,-4 32,-10 26,-12 C 22,-40 16,-66 12,-88 C 28,-94 34,-122 28,-150 C 24,-160 14,-166 8,-168`
  + ` C 22,-178 26,-202 18,-214 C 12,-226 -4,-232 -12,-226 C -18,-234 -28,-230 -26,-220`        // back of head, tousled top, a flick at the front
  + ` C -28,-212 -27,-205 -29,-200 C -35,-196 -31,-191 -28,-190`                              // forehead, nose
  + ` C -32,-186 -29,-182 -31,-178 C -28,-172 -24,-170 -20,-168 C -14,-162 -8,-164 -4,-166`      // beard
  + ` C -14,-160 -26,-150 -28,-130 C -32,-116 -42,-100 -48,-90 C -51,-84 -46,-79 -41,-85 C -35,-96 -30,-106 -28,-110`   // chest, arm swinging forward, hand
  + ` C -28,-100 -26,-92 -24,-88 C -14,-90 2,-90 12,-88`                                       // oversized sweater hem
  + ` C -2,-88 -14,-88 -24,-88 C -30,-60 -40,-30 -46,-8 C -50,-3 -58,-2 -62,0 L -72,0`;        // front leg striding, shoe

// row positions
const FLOR = 280, CAFE = -275, FORN = -285, STUDIO = 230;
const studio = shop(180, { h: 330, split: true, m: -1 });
export const SIGNS = [
  { text: 'Flors', x: FLOR, y: -258 }, { text: 'Cafè', x: CAFE, y: -258 },
  { text: 'Forn', x: FORN, y: 560 - 258 }, { text: 'Gregory Lopez · studio', x: STUDIO, y: 560 - 286, small: true },
];
export const ROW1 = 0, ROW2 = 560;

// segment table: id, time window, parts; style = line voice; red = indices of red parts
export const SEGS = [
  { id: 'face', style: 'portrait', t: [0.7, 4.0], parts: [{ d: FACE, tf: { y: PY } }], slowK: 2.6 },
  { id: 'beard', style: 'portrait', t: [4.0, 4.9], parts: [{ d: FACE2, tf: { y: PY } }], slowK: 1.4 },
  { id: 'neck', style: 'street', t: [4.9, 5.9], parts: [{ d: NECK, tf: { y: PY } }, { d: POST }], slowK: 1.2 },
  { id: 'flors', style: 'street', t: [5.9, 7.7], parts: [{ d: `M 440,0 L 410,0` }, ...shop(130).map(d => ({ d, tf: { x: FLOR } })), { d: `M 150,0 L 90,0` }], slowK: 1.4 },
  { id: 'walk1', style: 'street', t: [7.7, 8.5], parts: [{ d: WALK, tf: { x: 40 } }, { d: `M -32,0 L -130,0` }], slowK: 1.8 },
  { id: 'cafe', style: 'street', t: [8.5, 10.4], parts: [...shop(145).map(d => ({ d, tf: { x: CAFE } })), { d: `M -420,0 L -460,0 C -530,0 -530,560 -460,560 L -420,560` }], slowK: 1.4 },
  { id: 'forn', style: 'street', t: [10.4, 12.4], parts: [...shop(135, { m: -1 }).map(d => ({ d, tf: { x: FORN, y: ROW2, fx: -1 } })), { d: `M -150,560 L -110,560` }], slowK: 1.4 },
  { id: 'walk2', style: 'street', t: [12.4, 13.2], parts: [{ d: WALK, tf: { x: -60, y: ROW2, fx: -1 } }, { d: `M 12,560 L 50,560` }], slowK: 1.8 },
  { id: 'studio', style: 'street', t: [13.2, 16.0], parts: studio.map(d => ({ d, tf: { x: STUDIO, y: ROW2, fx: -1 } })).concat([{ d: `M 410,560 L 470,560` }]), slowK: 1.8, red: [1],
    marks: [] },
];
