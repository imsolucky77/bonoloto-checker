// LŌV Ferments — "explicador 3D": how a LŌV kombucha is made, inside the jar.
// React Three Fiber + Rapier. Tea leaves and sugar cubes fall into the jar with real physics, the scoby settles on top,
// yeasts eat the sugar and make bubbles, bacteria make acids, then the four cans drop next to the jar.
// Driven frame by frame from outside: window.frame(i) -> { anchors } (screen positions for the 2D overlay).
import React, { useEffect, useMemo, useRef, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { Physics, RigidBody, CylinderCollider, CuboidCollider, useRapier } from '@react-three/rapier';
import { useTexture } from '@react-three/drei';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { T } from './timeline.js';

const W = 1080, H = 1920, FPS = 30, SUB = 4, DT = 1 / (FPS * SUB), PI = Math.PI;
const JAR = new THREE.Vector3(0, 0, -.15), WATER = .148, IN_R = .0545;
window.EVENTS = [];
const sm = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const lerp = THREE.MathUtils.lerp;

// ---------- procedural textures ----------
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function speckle(g, w, h, n, cols, r0, r1, a) {
  for (let i = 0; i < n; i++) { g.globalAlpha = a * rnd(); g.fillStyle = cols[(rnd() * cols.length) | 0]; g.beginPath(); g.arc(rnd() * w, rnd() * h, r0 + rnd() * (r1 - r0), 0, 7); g.fill(); }
  g.globalAlpha = 1;
}
const lathe = (prof, seg = 128) => new THREE.LatheGeometry(prof.map(([r, z]) => new THREE.Vector2(r, z)), seg);

// ---------- set ----------
function Counter() {
  const map = useMemo(() => { const t = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#58554f'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 900, ['#47443f', '#6a6761', '#3d3a36'], 20, 120, .18);
    speckle(g, w, h, 14000, ['#2f2d2a', '#4a4743', '#625f59'], .5, 1.8, .45); });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; }, []);
  const CONT = ['#7a3a12', '#b0651c', '#c98a2a', '#5a200c', '#e0b25a', '#9c4a18'];
  const shelves = []; [[.34, -.75, .45], [.8, -.6, .55]].forEach(([y, x0, x1], zi) => {
    shelves.push(<mesh key={'s' + zi} position={[(x0 + x1) / 2, y, -.93]}><boxGeometry args={[x1 - x0, .03, .2]} /><meshStandardMaterial color="#8a5a32" roughness={.55} /></mesh>);
    let x = x0 + .06, k = 0;
    while (x < x1 - .05) { const r = .045 + .03 * ((k * 7 + zi * 3) % 3) / 2, h = .16 + .1 * ((k * 5 + zi) % 4) / 3;
      shelves.push(<group key={`j${zi}${k}`} position={[x + r, y + .015, -.9]}>
        <mesh geometry={lathe([[0, 0], [r, 0], [r, h], [r * .8, h + .015], [r * .8, h + .04], [0, h + .04]], 48)}><meshPhysicalMaterial color={CONT[(k + zi) % 6]} roughness={.12} clearcoat={1} /></mesh>
        <mesh position-y={h + .05}><cylinderGeometry args={[r * .82, r * .82, .02, 48]} /><meshStandardMaterial color="#d2a24c" metalness={1} roughness={.3} /></mesh></group>);
      x += 2 * r + .03; k++; } });
  return <>
    <RigidBody type="fixed" colliders={false} friction={.8} restitution={.25}>
      <CuboidCollider args={[2, .05, 2]} position={[0, -.05, -.8]} />
      <mesh rotation-x={-PI / 2} position={[0, 0, -.8]} receiveShadow><planeGeometry args={[4, 4]} /><meshStandardMaterial map={map} bumpMap={map} bumpScale={.4} roughness={.7} /></mesh>
    </RigidBody>
    <mesh position={[0, 1.5, -1.05]}><planeGeometry args={[6, 3]} /><meshStandardMaterial color="#bdb7ad" roughness={.95} /></mesh>
    {shelves}
  </>;
}

// ---------- jar: glass + container colliders + liquid that steeps from water to tea ----------
const glassProps = { color: '#ffffff', roughness: .03, transmission: 1, thickness: .004, ior: 1.5, envMapIntensity: 1.6, depthWrite: false };
const WATER_C = new THREE.Color('#cfe3ea'), TEA_C = new THREE.Color('#a8581a');
const refs = {};
function Jar() {
  const OUT = [[0, 0], [.054, 0], [.0585, .006], [.059, .16], [.0545, .171], [.0505, .176], [.0512, .179], [.0505, .182], [.0512, .185], [.0505, .188], [.0508, .192], [.0478, .192], [.0478, .176], [.056, .162], [.056, .01], [.05, .0065], [0, .0065]];
  const walls = []; for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI;
    walls.push(<CuboidCollider key={i} args={[.0035, .1, .0085]} position={[Math.cos(a) * (IN_R + .0045), .1, Math.sin(a) * (IN_R + .0045)]} rotation={[0, -a, 0]} />); }
  return <RigidBody type="fixed" colliders={false} position={JAR} friction={.5} restitution={.1}>
    <CuboidCollider args={[.06, .0035, .06]} position={[0, .003, 0]} />
    {walls}
    <mesh geometry={lathe(OUT)} renderOrder={3}><meshPhysicalMaterial {...glassProps} /></mesh>
    <mesh ref={r => refs.liquid = r} geometry={lathe([[0, .0068], [.0498, .0068], [.0554, .011], [.0555, WATER], [0, WATER]], 96)} renderOrder={2}>
      <meshPhysicalMaterial color={WATER_C} transparent opacity={.25} roughness={.05} depthWrite={false} side={THREE.FrontSide} /></mesh>
  </RigidBody>;
}

// ---------- falling ingredients (dynamic, released on cue) ----------
const LEAVES = Array.from({ length: 16 }, (_, i) => ({ id: 'leaf' + i, t: T.T1 + .15 + i * .07, p: [(rnd() - .5) * .05, .23 + rnd() * .03, (rnd() - .5) * .05], r: [rnd() * 6, rnd() * 6, rnd() * 6] }));
const SUGAR = Array.from({ length: 7 }, (_, i) => ({ id: 'sugar' + i, t: T.T1 + 1.55 + i * .11, p: [(rnd() - .5) * .035, .235, (rnd() - .5) * .035], r: [rnd() * 3, rnd() * 3, rnd() * 3] }));
const bodies = {}; window.bodies = bodies;
const leafGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, -.009); s.quadraticCurveTo(.0062, -.002, 0, .009); s.quadraticCurveTo(-.0062, -.002, 0, -.009);
  const g = new THREE.ExtrudeGeometry(s, { depth: .0007, bevelEnabled: false }); g.center(); g.rotateX(PI / 2); return g; })();
let parkN = 0; const park = () => [5 + (parkN++) * .3, 1, 5];
function Leaf({ id, p, r }) {
  return <RigidBody ref={b => { if (b) bodies[id] = b; }} colliders={false} position={park()} ccd rotation={r} gravityScale={0} canSleep={false} angularDamping={2}>
    <CuboidCollider args={[.004, .0006, .008]} density={1100} />
    <mesh geometry={leafGeo} castShadow><meshStandardMaterial color="#3f5a1e" roughness={.6} side={THREE.DoubleSide} /></mesh></RigidBody>;
}
function Sugar({ id, p, r }) {
  return <RigidBody ref={b => { if (b) bodies[id] = b; }} colliders={false} position={park()} ccd rotation={r} gravityScale={0} canSleep={false} angularDamping={1} restitution={.2}>
    <CuboidCollider args={[.0055, .0055, .0055]} density={1600} />
    <mesh ref={m => { if (m) refs[id] = m; }} castShadow><boxGeometry args={[.011, .011, .011]} /><meshStandardMaterial color="#fbf8f1" roughness={.85} /></mesh></RigidBody>;
}

// ---------- scoby, microbes, bubbles (kinematic / procedural) ----------
function Scoby() {
  const map = useMemo(() => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#ead4a6'; g.fillRect(0, 0, w, h); speckle(g, w, h, 260, ['#d8b980', '#f3e4c4', '#caa46c'], 10, 60, .35);
    g.strokeStyle = '#8a5a2a'; g.lineWidth = 1.2;
    for (let i = 0; i < 40; i++) { g.globalAlpha = .25 + rnd() * .3; g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (rnd() - .5) * 60; y += (rnd() - .5) * 60; g.lineTo(x, y); } g.stroke(); } }), []);
  const geo = useMemo(() => { const r = .0525, g = new THREE.CylinderGeometry(r, r, .009, 96, 3), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) { const x = p.getX(j), z = p.getZ(j), y = p.getY(j), a = Math.atan2(z, x), d = Math.hypot(x, z);
      const wob = 1 + .02 * Math.sin(3 * a + 1) + .015 * Math.sin(7 * a + 2); p.setXYZ(j, x * wob, y * (1 + .3 * Math.sin(5 * a)) + .002 * Math.sin(2 * a) * d / r, z * wob); }
    g.computeVertexNormals(); return g; }, []);
  return <mesh ref={m => refs.scoby = m} geometry={geo} renderOrder={1} position={[JAR.x, .4, JAR.z]}>
    <meshPhysicalMaterial map={map} roughness={.5} sheen={1} sheenColor="#fff2d6" sheenRoughness={.5} /></mesh>;
}
const NY = 16, NB = 22, NBUB = 70;
const yeast = Array.from({ length: NY }, (_, i) => ({ ph: [rnd() * 9, rnd() * 9, rnd() * 9], r: .018 + rnd() * .03, h: .03 + rnd() * .09, s: .0032 + rnd() * .0012 }));
const bact = Array.from({ length: NB }, (_, i) => ({ ph: [rnd() * 9, rnd() * 9, rnd() * 9], r: .012 + rnd() * .036, h: .03 + rnd() * .1, s: .8 + rnd() * .4 }));
const bub = Array.from({ length: NBUB }, (_, i) => ({ x: (rnd() - .5) * .08, z: (rnd() - .5) * .08, o: rnd(), v: .02 + rnd() * .025, s: .0012 + rnd() * .0018, n: i / NBUB }));
function Microbes() {
  const yGeo = useMemo(() => { const a = new THREE.SphereGeometry(1, 20, 14), b = new THREE.SphereGeometry(.55, 16, 10); b.translate(.85, .55, 0);
    const g = new THREE.BufferGeometry(); const m = (x) => x.toNonIndexed(); const A = m(a), Bg = m(b);
    const pos = new Float32Array([...A.attributes.position.array, ...Bg.attributes.position.array]), nor = new Float32Array([...A.attributes.normal.array, ...Bg.attributes.normal.array]);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g; }, []);
  return <>
    <instancedMesh ref={m => refs.yeast = m} args={[yGeo, null, NY]} renderOrder={1}><meshPhysicalMaterial color="#f1e2b8" roughness={.35} emissive="#5a4420" emissiveIntensity={.35} clearcoat={.6} /></instancedMesh>
    <instancedMesh ref={m => refs.bact = m} args={[new THREE.CapsuleGeometry(.0013, .0055, 6, 12), null, NB]} renderOrder={1}><meshPhysicalMaterial color="#e86a5a" roughness={.35} emissive="#6a1c10" emissiveIntensity={.45} clearcoat={.6} /></instancedMesh>
    <instancedMesh ref={m => refs.bub = m} args={[new THREE.SphereGeometry(1, 14, 10), null, NBUB]} renderOrder={2}><meshPhysicalMaterial color="#ffffff" roughness={0} transparent opacity={.55} envMapIntensity={2.5} depthWrite={false} /></instancedMesh>
  </>;
}

// ---------- cans ----------
const CAN = [[0, 0], [.026, 0], [.031, .003], [.0332, .011], [.0332, .111], [.0295, .1185], [.0276, .1215], [.0281, .1228], [.027, .1232], [.0262, .1195], [0, .1195]];
export const DROPS = [
  { k: 'baya',     t: T.B1 + 1.2, p: [-.105, .55, -.03], r: [.03, PI + .5, -.02], w: [0, -1.2, 0] },
  { k: 'tropical', t: T.B1 + 1.8, p: [-.005, .54, .035], r: [.06, PI + .7, .04], w: [0, -1.8, 0] },
  { k: 'clara',    t: T.B1 + 2.4, p: [.105, .58, -.05],  r: [-.02, PI - .55, .03], w: [0, 1.3, 0] },
  { k: 'sunny',    t: T.B1 + 3.0, p: [.085, .5, .115],     r: [.03, PI - .45, -.02], w: [0, 1.0, 0] },
];
function CanMesh({ k }) {
  const map = useTexture(`../tex/can_${k}.png`); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const geo = useMemo(() => lathe(CAN, 160), []);
  return <>
    <mesh geometry={geo} castShadow receiveShadow><meshPhysicalMaterial color="#d4d6da" metalness={1} roughness={.22} clearcoat={.3} /></mesh>
    <mesh position-y={.062} castShadow><cylinderGeometry args={[.03325, .03325, .099, 160, 1, true]} /><meshPhysicalMaterial map={map} roughness={.42} clearcoat={.35} clearcoatRoughness={.2} /></mesh></>;
}
function Can({ k, p, r }) {
  return <RigidBody ref={b => { if (b) bodies[k] = b; }} colliders={false} position={park()} rotation={r} gravityScale={0} canSleep={false}
    friction={.6} restitution={.12} linearDamping={.05} angularDamping={.5}>
    <CylinderCollider args={[.06, .0332]} position={[0, .0616, 0]} mass={.36} /><CanMesh k={k} /></RigidBody>;
}
function HeroCan() {     // the opening can (no physics): turns on the counter, then flies up out of frame
  return <group ref={g => refs.hero = g} position={[0, 0, .02]}><CanMesh k="tropical" /></group>;
}

// ---------- camera keys: [time, position, target] ----------
const CAMK = [
  [0,          [.05, .11, .36], [0, .07, .02]],
  [T.H2,       [-.06, .1, .33], [0, .075, .0]],
  [T.T1 - .3,  [0, .23, .17],   [0, .1, -.15]],
  [T.S1 + .4,  [.02, .2, .15],  [0, .11, -.15]],
  [T.F1,       [.06, .132, .1],  [0, .092, -.15]],
  [T.F2 + 1,   [-.05, .13, .095], [0, .088, -.15]],
  [T.F3 + 1,   [0, .13, .14],   [0, .1, -.15]],
  [T.B1 + .2,  [0, .13, .14],   [0, .1, -.15]],
  [T.B1 + 1.3, [-.1, .28, .76], [0, .1, -.06]],
  [T.END,      [.03, .215, .68],  [0, .078, -.03]],
];
function camAt(t) {
  let i = 0; while (i < CAMK.length - 2 && t > CAMK[i + 1][0]) i++;
  const [t0, p0, q0] = CAMK[i], [t1, p1, q1] = CAMK[i + 1], e = sm(t0, t1, t);
  return [new THREE.Vector3(...p0).lerp(new THREE.Vector3(...p1), e), new THREE.Vector3(...q0).lerp(new THREE.Vector3(...q1), e)];
}

// ---------- the frame driver ----------
function Driver() {
  const { step } = useRapier(); const { gl, scene, camera } = useThree();
  const settled = useRef({}), released = useRef({}), lastV = useRef({}), inWater = useRef({});
  useEffect(() => {
    scene.environment = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), .02).texture; scene.environmentIntensity = .55;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler();
    const DYN = [...LEAVES.map(d => ({ ...d, kind: 'leaf' })), ...SUGAR.map(d => ({ ...d, kind: 'sugar' })), ...DROPS.map(d => ({ ...d, id: d.k, kind: 'can' }))];
    const sugarCenter = new THREE.Vector3(JAR.x, .02, JAR.z);
    window.frame = (i, draw = true) => {
      const t = i / FPS;
      if (i > 0) for (let s = 0; s < SUB; s++) {
        const ts = (i - 1) / FPS + (s + 1) * DT;
        for (const d of DYN) {
          const b = bodies[d.id]; if (!b) continue;
          if (!released.current[d.id] && ts >= d.t) { const sp = d.kind === 'can' ? d.p : [JAR.x + d.p[0], d.p[1], JAR.z + d.p[2]];
            b.setTranslation({ x: sp[0], y: sp[1], z: sp[2] }, true); b.setLinvel({ x: 0, y: d.kind === 'can' ? 0 : -.3, z: 0 }, true); b.setGravityScale(1, true); if (d.w) b.setAngvel({ x: d.w[0], y: d.w[1], z: d.w[2] }, true); released.current[d.id] = true; }
          if (d.kind !== 'can' && released.current[d.id]) {             // water: drag + a little buoyancy once below the surface
            const y = b.translation().y, wet = y < JAR.y + WATER;
            if (wet && !inWater.current[d.id]) { inWater.current[d.id] = true; b.setLinearDamping(d.kind === 'leaf' ? 14 : 6); b.setAngularDamping(4);
              const v = b.linvel(); window.EVENTS.push({ t: +ts.toFixed(4), kind: 'splash', obj: d.kind, v: +Math.abs(v.y).toFixed(3) }); }
            if (d.kind === 'leaf' && wet) b.resetForces(false), b.addForce({ x: Math.sin(ts * 3 + d.p[0] * 90) * .000004, y: 0, z: Math.cos(ts * 2.6 + d.p[2] * 90) * .000004 }, true);
          }
        }
        for (const d of DROPS) if (released.current[d.k] && ts > d.t + .75 && !settled.current[d.k]) {   // settle assist: ease each landed can back upright
          const b = bodies[d.k], r = b.rotation(), q = new THREE.Quaternion(r.x, r.y, r.z, r.w), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
          const yaw = new THREE.Euler().setFromQuaternion(q, 'YXZ').y, qt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0, 'YXZ'));
          q.slerp(qt, .06); b.setRotation(q, true); const w = b.angvel(); b.setAngvel({ x: w.x * .85, y: w.y * .97, z: w.z * .85 }, true);
          const lv = b.linvel(); b.setLinvel({ x: lv.x * .97, y: lv.y, z: lv.z * .97 }, true);
          if (up.y > .9998 && Math.hypot(lv.x, lv.z) < .01) { b.lockRotations(true, true); settled.current[d.k] = true; }
        }
        step(DT);
        for (const d of DROPS) { const b = bodies[d.k], v = b.linvel(), o = lastV.current[d.k];
          if (o && released.current[d.k]) { const dv = Math.hypot(v.x - o.x, v.y - o.y, v.z - o.z); if (dv > .35) window.EVENTS.push({ t: +ts.toFixed(4), kind: 'can', obj: d.k, v: +dv.toFixed(3) }); }
          lastV.current[d.k] = { x: v.x, y: v.y, z: v.z }; }
        for (const d of SUGAR) { const b = bodies[d.id], v = b.linvel(), o = lastV.current[d.id];
          if (o && inWater.current[d.id]) { const dv = Math.hypot(v.x - o.x, v.y - o.y, v.z - o.z); if (dv > .12) window.EVENTS.push({ t: +ts.toFixed(4), kind: 'sugar', obj: d.id, v: +dv.toFixed(3) }); }
          lastV.current[d.id] = { x: v.x, y: v.y, z: v.z }; }
      }
      // ---- hero can: spin, then fly away
      const hero = refs.hero; const up = sm(T.H2 + .3, T.H2 + 1.3, t);
      hero.position.y = up * up * .7; hero.rotation.y = PI + .6 * Math.sin(t * .9) + up * 3; hero.rotation.z = up * .5; hero.visible = up < .999;
      // ---- tea steeping
      const steep = sm(T.T1 + .6, T.S1 + 1.5, t); const lm = refs.liquid.material;
      lm.color.copy(WATER_C).lerp(TEA_C, steep); lm.opacity = lerp(.25, .5, steep);
      // ---- scoby settles on the surface
      const sc = refs.scoby, sd = sm(T.S1, T.S1 + 1.6, t);
      sc.position.y = lerp(.36, WATER - .006, sd) + .0015 * Math.sin(t * 1.7) * sd; sc.rotation.set(.04 * Math.sin(t * .8), t * .05, .03 * Math.cos(t * .7));
      // ---- sugar dissolves during the fermentation
      const diss = sm(T.F1 + .5, T.F3 + 2.2, t);
      SUGAR.forEach((d, j) => { const m = refs[d.id]; const k = Math.max(0, 1 - diss * (1.05 + .12 * (j % 3))); m.scale.setScalar(Math.max(.001, k)); m.visible = k > .02;
        if (k <= .02 && bodies[d.id].isEnabled()) bodies[d.id].setEnabled(false); });
      // ---- microbes
      const showY = sm(T.S1 + 1.4, T.S1 + 2.4, t) * (1 - sm(T.B1 + .6, T.B1 + 1.3, t)), showB = sm(T.S1 + 1.9, T.S1 + 2.9, t) * (1 - sm(T.B1 + .6, T.B1 + 1.3, t));
      const feed = sm(T.F1, T.F1 + 1.5, t) * (1 - sm(T.F3, T.F3 + 2, t));
      yeast.forEach((y, j) => { const a = y.ph[0] + t * .35;
        V.set(JAR.x + Math.cos(a) * y.r + .006 * Math.sin(t * 1.3 + y.ph[1]), y.h + .008 * Math.sin(t * .9 + y.ph[2]), JAR.z + Math.sin(a) * y.r);
        V.lerp(sugarCenter.clone().add(new THREE.Vector3(Math.cos(a) * .022, .012 + .006 * Math.sin(y.ph[1]), Math.sin(a) * .022)), feed * .8);
        E.set(t * .6 + y.ph[0], t * .4 + y.ph[1], 0); Q.setFromEuler(E); S.setScalar(y.s * showY * (1 + .08 * Math.sin(t * 6 + j)));
        refs.yeast.setMatrixAt(j, M.compose(V, Q, S)); });
      refs.yeast.instanceMatrix.needsUpdate = true;
      bact.forEach((b, j) => { const a = b.ph[0] - t * .5 * b.s;
        V.set(JAR.x + Math.cos(a) * b.r, b.h + .01 * Math.sin(t * 1.1 + b.ph[1]), JAR.z + Math.sin(a) * b.r);
        E.set(PI / 2, 0, -a + .6 * Math.sin(t * 2 + b.ph[2])); Q.setFromEuler(E); S.setScalar(showB * (1 + .12 * Math.sin(t * 5 + j)));
        refs.bact.setMatrixAt(j, M.compose(V, Q, S)); });
      refs.bact.instanceMatrix.needsUpdate = true;
      // ---- bubbles: more and more as the yeasts work
      const fizz = sm(T.F1 + .3, T.F1 + 2.5, t) * .9 + .1 * sm(T.F1, T.F1 + .5, t);
      bub.forEach((b, j) => { const on = b.n < fizz; const ph = ((t * b.v + b.o * .14) % .14) / .14, y = .012 + ph * (WATER - .022);
        V.set(JAR.x + b.x * (1 - .3 * ph) + .002 * Math.sin(t * 7 + j), y, JAR.z + b.z * (1 - .3 * ph)); S.setScalar(on ? b.s * (.6 + .6 * ph) : 0);
        refs.bub.setMatrixAt(j, M.compose(V, Q.identity(), S)); });
      refs.bub.instanceMatrix.needsUpdate = true;
      // ---- camera
      const [cp, ct] = camAt(t); camera.position.copy(cp); camera.lookAt(ct); camera.updateMatrixWorld();
      if (draw) gl.render(scene, camera);
      // ---- 2D anchors for the overlay
      const proj = (x, y, z) => { V.set(x, y, z).project(camera); return [Math.round((V.x + 1) / 2 * W), Math.round((1 - V.y) / 2 * H)]; };
      const yi = 3, bi = 5, A = {};
      refs.yeast.getMatrixAt(yi, M); V.setFromMatrixPosition(M); A.yeast = proj(V.x, V.y, V.z);
      refs.bact.getMatrixAt(bi, M); V.setFromMatrixPosition(M); A.bact = proj(V.x, V.y, V.z);
      A.scoby = proj(JAR.x + .03, sc.position.y, JAR.z + .03);
      const s0 = bodies.sugar0.translation(); A.sugar = proj(s0.x, s0.y, s0.z);
      for (const d of DROPS) { const p = bodies[d.k].translation(); A[d.k] = proj(p.x, p.y + .13, p.z); }
      return A;
    };
    window.READY = true;
  }, []);
  return null;
}

function App() {
  return <Canvas frameloop="never" dpr={1} shadows="soft" style={{ width: W, height: H }}
    gl={{ preserveDrawingBuffer: true, antialias: true, toneMapping: THREE.AgXToneMapping, toneMappingExposure: .95 }}
    camera={{ fov: 2 * Math.atan(18 / 44) * 180 / PI, near: .005, far: 20, position: [0, .3, .95] }}>
    <color attach="background" args={['#c9c6c0']} />
    <hemisphereLight args={['#fff6ea', '#6b655c', .55]} />
    <directionalLight position={[-1.3, .9, .1]} intensity={2.6} color="#fff1de" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-.0004}
      shadow-camera-left={-.5} shadow-camera-right={.5} shadow-camera-top={.5} shadow-camera-bottom={-.5} />
    <directionalLight position={[1, .4, 1]} intensity={.7} color="#e8f0ff" />
    <pointLight position={[.35, .45, -.6]} intensity={.9} distance={2} color="#ffe2b8" />
    <pointLight position={[0, .12, .12]} intensity={.12} distance={.6} color="#fff3dc" />
    <Suspense fallback={null}>
      <Physics paused gravity={[0, -9.81, 0]} timeStep={DT}>
        <Counter /><Jar /><Scoby /><Microbes /><HeroCan />
        {LEAVES.map(d => <Leaf key={d.id} {...d} />)}
        {SUGAR.map(d => <Sugar key={d.id} {...d} />)}
        {DROPS.map(d => <Can key={d.k} {...d} />)}
        <Driver />
      </Physics>
    </Suspense>
  </Canvas>;
}
createRoot(document.getElementById('root')).render(<App />);
