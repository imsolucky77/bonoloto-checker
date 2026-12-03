import { makeRiso } from './riso.js';
import { W, H, plate } from './draw.js';
import { renderFilm, DUR, EV, IMG, BOXES } from './film.js';
import * as F from './film.js';
// Plates: R = Teal, G = Fluorescent Pink, B = Yellow (screen angles 15° / 75° / 0°)
const INKS = [[0, 131, 138], [255, 72, 176], [255, 232, 0]];
const ANG = [0.2618, 1.309, 0];
const out = document.getElementById('c');
const print = makeRiso(out, W, H);
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
for (const n of ['sunny', 'tropical', 'clara', 'baya']) IMG[n] = await load(`assets/can_${n}.png`);
IMG.logo = await load('assets/logo_lov_white.png');
await Promise.all(['900 100px Montserrat', '700 60px Montserrat'].map(f => document.fonts.load(f)));
window.DUR = DUR; window.EV = EV;
window.render = t => { const o = renderFilm(t); print(plate, { inks: INKS, ang: ANG, paper: [244, 238, 226], ...o }); };
window.TEXTS = t => { renderFilm(t); return F.BOXES; };
window.READY = true;
