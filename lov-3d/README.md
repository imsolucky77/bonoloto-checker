# LŌV Ferments — test 3D (Blender / bpy)

Scène modélisée entièrement en code : 4 canettes (Baya, Clara, Sunny, Tropical), bocal de kombucha avec scoby, verre LŌV, comptoir béton et étagères floues.

```
pip install bpy==5.3.1 pillow numpy   # Python 3.13
python labels.py                      # génère tex/ (étiquettes + décalque du verre)
python scene.py --preview --out out/preview.png
python scene.py --out out/lov_kombucha_scoby.png   # 1080x1350, Cycles CPU
```
Police : Instrument Sans (OFL, voir fonts/).

## Version three.js (`three/`)
Même scène en WebGL temps réel (three r170), rendue dans Chromium sans écran.
```
cd three && npm install
node render.mjs still ../out/lov_threejs_still.png      # ~5 s
node render.mjs reel /tmp/frames 6 30                   # 1080x1920, ~2 s/image (rendu logiciel)
```

## Version React Three Fiber + Rapier (`rapier/`)
Reel 9 s 1080x1920 : les 4 canettes tombent à côté du bocal (physique Rapier, pas fixe 1/120 s, rendu image par image donc reproductible). Les chocs enregistrés pendant la simulation génèrent les bruitages.
```
cd rapier && npm install && npx esbuild src/main.jsx --bundle --outfile=dist/bundle.js --jsx=automatic --minify
node render.mjs /tmp/frames 9 30 && python3 post.py /tmp/frames ../out/lov_rapier_reel.mp4
```
