// "Il libro di Natale": La Pasticceria di Gràcia, 25 s, 1080×1920, 30 fps. A pop-up book on a walnut table, one page per beat of the story.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp, lerp, seg, ss, eio, eo, ei, back, spring, mulberry, track, TAU } from './engine/lib.js';
import { cv } from './engine/paper.js';
import { makeBook, texOf, BW, BD, PG } from './engine/book.js';
import { cutMesh, particles, thread } from './engine/cutmesh.js';
import { makePost } from './engine/post.js';
import * as A from './art.js';
import { B, FLAV, PAN } from './art.js';
import * as HUD from './hud.js';

const W = 1080, H = 1920, DUR = 42.5;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('stage').appendChild(renderer.domElement);
const ov = document.getElementById('ov'), OX = ov.getContext('2d');
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(34, W / H, .004, 30);
const post = makePost(renderer, scene, cam, W, H);
post.bloom.strength = .3; post.bloom.threshold = 1.05; post.bloom.radius = .4;
renderer.toneMappingExposure = .95;

// ---------- assets ----------
await Promise.all(['700 60px Poppins', '600 60px Cormorant', 'italic 600 60px Cormorant', '700 60px Cormorant'].map(f => document.fonts.load(f, 'Aàí')));
const img = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
const [imPan, imLuca, imEntr, imLogo] = await Promise.all(['panettone', 'luca_illiano', 'entrada_tienda', 'azulejo_logo'].map(n => img(`assets/${n}.jpg`)));
// the room: RoomEnvironment light (no HDRI download needed) + a warm, blurred background with fairy-light bokeh
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .35;
{
  const c = cv(540, 960), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 960);
  g.addColorStop(0, '#2b1d16'); g.addColorStop(.6, '#4a3122'); g.addColorStop(1, '#6b4a33'); x.fillStyle = g; x.fillRect(0, 0, 540, 960);
  const R = mulberry(4); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 60; i++) { const px = R() * 540, py = 80 + R() * 420 + Math.sin(px / 60) * 30, r = 6 + R() * 16, gg = x.createRadialGradient(px, py, 0, px, py, r); gg.addColorStop(0, 'rgba(255,200,120,.55)'); gg.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = gg; x.fillRect(px - r, py - r, r * 2, r * 2); }
  const bg = new THREE.CanvasTexture(c); bg.colorSpace = THREE.SRGBColorSpace; scene.background = bg;
}
const tl = new THREE.TextureLoader();
const wt = n => { const t = tl.load(`assets/polyhaven/walnut_${n}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.2, 1.4); t.anisotropy = 12; return t; };
const wdiff = wt('diff'); wdiff.colorSpace = THREE.SRGBColorSpace;
const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, .04, 1.7), new THREE.MeshStandardMaterial({ map: wdiff, normalMap: wt('nor'), roughnessMap: wt('rough'), color: '#c9a88a', envMapIntensity: .6 }));
desk.position.set(0, -.02, .25); desk.receiveShadow = true; scene.add(desk);
const gl = new GLTFLoader();
async function prop(name, x, z, s, ry) {
  const m = (await gl.loadAsync(`assets/polyhaven/${name}/${name}.gltf`)).scene;
  m.position.set(x, 0, z); m.scale.setScalar(s); m.rotation.y = ry; m.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  scene.add(m); return m;
}
const lamp = await prop('desk_lamp_arm_01', -.36, .45, .55, -.76);
lamp.traverse(o => { if (o.isMesh && o.material.name.includes('light')) { o.material = o.material.clone(); o.material.emissive = new THREE.Color('#ffd9a0'); o.material.emissiveIntensity = 6; } });
const tea = await prop('tea_set_01', .05, -.02, 1, 0);
{ const keep = { tea_set_01_teapot_01: [.4, .12, .5], tea_set_01_teapot_01_lid: [.4, .12, .5], tea_set_01_cup_small_01: [.33, .48, 2.2], tea_set_01_saucer_circular_04: [.33, .48, 0] }, dead = [];
  tea.traverse(o => { if (!o.name.startsWith('tea_set_01_')) return; const k = keep[o.name]; if (!k) dead.push(o); else { o.position.x = k[0]; o.position.z = k[1]; o.rotation.y = k[2]; } });
  dead.forEach(o => o.parent && o.parent.remove(o)); }

// ---------- the book ----------
const book = makeBook(A.coverCanvases()); scene.add(book.root); book.setOpen(Math.PI / 2);
// each page lasts as long as its words need to be read (chars/12 + 1 s); page turns on the bar lines of the 6/8 (1 bar = 1.0 s)
const TURN = [4.0, 8.0, 14.5, 19.0, 23.0, 27.0, 31.0, 37.5];
const GLZ = [1.0, .6, .6, .6], TOP = [2.0, 1.2, 1.2, 1.2];   // glaze / toppings delay after each flavour page opens
const spreadAt = t => { let s = 0; for (let i = 0; i < TURN.length; i++) if (t >= TURN[i]) s = i + 1; return s; };
const SP = [
  { sky: A.plainpage(B.noche, 3), ground: A.plainpage('#18223b', 4) },
  { sky: A.wallpage(B.rosa, B.oro, .35, 5), ground: (() => { const c = A.wallpage(B.panBg, B.oro, .18, 6, 300, { frame: B.oro }); const x = c.getContext('2d'); x.fillStyle = B.oro; x.font = 'italic 600 120px Cormorant'; x.textAlign = 'center'; x.fillText('Hecho en Gràcia', A.PW / 2, A.PH * .66); return c; })() },
  ...FLAV.map((f, i) => ({ sky: A.wallpage(f.bg, f.bg === '#3A241C' ? '#6b4a32' : B.oro, f.bg === '#3A241C' ? .5 : .3, 10 + i), ground: A.plainpage(f.bg, 20 + i, { frame: f.bg === '#3A241C' ? '#6b4a32' : B.oro }) })),
  { sky: A.wallpage(B.rosa, B.oro, .3, 30, 300, { band: null }), ground: A.plainpage(B.rosa, 31, { frame: B.oro }) },
  { sky: A.streetSky(), ground: A.plainpage('#b8aea4', 40, { slabs: true }) },
  { sky: A.wallpage(B.noche, B.oro, .45, 50), ground: A.wallpage('#18223b', B.oro, .25, 51) },
].map(s => ({ sky: texOf(s.sky), ground: texOf(s.ground) }));

// ---------- pop-up pieces ----------
// each piece lies flat on its page and springs up around its bottom edge (dir −1 lies back, +1 lies forward face-down)
const PIECES = [];
function piece(spread, item, x, y, z, o = {}) {
  const inner = cutMesh(item, { s: o.s ?? 1 }), g = new THREE.Group(); g.add(inner); g.position.set(x, y, z); book.stage.add(g);
  const p = { g, inner, spread, x, y, z, dir: o.dir ?? (z < .1 ? -1 : 1), rise: (spread ? TURN[spread - 1] : 0) + (o.d ?? .12 + (.3 - z) * .5), fold: spread < TURN.length ? TURN[spread] - .4 : 99, ...o };
  PIECES.push(p); return p;
}
function updatePieces(t) {
  for (const p of PIECES) {
    const k = (p.manual ? 1 : back(seg(t, p.rise, p.rise + .42), 1.7)) * (1 - ss(seg(t, p.fold, p.fold + .18)));
    p.g.visible = k > .003 && t >= (p.manual ? p.show ?? 0 : p.rise) && t < p.fold + .2;
    if (!p.manual) p.g.rotation.x = p.dir * (Math.PI / 2) * (1 - k);
    p.k = k;
  }
}
const ZP = .12;   // the main object's depth on every page
// 0 · hook: the grey box drops in, the stamp hits
const box = piece(0, A.greyBox(false), 0, 0, ZP, { manual: true });
const boxS = cutMesh(A.greyBox(true)); box.g.add(boxS);
const stampP = piece(0, A.stamp(), .004, 0, ZP + .012, { manual: true });
// 1 · the real panettone (the client's photo, as a print)
const panPhoto = piece(1, A.photoCard(imPan, .105), 0, 0, ZP, { d: .12 });
// 2–5 · the paper panettone, one per flavour: dome, glaze (drops), case
const PANS = FLAV.map((f, i) => {
  const s = 2 + i;
  const domeP = piece(s, A.dome(), 0, PAN.caseH - .014, ZP - .004, { d: .14, dir: -1 });
  const caseP = piece(s, A.pcase(), 0, 0, ZP + .004, { d: .12, dir: 1 });
  const glazeP = piece(s, A.glaze(f.glaze, 3 + i), 0, 0, ZP, { manual: true });
  const n = f.top === 'pista' ? 46 : 16, R = mulberry(7 + i * 31), tops = [];
  for (let j = 0; j < n; j++) {
    const m = cutMesh(A.topping(f.top, 100 + j + i * 50)); const u = (R() - .5) * 2, yy = PAN.caseH + .044 - u * u * .022 - R() * .014;
    m.userData.to = [u * .043, yy, ZP + .0035 + R() * .001]; m.userData.rz = (R() - .5) * 2.4; m.userData.d = R() * .35; book.stage.add(m); tops.push(m);
  }
  return { s, f, domeP, caseP, glazeP, tops, T: TURN[s - 1], g: GLZ[i], tp: TOP[i] };
});
// 6 · Luca: his photo opens like a door on a hinge, a tricolour ribbon below
const lucaHinge = new THREE.Group(); lucaHinge.position.set(-.046, 0, ZP); book.stage.add(lucaHinge);
const lucaCard = cutMesh(A.photoCard(imLuca, .088)); lucaCard.position.x = .046; lucaHinge.add(lucaCard);
const lucaRib = piece(6, A.ribbon(.07), 0, .0, ZP + .03, { d: .5, dir: 1 });
// 7 · Carrer de Verdi
const fac = piece(7, A.facade(), 0, 0, .035, { d: .1, dir: -1 });
const awnG = new THREE.Group(); awnG.position.set(.009, .145, .006); fac.inner.add(awnG);
const awn = cutMesh(A.awning(), { s: .72 }); awnG.add(awn);
const plq = cutMesh(A.plaque(), { s: .85 }); plq.position.set(-.06, .175, .004); fac.inner.add(plq);
const frameP = piece(7, A.framedPhoto(imEntr, .078), .072, 0, .2, { d: .55, dir: 1 });
const BULBS = []; for (let i = 0; i < 15; i++) { const u = i / 14, x = -.14 + u * .28, y = .205 - Math.sin(u * Math.PI) * .018 + Math.sin(u * 22) * .0015;
  const off = cutMesh(A.bulb(false)), on = cutMesh(A.bulb(true)); const g = new THREE.Group(); g.add(off, on); g.position.set(x, y, .006); fac.inner.add(g); BULBS.push({ g, off, on, i }); }
const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 15 }, (_, i) => { const u = i / 14; return new THREE.Vector3(-.145 + u * .29, .207 - Math.sin(u * Math.PI) * .018, .006); })), 60, .0004, 5), new THREE.MeshStandardMaterial({ color: '#2b2b2b' }));
fac.inner.add(wire);
const pinG = new THREE.Group(); book.stage.add(pinG); const pinM = cutMesh(A.pin()); pinG.add(pinM); const pinT = thread(.4); pinT.position.y = .043; pinG.add(pinT);
// 8 · the end: the azulejo logo (the client's photo, untouched), a tricolour ribbon
const logoP = piece(8, A.photoCard(imLogo, .1, { corners: false }), 0, 0, ZP - .01, { d: .3, dir: -1 });
const ribEnd = piece(8, A.ribbon(.13), 0, -.002, ZP + .02, { d: .6, dir: 1 });

// ---------- particles: gold stars (reveal, end), glow of the garland ----------
function spriteTex(fn, n = 128) { const c = cv(n, n), x = c.getContext('2d'); fn(x, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const starTex = spriteTex((x, n) => { x.translate(n / 2, n / 2); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = i % 2 ? n * .1 : n * .48; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); const g = x.createRadialGradient(0, 0, 0, 0, 0, n * .3); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-n / 2, -n / 2, n, n); });
const glowTex = spriteTex((x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); });
const addMat = (map, col) => new THREE.MeshBasicMaterial({ map, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const quad = new THREE.PlaneGeometry(1, 1);
const bb = fn => (i, t) => { const p = fn(i, t); if (p) { const e = new THREE.Euler().setFromQuaternion(cam.quaternion); p.rx = e.x; p.ry = e.y; p.rz = e.z + (p.spin || 0); } return p; };
const PS = [];
const BURSTS = [[TURN[0] + .05, 0, .07, 70, 1.6], [TURN[7] + .3, 0, .1, 60, 1.4]];   // [t0, x, y, n, life]
for (const [t0, bx, by, n, life] of BURSTS) {
  const p = particles(quad, addMat(starTex, new THREE.Color(2.4, 1.9, .9)), n, bb((i, t) => {
    const R = mulberry(i * 13 + t0 * 10), k = (t - t0 - R() * .25) / life; if (k < 0 || k > 1) return null;
    const a = R() * TAU, sp = .05 + R() * .09;
    return { x: bx + Math.cos(a) * sp * eo(k), y: by + Math.sin(a) * sp * eo(k) * .9 - k * k * .03, z: ZP + .02 + (R() - .5) * .03, s: .007 * Math.sin(k * Math.PI) * (.5 + R()), spin: t * 3 + i };
  }));
  book.stage.add(p); PS.push(p);
}
const fallStars = particles(quad, addMat(starTex, new THREE.Color(2.2, 1.8, .9)), 70, bb((i, t) => {
  const T8 = TURN[7] + .1; if (t < T8) return null; const R = mulberry(i * 7 + 3), per = 2.2 + R() * 1.6, k = ((t - T8 + R() * per) % per) / per;
  return { x: (R() - .5) * .3, y: .3 - k * .3, z: .03 + R() * .2, s: .0045 * (.5 + R()) * Math.min(1, (t - T8) * 3), spin: t * 2 + i };
}));
book.stage.add(fallStars); PS.push(fallStars);
const garGlow = particles(quad, addMat(glowTex, new THREE.Color(1.6, 1.15, .5)), 15, bb((i, t) => {
  if (spreadAt(t) !== 7) return null; const on = seg(t, TURN[6] + 1.4 + i * .03, TURN[6] + 1.5 + i * .03); if (on <= 0) return null;
  const b = BULBS[i].g, v = new THREE.Vector3(); b.getWorldPosition(v); book.stage.worldToLocal(v);
  return { x: v.x, y: v.y - .006, z: v.z + .003, s: .022 * on * (.85 + .15 * Math.sin(t * 5 + i * 2)) };
}));
book.stage.add(garGlow); PS.push(garGlow);

// ---------- lights ----------
const spot = new THREE.SpotLight('#ffe2c0', 1.1, 3, .8, .65, 2); spot.position.set(-.25, .42, .55); spot.target.position.set(0, .05, .1);
spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -.00006; spot.shadow.normalBias = .0004; spot.shadow.radius = 4; spot.shadow.camera.near = .05; spot.shadow.camera.far = 2;
scene.add(spot, spot.target);
const hemi = new THREE.HemisphereLight('#fff1e0', '#8a6a50', .35); scene.add(hemi);
const fill = new THREE.DirectionalLight('#ffd6a8', .35); fill.position.set(.4, .3, .6); scene.add(fill);
const shopGlow = new THREE.PointLight('#ffb560', 0, .25, 2); shopGlow.position.set(.01, .06, .08); book.stage.add(shopGlow);

// ---------- camera: one key list per shot (pos xyz, target xyz, fov, aperture) ----------
const FA = (z0 = .64, z1 = .60) => [[0, [0, .165, z0, 0, .078, .1, 34, 1.6]], [2.2, [0, .158, z1, 0, .078, .1, 34, 1.6]]];   // frontal
const FB = (sx = 1) => [[0, [.09 * sx, .12, .5, 0, .072, .11, 34, 1.9]], [2.6, [.075 * sx, .115, .47, 0, .072, .11, 34, 1.9]]];   // closer, from the side
const FC = () => [[0, [-.05, .23, .6, 0, .07, .1, 34, 1.5]], [2.6, [-.04, .22, .57, 0, .07, .1, 34, 1.5]]];   // higher 3/4
const SHOTS = [
  [0, [[0, [0, .16, .62, 0, .07, .12, 34, 1.6]], [2, [0, .15, .58, 0, .068, .12, 34, 1.6]]]],
  [2.0, [[0, [.06, .11, .52, 0, .048, .12, 34, 1.9]], [2, [.05, .105, .49, 0, .048, .12, 34, 1.9]]]],
  [3.78, FA()], [6.0, FB(-1)],
  [7.78, FA()], [10.0, FB()], [12.0, FC()],
  [14.28, FA()], [16.5, FB(-1)],
  [18.78, FA()], [21.0, FB()],
  [22.78, FA()], [25.0, FB(-1)],
  [26.78, FA()], [29.0, [[0, [0, .13, .5, 0, .085, .1, 34, 2]], [2, [0, .128, .47, 0, .085, .1, 34, 2]]]],
  [30.78, [[0, [0, 1.15, 1.45, 0, .02, .1, 34, .45]], [.9, [0, 1.1, 1.4, 0, .025, .1, 34, .45]], [2.2, [0, .16, .78, .005, .1, .05, 34, 1.3]], [4.2, [.01, .17, .8, 0, .115, .05, 34, 1.3]]]],
  [35.0, [[0, [.12, .12, .5, .03, .09, .08, 34, 1.7]], [2.5, [.1, .12, .47, .03, .09, .08, 34, 1.7]]]],
  [37.28, [[0, [0, .17, .74, 0, .083, .09, 34, 1.5]], [1.2, [0, .16, .68, 0, .083, .09, 34, 1.5]], [5.2, [0, .153, .63, 0, .083, .09, 34, 1.5]]]],
].map(([t0, k]) => [t0, track(k)]);
function camAt(t) {
  let s = SHOTS[0]; for (const S of SHOTS) if (t >= S[0]) s = S;
  const c = s[1](t - s[0]);
  const sh = Math.exp(-Math.max(0, t - 1.0) * 14) * (t >= 1.0 ? 1 : 0) * .004;   // the stamp shakes the table
  return { p: [c[0] + Math.sin(t * 97) * sh, c[1] + Math.sin(t * 131) * sh, c[2]], g: [c[3], c[4], c[5]], fov: c[6], ap: c[7] };
}

// ---------- texts ----------
const SIGNS = [
  { id: 'hook', t0: .05, t1: 3.75, style: 'hook', lines: ['¿Otra vez panettone', 'del súper?'], y: 300 },
  { id: 's2', t0: 4.2, t1: 7.75, style: 'title', lines: ['Este año, regala', 'uno de verdad.'], y: 290 },
  { id: 'head', t0: 8.15, t1: 11.1, style: 'title', lines: ['4 sabores'], sub: '¿cuál eliges?', y: 290 },
  { id: 'f1', t0: 11.2, t1: 14.25, style: 'title', lines: ['Clásico'], sub: 'el de toda la vida', y: 290 },
  { id: 'f2', t0: 14.7, t1: 18.75, style: 'title', lines: ['Pistacho'], sub: 'crema y granillo de pistacho', y: 290 },
  { id: 'f3', t0: 19.2, t1: 22.75, style: 'choc', lines: ['Chocolate'], sub: 'para los más golosos', y: 290 },
  { id: 'f4', t0: 23.2, t1: 26.75, style: 'title', lines: ['Avellana'], sub: 'tostada y crujiente', y: 290 },
  { id: 'luca', t0: 27.2, t1: 30.75, style: 'title', lines: ['Luca Illiano'], sub: 'maestro pastelero', y: 290 },
  { id: 'calle', t0: 33.0, t1: 37.25, style: 'title', lines: ['Carrer de Verdi, 58'], sub: 'Te esperamos aquí.', y: 290 },
  { id: 'fin', t0: 37.8, t1: 42.45, style: 'dark', lines: ['Buon Natale'], linesB: ['Verdi, 58 · Gràcia'], flip: 40.0, y: 280, minW: 760 },
];
const COUNTER = { t0: 8.35, t1: 26.75, flips: [TURN[2] + .05, TURN[3] + .05, TURN[4] + .05], x: 920, y: 560 };
const BEATS = []; for (let b = 39.0; b < DUR; b += .5) BEATS.push(b);
const BUTTON = { t0: 38.85, x: 540, y: 1465, beats: BEATS };

// ---------- sound events ----------
const T7 = TURN[6];
const EV = [];
EV.push({ t: .22, type: 'boxdrop' }, { t: .78, type: 'whoosh' }, { t: 1.0, type: 'stamp' }, { t: TURN[0] + .05, type: 'sparkle', d: 1.6 }, { t: TURN[7] + .3, type: 'sparkle', d: 1.4 });
TURN.forEach((T, i) => EV.push({ t: T - .24, type: 'page', i }));
for (const p of PIECES) if (!p.manual) EV.push({ t: p.rise + .1, type: 'pop', s: p.spread });
for (const P of PANS) { EV.push({ t: P.T + P.g, type: 'glaze' }); EV.push({ t: P.T + P.tp, type: 'toppings', kind: P.f.top }); }
EV.push({ t: TURN[5] + .15, type: 'hinge' }, { t: T7 + .9, type: 'awning' }, { t: T7 + 1.4, type: 'lights' }, { t: T7 + 2.0, type: 'pinfall' }, { t: T7 + 2.33, type: 'pinland' }, { t: T7 - .1, type: 'whoosh' });
COUNTER.flips.forEach(f => EV.push({ t: f, type: 'flip' })); EV.push({ t: 40.0, type: 'flip' }, { t: 38.85, type: 'button' });
SIGNS.forEach(s => EV.push({ t: s.t0 + .2, type: 'sign' }));
EV.push({ t: 0, type: 'amb', kind: 'room', t1: DUR }, { t: T7 + .3, type: 'amb', kind: 'street', t1: TURN[7] + .1 });
EV.sort((a, b) => a.t - b.t);

let BOXES = [];
window.render = t => {
  t = clamp(t, 0, DUR - 1e-4);
  const sp = spreadAt(t);
  // page turn: the leaf lifts the old ground and lands as the new backdrop
  const ti = TURN.findIndex(T => t >= T - .24 && t < T + .22);
  if (ti >= 0) {
    const a = TURN[ti] - .24, b = TURN[ti] + .22;
    book.groundMat.map = SP[ti + 1].ground; book.backMat.map = SP[ti].sky;
    book.leafFront.material.map = book.leafFront.material.emissiveMap = SP[ti].ground;
    book.leafBack.material.map = book.leafBack.material.emissiveMap = SP[ti + 1].sky;
    book.leafFront.material.needsUpdate = book.leafBack.material.needsUpdate = true;
    book.setLeaf(eio(seg(t, a, b)));
  } else { book.groundMat.map = SP[sp].ground; book.backMat.map = SP[sp].sky; book.setLeaf(0); }
  book.groundMat.needsUpdate = book.backMat.needsUpdate = true;
  updatePieces(t);
  // hook: the box falls and bounces; the stamp comes down at 1.0 and lifts
  const fallK = seg(t, 0, .22), bounce = t > .22 ? Math.abs(Math.sin((t - .22) * 14)) * .012 * Math.exp(-(t - .22) * 9) : 0;
  box.g.visible = t < TURN[0] - .2; box.g.position.y = (1 - fallK * fallK) * .16 + bounce; box.g.rotation.z = (1 - fallK) * .25;
  box.g.scale.y = t > .22 && t < .3 ? 1 - Math.sin(seg(t, .22, .3) * Math.PI) * .08 : 1;
  const stamped = t >= 1.0; box.inner.visible = !stamped; boxS.visible = stamped;
  box.g.rotation.x = -Math.PI / 2 * ss(seg(t, TURN[0] - .4, TURN[0] - .22)); if (t > 1.0) box.g.rotation.z = Math.sin((t - 1.0) * 2.2) * .02 * Math.min(1, t - 1.0);   // folds down before the turn
  stampP.g.visible = t > .7 && t < 1.4;
  const sd = t < 1.0 ? ei(seg(t, .72, 1.0)) : 1 - eo(seg(t, 1.08, 1.36));
  stampP.g.position.set(.004, lerp(.2, .047, sd), ZP + .012); stampP.g.rotation.z = (1 - sd) * -.3;
  // flavours: glaze drops on the beat, toppings rain on the next
  for (const P of PANS) {
    const vis = sp === P.s, T = P.T;
    const gk = back(seg(t, T + P.g, T + P.g + .28), 1.6), fold = 1 - ss(seg(t, P.domeP.fold, P.domeP.fold + .18));
    P.glazeP.g.visible = vis && t > T + P.g - .05; P.glazeP.g.position.y = PAN.caseH + .006 + (1 - gk) * .09; P.glazeP.g.rotation.x = -(Math.PI / 2) * (1 - fold);
    P.glazeP.g.position.y -= (1 - fold) * .05;
    for (const m of P.tops) {
      const [x, y, z] = m.userData.to, t0 = T + P.tp + m.userData.d, k = seg(t, t0, t0 + .32);
      m.visible = vis && t > t0 && fold > .5;
      m.position.set(x, y + (1 - k * k) * .12 + (k >= 1 ? Math.abs(Math.sin((t - t0 - .32) * 18)) * .002 * Math.exp(-(t - t0 - .32) * 10) : 0), z);
      m.rotation.z = m.userData.rz + (1 - k) * 3;
    }
  }
  // Luca: the photo opens like a door
  const lk = back(seg(t, TURN[5] + .12, TURN[5] + .6), 1.4) * (1 - ss(seg(t, TURN[6] - .4, TURN[6] - .22)));
  lucaHinge.visible = sp === 6 && lk > .01; lucaHinge.rotation.y = -(Math.PI / 2) * (1 - lk);
  // street: awning folds out, lights come on, the pin drops
  const T7 = TURN[6];
  awnG.rotation.x = .1 + .5 * back(seg(t, T7 + .9, T7 + 1.3), 1.5);
  for (const b of BULBS) { const on = t > T7 + 1.4 + b.i * .03; b.on.visible = on; b.off.visible = !on; }
  shopGlow.intensity = sp === 7 ? .05 * ss(seg(t, T7 + 1.3, T7 + 1.7)) : 0;
  const tp0 = T7 + 2.0, pk = t < tp0 ? 0 : spring(t - tp0, 6, .32);
  pinG.visible = sp === 7 && t > tp0 - .05; pinG.position.set(.009, lerp(.36, .152, Math.min(1.08, pk)), .045); pinG.rotation.z = Math.sin((t - tp0) * 6) * .08 * Math.exp(-(t - tp0) * 2);
  // particles
  for (const p of PS) p.userData.update(t);
  // camera
  const c = camAt(t); cam.position.set(c.p[0], c.p[1] + PG, c.p[2]); cam.lookAt(c.g[0], c.g[1] + PG, c.g[2]); cam.fov = c.fov; cam.updateProjectionMatrix();
  post.dof.focus = cam.position.distanceTo(new THREE.Vector3(c.g[0], c.g[1] + PG, c.g[2])); post.dof.aper = c.ap; post.dof.maxCoc = 10;
  post.vig.uniforms.amt.value = .32; post.vig.uniforms.warm.value = .35;
  scene.updateMatrixWorld(true); post.composer.render();
  // overlay: signs, counter, button
  OX.clearRect(0, 0, W, H);
  BOXES = HUD.drawSigns(OX, t, SIGNS);
  HUD.drawCounter(OX, t, COUNTER);
  const bt = HUD.drawButton(OX, t, BUTTON); if (bt) BOXES.push(bt);
};
// text boxes only depend on t and the 2D overlay: TEXTS redraws the overlay without the (slow) 3D pass
window.TEXTS = t => { OX.clearRect(0, 0, W, H); const bx = HUD.drawSigns(OX, t, SIGNS); const bt = HUD.drawButton(OX, t, BUTTON); if (bt) bx.push(bt); return bx.filter(b => b.y0 != null); };
window.DUR = DUR; window.EV = EV; window.READY = true;
// readcheck only (?textsonly): skip the 3D pass, TEXTS draws the overlay by itself
if (new URLSearchParams(location.search).has('textsonly')) window.render = () => {};
