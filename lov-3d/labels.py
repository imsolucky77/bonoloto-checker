"""Can labels for the four LŌV kombuchas, drawn in code (no photo is reused): soft blurred colour clouds, a fine print
grain/halftone, the black ingredient band, the flavour name, LŌV FERMENTS, TRANSFORMATIVE NATURE.
Texture = the whole label wrapped around the can (u: 0..1 around, front of the can at u = .5). Also the glass decal."""
import os, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); FONT = os.path.join(HERE, 'fonts', 'InstrumentSans-VF.ttf')
W, H = 2048, 1100
def font(size, wght=500, wdth=100):
    f = ImageFont.truetype(FONT, size)
    try: f.set_variation_by_axes([wdth, wght])
    except Exception: f.set_variation_by_axes([wght])
    return f
CANS = {
  'baya':     dict(base=(196, 188, 236), blobs=[((255, 246, 110), .50, .45, 330), ((252, 240, 90), .63, .65, 210), ((178, 170, 232), .42, .8, 260), ((246, 236, 120), .30, .25, 200)], band='ACAI, JENGIBRE Y PASIONARIA', bandcol=(255, 255, 255), name='Baya'),
  'clara':    dict(base=(226, 236, 60), blobs=[((156, 206, 64), .55, .5, 260), ((240, 240, 70), .4, .3, 300), ((130, 196, 80), .62, .75, 180), ((236, 242, 90), .75, .35, 220)], band='LÚPULO, LIMÓN Y ACHICORIA', bandcol=(240, 236, 70), name='Clara'),
  'sunny':    dict(base=(176, 232, 110), blobs=[((70, 196, 226), .58, .55, 240), ((80, 200, 228), .45, .2, 160), ((196, 240, 120), .38, .6, 260), ((70, 190, 220), .7, .85, 200)], band='PERA Y FLOR DE AZAHAR', bandcol=(200, 245, 90), name='Sunny'),
  'tropical': dict(base=(244, 104, 150), blobs=[((248, 170, 96), .45, .2, 300), ((246, 160, 90), .6, .55, 200), ((236, 60, 140), .5, .75, 260), ((250, 150, 100), .3, .6, 180)], band='ROOIBOS, MANGO E HIBISCUS', bandcol=(255, 90, 170), name='Tropical'),
}
def label(key, c):
    rng = np.random.default_rng(len(key) * 7)
    img = Image.new('RGB', (W, H), c['base']); d = ImageDraw.Draw(img)
    for col, u, v, r in c['blobs']:
        for du in (-1, 0, 1):   # seamless around the can
            x, y = (u + du) * W, v * H; d.ellipse([x - r * 1.3, y - r, x + r * 1.3, y + r], fill=col)
    img = img.filter(ImageFilter.GaussianBlur(110))
    a = np.asarray(img).astype(np.float32)
    # watercolour-ish mottling + print grain + a faint halftone screen
    yy, xx = np.mgrid[0:H, 0:W]
    mott = np.asarray(Image.fromarray((rng.random((H // 16, W // 16)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(8))).astype(np.float32) / 255 - .5
    a *= (1 + mott[..., None] * .12)
    a += rng.normal(0, 7, (H, W, 1))
    dots = (np.sin(xx * .9 + yy * .9) * np.sin(xx * .9 - yy * .9)) * 4
    a += dots[..., None]
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(img)
    # black band with the ingredients (repeated, as on the can)
    by0, by1 = int(H * .13), int(H * .19)
    d.rectangle([0, by0, W, by1], fill=(18, 18, 18))
    fb = font(22, 600)
    for cx in (.5, 1.0, 0.0):
        tw = d.textlength(c['band'], font=fb); d.text((cx * W - tw / 2, (by0 + by1) / 2), c['band'], font=fb, fill=c['bandcol'], anchor='lm')
    # name, two lines, tight
    fn = font(128, 480, 100)
    for i, t in enumerate([c['name'], 'kombucha']):
        d.text((W * .5, H * (.32 + i * .115)), t, font=fn, fill=(20, 20, 20), anchor='mm')
    d.text((W * .5, H * .76), 'LŌV FERMENTS', font=font(62, 620), fill=(20, 20, 20), anchor='mm')
    ft = font(22, 650)
    d.text((W * .5, H * .845), 'TRANSFORMATIVE', font=ft, fill=(20, 20, 20), anchor='mm'); d.text((W * .5, H * .872), 'NATURE', font=ft, fill=(20, 20, 20), anchor='mm')
    img.save(os.path.join(HERE, 'tex', f'can_{key}.png'))
for k, c in CANS.items(): label(k, c)
# decal for the glass tumbler: LŌV + kombucha, black on transparent (u .5 = front)
dec = Image.new('RGBA', (2048, 512), (0, 0, 0, 0)); d = ImageDraw.Draw(dec)
d.text((1024, 200), 'LŌV', font=font(170, 700), fill=(25, 25, 30, 255), anchor='mm')
d.text((1024, 345), 'kombucha', font=font(62, 400), fill=(25, 25, 30, 255), anchor='mm')
dec.save(os.path.join(HERE, 'tex', 'glass_decal.png'))
print('labels ok')
