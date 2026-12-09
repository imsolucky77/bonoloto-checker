# LŌV Ferments — test 3D (Blender / bpy)

Scène modélisée entièrement en code : 4 canettes (Baya, Clara, Sunny, Tropical), bocal de kombucha avec scoby, verre LŌV, comptoir béton et étagères floues.

```
pip install bpy==5.3.1 pillow numpy   # Python 3.13
python labels.py                      # génère tex/ (étiquettes + décalque du verre)
python scene.py --preview --out out/preview.png
python scene.py --out out/lov_kombucha_scoby.png   # 1080x1350, Cycles CPU
```
Police : Instrument Sans (OFL, voir fonts/).
