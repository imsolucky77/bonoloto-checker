// LŌV Ferments — the same test scene as ../scene.py, in three.js (WebGL, real time).
// Units: metres, Y up, camera looks towards -Z. URL params: ?w=1080&h=1350&mode=still|reel
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const P = new URLSearchParams(location.search);
const W = +(P.get('w') || 1080), H = +(P.get('h') || 1350), MODE = P.get('mode') || 'still';
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = .95;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#c9c6c0');
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .02).texture; scene.environmentIntensity = .55;

// ---------- seeded random + canvas textures ----------
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function speckle(g, w, h, n, cols, rmin, rmax, a) {
  for (let i = 0; i < n; i++) { g.globalAlpha = a * rnd(); g.fillStyle = cols[(rnd() * cols.length) | 0]; g.beginPath(); g.arc(rnd() * w, rnd() * h, rmin + rnd() * (rmax - rmin), 0, 7); g.fill(); }
  g.globalAlpha = 1;
}
const concreteTex = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#56534e'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 900, ['#46433f', '#6a6761', '#3d3a36'], 20, 120, .18);
  speckle(g, w, h, 14000, ['#2f2d2a', '#4a4743', '#625f59'], .5, 1.8, .45);
});
concreteTex.wrapS = concreteTex.wrapT = THREE.RepeatWrapping; concreteTex.repeat.set(3, 3);
const scobyTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#e9d3a8'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 260, ['#d8b980', '#f3e4c4', '#caa46c'], 10, 60, .35);
  g.strokeStyle = '#8a5a2a'; g.lineWidth = 1.2;                 // brown yeast strands
  for (let i = 0; i < 40; i++) { g.globalAlpha = .25 + rnd() * .3; g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += (rnd() - .5) * 60; y += (rnd() - .5) * 60; g.lineTo(x, y); } g.stroke(); }
  g.globalAlpha = 1;
});
const loader = new THREE.TextureLoader();
const tex = (f) => { const t = loader.load('../tex/' + f); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// ---------- helpers ----------
const lathe = (prof, seg = 128) => new THREE.LatheGeometry(prof.map(([r, z]) => new THREE.Vector2(r, z)), seg);
const B = (x, y) => new THREE.Vector3(x, 0, -y);                    // Blender (x, y) on the counter -> three
const CAM = new THREE.Vector3(0, .14, .92);
function faceCam(o, extra = 0) { o.rotation.y = Math.atan2(CAM.x - o.position.x, CAM.z - o.position.z) + extra; }
function add(geo, mat, pos, shadow = true) { const m = new THREE.Mesh(geo, mat); if (pos) m.position.copy(pos); m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m; }

// ---------- counter, wall, shelves ----------
add(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: concreteTex, roughness: .7, bumpMap: concreteTex, bumpScale: .4 }), new THREE.Vector3(0, 0, -.8), false);
add(new THREE.PlaneGeometry(6, 3), new THREE.MeshStandardMaterial({ color: '#b9b4ab', roughness: .95 }), new THREE.Vector3(0, 1.5, -1.05), false);
const wood = new THREE.MeshStandardMaterial({ color: '#8a5a32', roughness: .55 });
const gold = new THREE.MeshStandardMaterial({ color: '#d2a24c', metalness: 1, roughness: .3 });
const CONT = ['#7a3a12', '#b0651c', '#c98a2a', '#5a200c', '#e0b25a', '#9c4a18'];
[[.34, -.75, .05], [.8, -.5, .45]].forEach(([zsh, x0, x1], zi) => {
  add(new THREE.BoxGeometry(x1 - x0, .03, .2), wood, new THREE.Vector3((x0 + x1) / 2, zsh, -.93));
  let x = x0 + .06, k = 0;
  while (x < x1 - .05) {
    const r = .045 + .03 * ((k * 7 + zi * 3) % 3) / 2, h = .16 + .1 * ((k * 5 + zi) % 4) / 3;
    add(lathe([[0, 0], [r, 0], [r, h], [r * .8, h + .015], [r * .8, h + .04], [0, h + .04]], 48),
      new THREE.MeshPhysicalMaterial({ color: CONT[(k + zi) % 6], roughness: .12, clearcoat: 1 }), new THREE.Vector3(x + r, zsh + .015, -.9));
    add(new THREE.CylinderGeometry(r * .82, r * .82, .02, 48), gold, new THREE.Vector3(x + r, zsh + .015 + h + .05, -.9));
    x += 2 * r + .03; k++;
  }
});

// ---------- cans ----------
const CAN = [[0, 0], [.026, 0], [.031, .003], [.0332, .011], [.0332, .111], [.0295, .1185], [.0276, .1215], [.0281, .1228], [.027, .1232], [.0262, .1195], [0, .1195]];
const alu = new THREE.MeshPhysicalMaterial({ color: '#d4d6da', metalness: 1, roughness: .22, clearcoat: .3 });
const cans = { baya: [-.155, .02, .1], clara: [-.105, .16, -.05], sunny: [.125, .19, .08], tropical: [.16, .035, -.1] };
for (const [k, [x, y, rot]] of Object.entries(cans)) {
  const g = new THREE.Group(); g.position.copy(B(x, y)); scene.add(g);
  const body = new THREE.Mesh(lathe(CAN, 160), alu); body.castShadow = body.receiveShadow = true; g.add(body);
  const label = new THREE.Mesh(new THREE.CylinderGeometry(.03325, .03325, .099, 160, 1, true),
    new THREE.MeshPhysicalMaterial({ map: tex(`can_${k}.png`), roughness: .42, clearcoat: .35, clearcoatRoughness: .2 }));
  label.position.y = .0125 + .099 / 2; label.rotation.y = Math.PI; label.castShadow = true; g.add(label);
  const tab = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .0008, 24), alu); tab.position.set(0, .12, -.008); g.add(tab);
  faceCam(g, rot);
}

// ---------- scoby jar ----------
const JAR = B(.035, .1);
const glassMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .03, metalness: 0, transmission: 1, thickness: .004, ior: 1.5,
  envMapIntensity: 1.6, specularIntensity: 1, attenuationColor: new THREE.Color('#e8f2ec'), attenuationDistance: .3, depthWrite: false });
const OUT = [[0, 0], [.054, 0], [.0585, .006], [.059, .16], [.0545, .171], [.0505, .176], [.0512, .179], [.0505, .182], [.0512, .185], [.0505, .188], [.0508, .192], [.0478, .192], [.0478, .176], [.056, .162], [.056, .01], [.05, .0065], [0, .0065]];
const jar = add(lathe(OUT), glassMat, JAR, false); jar.renderOrder = 3;
const tea = add(lathe([[0, .0068], [.0498, .0068], [.0554, .011], [.0555, .148], [0, .148]], 96),
  new THREE.MeshPhysicalMaterial({ color: '#9c5212', transparent: true, opacity: .7, roughness: .05, transmission: 0, depthWrite: false, side: THREE.DoubleSide }), JAR, false);
tea.renderOrder = 2;
const teaTop = add(new THREE.CircleGeometry(.0553, 96).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#9a4e18', roughness: .02, transparent: true, opacity: .75, envMapIntensity: 2 }), JAR.clone().setY(.148), false);
teaTop.renderOrder = 2;
const scobyMat = new THREE.MeshPhysicalMaterial({ map: scobyTex, roughness: .5, sheen: 1, sheenColor: new THREE.Color('#fff2d6'), sheenRoughness: .5, transmission: 0, thickness: .004 });
function scobyDisc(r, th) {                       // irregular, wavy-edged disc
  const g = new THREE.CylinderGeometry(r, r, th, 96, 3, false); const p = g.attributes.position;
  const ph = [rnd() * 6, rnd() * 6, rnd() * 6];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x), d = Math.hypot(x, z);
    const wob = 1 + .035 * Math.sin(3 * a + ph[0]) + .025 * Math.sin(7 * a + ph[1]) + .015 * Math.sin(13 * a + ph[2]);
    const lift = .0022 * Math.sin(2 * a + ph[1]) * (d / r);         // the edge waves up and down
    p.setXYZ(i, x * wob, y * (1 + .4 * Math.sin(5 * a + ph[2])) + lift, z * wob);
  }
  g.computeVertexNormals(); return g;
}
for (let i = 0; i < 9; i++) {
  const th = .0055 + rnd() * .0025, m = add(scobyDisc(.0475 - (i % 3 === 1) * .0015, th), scobyMat, JAR.clone().setY(.05 + i * .0098), false);
  const tilt = .15 - i * .012; m.rotation.set(tilt * .3, rnd() * 6, tilt); m.renderOrder = 1;
}

// ---------- LŌV glass ----------
const GL = B(-.045, -.06);
const tumbler = add(lathe([[0, 0], [.0318, 0], [.033, .003], [.0362, .088], [.0344, .088], [.0316, .007], [0, .007]]), glassMat.clone(), GL, false);
tumbler.renderOrder = 3;
const komb = add(lathe([[0, .0073], [.0314, .0073], [.0334, .066], [0, .066]], 96),
  new THREE.MeshPhysicalMaterial({ color: '#e2b552', transparent: true, opacity: .5, roughness: .05, depthWrite: false }), GL, false);
komb.renderOrder = 2;
const decalTex = tex('glass_decal.png');
const decal = add(new THREE.CylinderGeometry(.0360, .03475, .044, 128, 1, true),
  new THREE.MeshStandardMaterial({ map: decalTex, transparent: true, roughness: .5, color: '#111', depthWrite: false }), GL.clone().setY(.05), false);
decal.renderOrder = 4; faceCam(decal, Math.PI);

// ---------- light ----------
scene.add(new THREE.HemisphereLight('#fff6ea', '#6b655c', .5));
const sun = new THREE.DirectionalLight('#fff1de', 2.6); sun.position.set(-1.3, .9, .1); sun.target.position.set(0, .05, -.05);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; sun.shadow.bias = -.0004;
Object.assign(sun.shadow.camera, { left: -.5, right: .5, top: .5, bottom: -.5, near: .1, far: 4 }); scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight('#e8f0ff', .6); fill.position.set(1, .4, 1); scene.add(fill);
const rim = new THREE.PointLight('#ffe2b8', .9, 2, 1.5); rim.position.set(.35, .45, -.6); scene.add(rim);

// ---------- camera + depth of field ----------
const camera = new THREE.PerspectiveCamera(2 * Math.atan(15 / 56) * 180 / Math.PI, W / H, .01, 20);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: .9, aperture: .03, maxblur: .022 }); composer.addPass(bokeh);
composer.addPass(new OutputPass());
const TARGET = new THREE.Vector3(0, .095, -.06);
function setCam(t) {                     // t in [0,1]: still = 0, reel = slow push-in arc around the jar
  if (MODE === 'reel') {
    const a = THREE.MathUtils.lerp(-.38, .3, t), d = THREE.MathUtils.lerp(.98, .66, t);
    camera.position.set(Math.sin(a) * d, THREE.MathUtils.lerp(.26, .13, t), -.06 + Math.cos(a) * d);
    camera.fov = 2 * Math.atan(16 / 64) * 180 / Math.PI;
  } else camera.position.copy(CAM);
  camera.updateProjectionMatrix(); camera.lookAt(TARGET);
  bokeh.uniforms.focus.value = camera.position.distanceTo(MODE === 'reel' ? JAR.clone().setY(.09) : GL.clone().lerp(JAR, .35).setY(.07));
}
window.renderAt = (t) => { setCam(t); composer.render(); return true; };
THREE.DefaultLoadingManager.onLoad = () => { window.renderAt(0); window.READY = true; };
