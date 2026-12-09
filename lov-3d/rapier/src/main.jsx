// LŌV Ferments — physics reel with React Three Fiber + React Three Rapier.
// The four cans drop one after the other onto the concrete counter next to the scoby jar, bounce, wobble and settle;
// the last one tips over, rolls and is stopped by the LŌV glass. Rendering is driven frame by frame from outside
// (window.frame(i)) so the video is deterministic: physics at a fixed 1/120 s step, camera keyed on time.
import React, { useEffect, useMemo, useRef, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { Physics, RigidBody, CylinderCollider, CuboidCollider, useRapier } from '@react-three/rapier';
import { useTexture } from '@react-three/drei';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const W = 1080, H = 1920, FPS = 30, SUB = 4, DT = 1 / (FPS * SUB);
window.EVENTS = [];                                  // impacts, for the sound mix: {t, can, v}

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

// ---------- static set ----------
function Counter() {
  const map = useMemo(() => { const t = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#58554f'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 900, ['#47443f', '#6a6761', '#3d3a36'], 20, 120, .18);
    speckle(g, w, h, 14000, ['#2f2d2a', '#4a4743', '#625f59'], .5, 1.8, .45); });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; }, []);
  return <>
    <RigidBody type="fixed" colliders={false} friction={.8} restitution={.25}>
      <CuboidCollider args={[2, .05, 2]} position={[0, -.05, -.8]} />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -.8]} receiveShadow><planeGeometry args={[4, 4]} />
        <meshStandardMaterial map={map} bumpMap={map} bumpScale={.4} roughness={.7} /></mesh>
    </RigidBody>
    <mesh position={[0, 1.5, -1.05]}><planeGeometry args={[6, 3]} /><meshStandardMaterial color="#bdb7ad" roughness={.95} /></mesh>
    <Shelves />
  </>;
}
function Shelves() {
  const CONT = ['#7a3a12', '#b0651c', '#c98a2a', '#5a200c', '#e0b25a', '#9c4a18'];
  const items = []; [[.34, -.75, .45], [.8, -.6, .55]].forEach(([y, x0, x1], zi) => {
    items.push(<mesh key={'s' + zi} position={[(x0 + x1) / 2, y, -.93]} castShadow><boxGeometry args={[x1 - x0, .03, .2]} /><meshStandardMaterial color="#8a5a32" roughness={.55} /></mesh>);
    let x = x0 + .06, k = 0;
    while (x < x1 - .05) { const r = .045 + .03 * ((k * 7 + zi * 3) % 3) / 2, h = .16 + .1 * ((k * 5 + zi) % 4) / 3;
      items.push(<group key={`j${zi}${k}`} position={[x + r, y + .015, -.9]}>
        <mesh geometry={lathe([[0, 0], [r, 0], [r, h], [r * .8, h + .015], [r * .8, h + .04], [0, h + .04]], 48)}><meshPhysicalMaterial color={CONT[(k + zi) % 6]} roughness={.12} clearcoat={1} /></mesh>
        <mesh position-y={h + .05}><cylinderGeometry args={[r * .82, r * .82, .02, 48]} /><meshStandardMaterial color="#d2a24c" metalness={1} roughness={.3} /></mesh></group>);
      x += 2 * r + .03; k++; }
  });
  return <>{items}</>;
}

// ---------- jar with scoby (fixed body) ----------
const glassProps = { color: '#ffffff', roughness: .03, transmission: 1, thickness: .004, ior: 1.5, envMapIntensity: 1.6, depthWrite: false };
function ScobyJar({ position }) {
  const OUT = [[0, 0], [.054, 0], [.0585, .006], [.059, .16], [.0545, .171], [.0505, .176], [.0512, .179], [.0505, .182], [.0512, .185], [.0505, .188], [.0508, .192], [.0478, .192], [.0478, .176], [.056, .162], [.056, .01], [.05, .0065], [0, .0065]];
  const scobyMap = useMemo(() => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#ead4a6'; g.fillRect(0, 0, w, h); speckle(g, w, h, 260, ['#d8b980', '#f3e4c4', '#caa46c'], 10, 60, .35);
    g.strokeStyle = '#8a5a2a'; g.lineWidth = 1.2;
    for (let i = 0; i < 40; i++) { g.globalAlpha = .25 + rnd() * .3; g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (rnd() - .5) * 60; y += (rnd() - .5) * 60; g.lineTo(x, y); } g.stroke(); } }), []);
  const discs = useMemo(() => Array.from({ length: 9 }, (_, i) => {
    const r = .0475 - (i % 3 === 1) * .0015, th = .0055 + rnd() * .0025, g = new THREE.CylinderGeometry(r, r, th, 96, 3), p = g.attributes.position, ph = [rnd() * 6, rnd() * 6, rnd() * 6];
    for (let j = 0; j < p.count; j++) { const x = p.getX(j), z = p.getZ(j), y = p.getY(j), a = Math.atan2(z, x), d = Math.hypot(x, z);
      const wob = 1 + .035 * Math.sin(3 * a + ph[0]) + .025 * Math.sin(7 * a + ph[1]) + .015 * Math.sin(13 * a + ph[2]);
      p.setXYZ(j, x * wob, y * (1 + .4 * Math.sin(5 * a + ph[2])) + .0022 * Math.sin(2 * a + ph[1]) * d / r, z * wob); }
    g.computeVertexNormals(); const tilt = .15 - i * .012; return { g, y: .05 + i * .0098, rot: [tilt * .3, rnd() * 6, tilt] }; }), []);
  return <RigidBody type="fixed" colliders={false} position={position} friction={.4} restitution={.2}>
    <CylinderCollider args={[.096, .059]} position={[0, .096, 0]} />
    <mesh geometry={lathe(OUT)} renderOrder={3}><meshPhysicalMaterial {...glassProps} /></mesh>
    <mesh geometry={lathe([[0, .0068], [.0498, .0068], [.0554, .011], [.0555, .148], [0, .148]], 96)} renderOrder={2}>
      <meshPhysicalMaterial color="#9c5212" transparent opacity={.7} roughness={.05} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    {discs.map((d, i) => <mesh key={i} geometry={d.g} position-y={d.y} rotation={d.rot} renderOrder={1}>
      <meshPhysicalMaterial map={scobyMap} roughness={.5} sheen={1} sheenColor="#fff2d6" sheenRoughness={.5} /></mesh>)}
  </RigidBody>;
}
function LovGlass({ position }) {
  const decal = useTexture('../tex/glass_decal.png'); decal.colorSpace = THREE.SRGBColorSpace;
  return <RigidBody type="fixed" colliders={false} position={position} rotation-y={Math.PI} friction={.5} restitution={.2}>
    <CylinderCollider args={[.044, .035]} position={[0, .044, 0]} />
    <mesh geometry={lathe([[0, 0], [.0318, 0], [.033, .003], [.0362, .088], [.0344, .088], [.0316, .007], [0, .007]])} renderOrder={3}><meshPhysicalMaterial {...glassProps} /></mesh>
    <mesh geometry={lathe([[0, .0073], [.0314, .0073], [.0334, .066], [0, .066]], 96)} renderOrder={2}><meshPhysicalMaterial color="#e2b552" transparent opacity={.5} roughness={.05} depthWrite={false} /></mesh>
    <mesh position-y={.05} renderOrder={4}><cylinderGeometry args={[.036, .03475, .044, 128, 1, true]} /><meshStandardMaterial map={decal} transparent color="#111" roughness={.5} depthWrite={false} /></mesh>
  </RigidBody>;
}

// ---------- cans (dynamic bodies, released on cue) ----------
const CAN = [[0, 0], [.026, 0], [.031, .003], [.0332, .011], [.0332, .111], [.0295, .1185], [.0276, .1215], [.0281, .1228], [.027, .1232], [.0262, .1195], [0, .1195]];
const PI = Math.PI;
const DROPS = [   // name, release time (s), start position, start rotation (label faces the camera at y = PI), angular velocity [, velocity]
  { k: 'baya',     t: .45,  p: [-.1, .5, -.04],  r: [.03, PI + .5, -.02], w: [0, -1.2, 0] },
  { k: 'clara',    t: 1.1,  p: [.1, .52, -.07],  r: [-.02, PI - .55, .03], w: [0, 1.3, 0] },
  { k: 'sunny',    t: 1.75, p: [.075, .5, .09],  r: [.03, PI - .45, -.02], w: [0, 1.0, 0] },
  { k: 'tropical', t: 2.45, p: [-.005, .54, .035], r: [.1, PI + .7, .06],   w: [0, -1.8, 0] },
];
const canBodies = {};
function Can({ k, p, r }) {
  const map = useTexture(`../tex/can_${k}.png`); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const geo = useMemo(() => lathe(CAN, 160), []);
  return <RigidBody ref={(b) => { if (b) canBodies[k] = b; }} colliders={false} position={p} rotation={r} gravityScale={0} canSleep={false}
    friction={.6} restitution={.12} linearDamping={.05} angularDamping={.5}>
    <CylinderCollider args={[.06, .0332]} position={[0, .0616, 0]} mass={.36} />
    <mesh geometry={geo} castShadow receiveShadow><meshPhysicalMaterial color="#d4d6da" metalness={1} roughness={.22} clearcoat={.3} /></mesh>
    <mesh position-y={.0125 + .0495} rotation-y={0} castShadow><cylinderGeometry args={[.03325, .03325, .099, 160, 1, true]} />
      <meshPhysicalMaterial map={map} roughness={.42} clearcoat={.35} clearcoatRoughness={.2} /></mesh>
  </RigidBody>;
}

// ---------- the frame driver ----------
function Driver() {
  const { step } = useRapier(); const { gl, scene, camera } = useThree();
  const released = useRef({}), lastV = useRef({});
  useEffect(() => {
    scene.environment = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), .02).texture; scene.environmentIntensity = .55;
    window.frame = (i) => {
      const t = i / FPS;
      if (i > 0) for (let s = 0; s < SUB; s++) {
        const ts = (i - 1) / FPS + (s + 1) * DT;
        for (const d of DROPS) if (!released.current[d.k] && ts >= d.t) {
          const b = canBodies[d.k]; b.setGravityScale(1, true); b.setAngvel({ x: d.w[0], y: d.w[1], z: d.w[2] }, true);
          if (d.v) b.setLinvel({ x: d.v[0], y: d.v[1], z: d.v[2] }, true); released.current[d.k] = true; }
        step(DT);
        for (const d of DROPS) { const b = canBodies[d.k], v = b.linvel(), o = lastV.current[d.k];
          if (o) { const dv = Math.hypot(v.x - o.x, v.y - o.y, v.z - o.z); if (dv > .35 && released.current[d.k]) window.EVENTS.push({ t: +ts.toFixed(4), can: d.k, v: +dv.toFixed(3) }); }
          lastV.current[d.k] = { x: v.x, y: v.y, z: v.z }; }
      }
      // camera: a slow push-in arc, framed for 9:16
      const u = Math.min(1, t / 8), e = u * u * (3 - 2 * u), a = THREE.MathUtils.lerp(-.2, .06, e), d = THREE.MathUtils.lerp(.86, .7, e);
      camera.position.set(Math.sin(a) * d, THREE.MathUtils.lerp(.3, .2, e), -.02 + Math.cos(a) * d);
      camera.lookAt(0, THREE.MathUtils.lerp(.15, .1, e), -.06);
      gl.render(scene, camera); return true;
    };
    window.READY = true;
  }, []);
  return null;
}

function App() {
  return <Canvas frameloop="never" dpr={1} shadows="soft" style={{ width: W, height: H }}
    gl={{ preserveDrawingBuffer: true, antialias: true, toneMapping: THREE.AgXToneMapping, toneMappingExposure: .95 }}
    camera={{ fov: 2 * Math.atan(18 / 44) * 180 / Math.PI, near: .01, far: 20, position: [0, .3, .95] }}>
    <color attach="background" args={['#c9c6c0']} />
    <hemisphereLight args={['#fff6ea', '#6b655c', .5]} />
    <directionalLight position={[-1.3, .9, .1]} intensity={2.6} color="#fff1de" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-.0004}
      shadow-camera-left={-.5} shadow-camera-right={.5} shadow-camera-top={.5} shadow-camera-bottom={-.5} />
    <directionalLight position={[1, .4, 1]} intensity={.6} color="#e8f0ff" />
    <pointLight position={[.35, .45, -.6]} intensity={.9} distance={2} color="#ffe2b8" />
    <Suspense fallback={null}>
      <Physics paused gravity={[0, -9.81, 0]} timeStep={DT}>
        <Counter />
        <ScobyJar position={[.0, 0, -.15]} />
        <LovGlass position={[-.085, 0, .1]} />
        {DROPS.map(d => <Can key={d.k} {...d} />)}
        <Driver />
      </Physics>
    </Suspense>
  </Canvas>;
}
createRoot(document.getElementById('root')).render(<App />);
