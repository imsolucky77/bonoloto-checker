import { makeRiso } from './riso.js';
import { W, H, plate } from './draw.js';
import { renderFilm, DUR, EV } from './film.js';
// Plates: R = Teal, G = Fluorescent Pink, B = Yellow (screen angles 15° / 75° / 0°)
const INKS = [[0, 131, 138], [255, 72, 176], [255, 232, 0]];
const ANG = [0.2618, 1.309, 0];
const out = document.getElementById('c');
const print = makeRiso(out, W, H);
window.DUR = DUR; window.EV = EV;
window.TEXTS = () => [];
window.render = t => { const o = renderFilm(t); print(plate, { inks: INKS, ang: ANG, paper: [244, 238, 226], ...o }); };
window.READY = true;
