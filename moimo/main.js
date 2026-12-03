import { setup, render, TEXTS, DUR, EV } from './film.js';
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const img = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
const [crema, burdeos, land] = await Promise.all([img('assets/logo_moimo_crema.png'), img('assets/logo_moimo_burdeos.png'), fetch('data/land_atlantic.json').then(r => r.json())]);
await Promise.all([document.fonts.load('700 80px Poppins'), document.fonts.load('600 60px Poppins')]);
setup({ img: { crema, burdeos }, land });
window.DUR = DUR; window.EV = EV; window.TEXTS = TEXTS;
window.render = t => render(ctx, t);
window.READY = true;
