# Explicador 3D — ¿Por qué una kombucha LŌV?

Reel 36 s 1080x1920 en español. React Three Fiber + Rapier: hojas de té y azúcar caen en el bocal con física real,
el scoby se posa, levaduras y bacterias trabajan, y luego caen las cuatro latas. Voz Kokoro (ef_dora).

```
npm install (ou lien vers ../rapier/node_modules)
npx esbuild src/main.jsx --bundle --outfile=dist/bundle.js --jsx=automatic --minify
node render.mjs /tmp/frames            # ~1,5 s/image sans GPU
python3 post.py /tmp/frames ../out/lov_explicador_3d.mp4
```
