import * as F from './film.js';
const cv = document.getElementById('c'), g = cv.getContext('2d');
await Promise.all(['400', '500', '600', '700'].map(w => document.fonts.load(`${w} 40px "Instrument Sans"`)));
F.setCtx(g);
window.DUR = F.DUR;
window.EV = F.buildEvents();
window.render = t => F.renderFilm(t);
window.TEXTS = t => { F.renderFilm(t); return F.BOXES; };
window.READY = true;
