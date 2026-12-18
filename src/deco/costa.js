// Drift Flip · COSTA AZUL, decorado detallado (DISENO.md §17.8). Se carga aparte (import()) y se monta sobre el circuito ya hecho:
// no cambia la pista, las piezas ni los atajos, y sale de su propio azar ('costa:deco') o de la posición.
// Un pueblo de la Riviera en cuadrícula: avenidas y calles con aceras, pasos de cebra, farolas, coches aparcados y árboles; manzanas de casas
// de colores con contraventanas, balcones, tiendas con toldo, tejado de teja o azotea; hoteles de fachada marítima con balcones corridos,
// tejado de pizarra y cúpulas; villas con piscina en las afueras; plazas con fuente o tiovivo; y las piezas que se ven desde media vuelta:
// el casino con sus jardines, la iglesia con campanario y mercado, la noria, el puerto deportivo, el espigón con el faro y las colinas con
// pueblos al fondo. Vida: gente que pasea por el paseo y las aceras, público junto a la valla y banderas que ondean.
import * as THREE from 'three';
import { Bat, Prefab, makePeople, makeFlags, solids, trackTools, rngFor, hp, shade, TAU } from './kit.js';

const G0 = -272, CS = 16, NC = 34;            // cuadrícula del pueblo (la misma que usaba el relleno antiguo)
const isAve = i => i % 4 === 2, isSt = j => j % 3 === 2;   // avenidas norte-sur y calles este-oeste
const PARCELS = {                               // piezas grandes: [x0, x1, z0, z1]
  casino: [-104, -40, 60, 138], noria: [196, 272, 60, 140], iglesia: [-32, 16, 16, 64], tribuna: [-199, -172, -34, 34],
};
const PAL = [0xf2d0a0, 0xe8b090, 0xf4e4c0, 0xd89a7a, 0xf0c8c8, 0xe8c070, 0xf4ecd8, 0xe0a878, 0xf2dcb0, 0xd8b8a8];
const HOT = [0xf6eedc, 0xf4e4c4, 0xf8f2e6, 0xf2d8c8, 0xf0e0b0];
const SHUT = [0x4f8a6a, 0x4a7aa8, 0x7f9fb2, 0xc8a868];
const TILE = 0xc4643c, TILE2 = 0xb0562f, SLATE = 0x5a6474, STONE = 0xe6dcc8, IRON = 0x2a2c34, GLASS = 0x2c3846, FR = 0xf4efe4;
const AWN = [[0xd83a4a, 0xf4f4f0], [0x2a7ab8, 0xf4f4f0], [0x3a8a5a, 0xf4ecd8], [0xe8a030, 0xf4f4f0], [0x2a2a36, 0xf2e8d0]];
const CARS = [0xd83a3a, 0x3a6ad8, 0xf4f4f0, 0xf2c230, 0x6ad0b0, 0x2a2a30, 0xb8bcc4, 0x8a2a3a, 0x4a8a5a, 0xe87a3a];

export function build(R, { group, M, anim }) {
  const rng = rngFor('costa:deco'), { rnd, pick, next } = rng;
  const { dist, distRect, kept, keptRect, solidRect, water, HWS } = trackTools(R);
  const root = new THREE.Group(); root.name = 'deco-costa'; group.add(root);
  const B = new Bat(), SO = solids(), PE = makePeople(rng), FG = makeFlags();
  const free = (x, z, m = 0) => !water(x, z) && !kept(x, z, m) && !R.solid.some(b => Math.abs(x - b.x) < b.hw + m && Math.abs(z - b.z) < b.hd + m);

  // ================= piezas repetidas =================
  const PF = [];
  const pf = draw => { const p = new Prefab(draw); PF.push(p); return p; };
  // ventanas: vidrio medio metido en la pared, montante, dintel, alféizar y contraventanas (abiertas, cerradas, con jardinera, balcón; lejos, simple)
  const win = {};
  for (const sc of SHUT) {
    const sl = shade(sc, .72);
    win[sc] = {
      open: pf(B => { B.box(1, 1.65, .14, GLASS, 0, 0, 0, 0, false); B.box(.07, 1.6, .05, FR, 0, 0, .08, 0, false); B.box(1.24, .16, .2, FR, 0, .9, .06, 0, false); B.box(1.34, .1, .3, STONE, 0, -.88, .12, 0, false); for (const s of [-1, 1]) { B.box(.52, 1.62, .06, sc, s * .8, 0, .05); B.box(.4, .05, .02, sl, s * .8, .35, .09, 0, false); B.box(.4, .05, .02, sl, s * .8, -.35, .09, 0, false); } }),
      closed: pf(B => { B.box(1, 1.65, .14, GLASS, 0, 0, 0, 0, false); B.box(1.24, .16, .2, FR, 0, .9, .06, 0, false); B.box(1.34, .1, .3, STONE, 0, -.88, .12, 0, false); for (const s of [-1, 1]) { B.box(.5, 1.62, .08, sc, s * .26, 0, .1); for (const y of [-.45, 0, .45]) B.box(.4, .05, .02, sl, s * .26, y, .15, 0, false); } }),
      flower: pf(B => { B.box(1, 1.65, .14, GLASS, 0, 0, 0, 0, false); B.box(.07, 1.6, .05, FR, 0, 0, .08, 0, false); B.box(1.24, .16, .2, FR, 0, .9, .06, 0, false); for (const s of [-1, 1]) B.box(.52, 1.62, .06, sc, s * .8, 0, .05); B.box(1.2, .26, .32, 0xa85a36, 0, -.8, .2); B.box(1.1, .14, .28, 0x4a8a3a, 0, -.62, .2, 0, false); for (let k = 0; k < 4; k++) B.box(.2, .18, .2, [0xe0304a, 0xf06aa0, 0xf4f4f0, 0xe0304a][k], -.4 + k * .27, -.5, .22 + (k % 2) * .06, 0, false); }),
      balc: pf(B => { B.box(1, 2.2, .14, GLASS, 0, -.25, 0, 0, false); B.box(.07, 2.1, .05, FR, 0, -.25, .08, 0, false); B.box(1.24, .16, .2, FR, 0, .92, .06, 0, false); for (const s of [-1, 1]) B.box(.52, 2.16, .06, sc, s * .8, -.25, .05); B.box(1.9, .14, .8, STONE, 0, -1.38, .4); B.box(1.9, .07, .06, IRON, 0, -.42, .78, 0, false); B.box(1.9, .06, .05, IRON, 0, -1.2, .78, 0, false); for (let k = 0; k < 7; k++) B.box(.04, .8, .04, IRON, -.9 + k * .3, -.8, .78, 0, false); for (const s of [-1, 1]) B.box(.05, .06, .76, IRON, s * .93, -.42, .4, 0, false); }),
      lo: pf(B => { B.box(2.05, 1.6, .08, sc, 0, 0, .01, 0, false); B.box(1, 1.62, .12, GLASS, 0, 0, .03, 0, false); }),
    };
  }
  const hwin = pf(B => { B.box(1.1, 2.3, .14, GLASS, 0, 0, 0, 0, false); B.box(.07, 2.2, .05, FR, 0, 0, .08, 0, false); B.box(.07, .05, .05, FR, 0, .4, .08, 0, false); for (const s of [-1, 1]) B.box(.16, 2.5, .14, FR, s * .64, 0, .05, 0, false); B.box(1.6, .3, .24, FR, 0, 1.32, .08, 0, false); B.box(.32, .44, .28, FR, 0, 1.36, .1, 0, false); });
  const hwinLo = pf(B => { B.box(1.4, 2.4, .1, FR, 0, 0, .01, 0, false); B.box(1.1, 2.3, .12, GLASS, 0, 0, .03, 0, false); });
  const arch = pf(B => { B.box(1.6, 3.4, .14, GLASS, 0, 0, 0, 0, false); B.box(.08, 3.3, .05, FR, 0, 0, .08, 0, false); for (const s of [-1, 1]) B.box(.22, 3.6, .2, FR, s * .9, 0, .06, 0, false); B.box(1.4, .26, .2, FR, 0, 1.86, .06, 0, false); B.box(.9, .24, .2, FR, 0, 2.08, .06, 0, false); B.box(.4, .22, .22, FR, 0, 2.28, .07, 0, false); B.box(2.1, .14, .34, FR, 0, -1.78, .14, 0, false); });

  // árboles: palmera (con la copa inclinada y dátiles), pino piñonero, ciprés, plátano de sombra, olivo; arbustos y rocas
  const palmPF = (h, lean) => pf(B => {
    const n = 8, sh = h / n; let tx = 0;
    for (let k = 0; k < n; k++) { tx = Math.sin(k / n * 1.3) * lean; const w = .66 - k * .025; B.box(w, sh + .05, w, k % 2 ? 0x9a7a52 : 0x86683f, tx, sh * (k + .5), 0, k * .35); }
    B.box(1, .9, 1, 0x5a7a3a, tx, h + .15, 0); for (const [a, b] of [[.35, .2], [-.3, .25], [.1, -.35]]) B.box(.42, .5, .42, 0xd8862e, tx + a, h - .35, b, 0, false);
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * TAU + .3, t1 = -.38 + (k % 3) * .12, L1 = 2.5, t2 = .55 + (k % 2) * .25, L2 = 2.7;
      const d1 = [Math.sin(a) * Math.cos(t1), -Math.sin(t1), Math.cos(a) * Math.cos(t1)], d2 = [Math.sin(a) * Math.cos(t2), -Math.sin(t2), Math.cos(a) * Math.cos(t2)];
      const o = [tx, h + .35, 0], c1 = o.map((v, i) => v + d1[i] * L1 / 2), e1 = o.map((v, i) => v + d1[i] * L1), c2 = e1.map((v, i) => v + d2[i] * L2 / 2);
      B.box(.62, .12, L1, k % 2 ? 0x4a9a48 : 0x3c8a40, c1[0], c1[1], c1[2], a, true, t1);
      B.box(.5, .1, L2, k % 2 ? 0x3f8a3e : 0x347a36, c2[0], c2[1], c2[2], a, true, t2);
    }
  });
  const pinePF = (h, lean) => pf(B => {
    const tx = lean;
    for (let k = 0; k < 4; k++) B.box(.6 - k * .05, h / 4 + .1, .6 - k * .05, k % 2 ? 0x7a5a42 : 0x6a4c38, tx * Math.sin(k / 4 * 1.4), h / 8 + k * h / 4, 0, k * .4);
    for (const s of [-1, 1]) B.box(.3, 2.6, .3, 0x6a4c38, tx + s * 1.1, h - .9, 0, 0, true, 0, s * .7);
    B.box(7.4, 1.3, 6.4, 0x3f6a3a, tx, h + .2, 0, .3); B.box(5.6, 1.1, 5.2, 0x4d7a44, tx + .5, h + 1.1, .3, .8); B.box(4.4, .9, 5.6, 0x365e34, tx - .8, h - .5, -.5, 1.3); B.box(3, .7, 3, 0x5a8a4c, tx + .2, h + 1.8, -.2, .2, false);
  });
  const cypressPF = h => pf(B => {
    B.box(.4, 1, .4, 0x5a4030, 0, .5, 0);
    const ws = [1.7, 1.9, 1.75, 1.5, 1.15, .75, .4], y0 = .8, hh = (h - y0) / ws.length;
    ws.forEach((w, k) => B.box(w, hh + .1, w * .92, k % 2 ? 0x2f5a36 : 0x3a6a40, 0, y0 + hh * (k + .5), 0, k * .45));
  });
  const planePF = h => pf(B => {
    B.box(.7, h * .45, .7, 0xc8bca8, 0, h * .225, 0); B.box(.72, .6, .5, 0x9a9a84, .02, h * .15, .1, 0, false); B.box(.5, .5, .72, 0x9a9a84, -.05, h * .32, 0, 0, false);
    B.box(.4, 2, .4, 0xb8ac98, .6, h * .5, 0, 0, true, 0, -.5); B.box(.4, 2, .4, 0xb8ac98, -.5, h * .52, .2, 0, true, 0, .5);
    B.box(5.2, 2.6, 5, 0x5a9a40, 0, h * .62, 0, .2); B.box(4.4, 2.2, 4.4, 0x6aa84a, .6, h * .78, .4, .7); B.box(3.4, 1.8, 3.4, 0x7ab858, -.4, h * .92, -.3, 1.2); B.box(2.6, 1.6, 2.6, 0x84c060, 1.4, h * .66, -1.2, .4, false);
  });
  const olivePF = pf(B => {
    B.box(.55, 1.4, .55, 0x7a6a5a, 0, .7, 0, .3); B.box(.45, 1.3, .45, 0x6a5a4a, .3, 1.8, .1, .9, true, 0, -.35);
    B.box(4, 1.5, 3.6, 0x8aa07a, .4, 3, 0, .4); B.box(3.2, 1.2, 3, 0x9ab08a, -.4, 3.7, .3, 1); B.box(2.4, 1, 2.6, 0x7a9070, .8, 3.9, -.6, .2, false);
  });
  const bushPF = c => pf(B => { B.box(1.8, 1.2, 1.5, 0x4a8a3e, 0, .6, 0, .3); B.box(1.2, .9, 1.1, 0x5a9a48, .3, 1.2, .1, .9, false); for (let k = 0; k < 6; k++) B.box(.32, .3, .32, c, Math.cos(k * 1.7) * .7, .9 + (k % 3) * .25, Math.sin(k * 1.7) * .55, 0, false); });
  const bushes = [0xf088b0, 0xf8f4f0, 0xe04a5a, 0xd84aa0].map(bushPF);
  const agave = pf(B => { for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; B.box(.22, 1.4, .1, 0x7a9a8a, Math.sin(a) * .35, .65, Math.cos(a) * .35, a, false, .5); } });
  const rockPF = v => pf(B => { const r = rngFor('roca' + v); for (let k = 0; k < 4; k++) B.box(r.rnd(1.4, 2.6), r.rnd(1, 2), r.rnd(1.4, 2.4), r.pick([0x9a968c, 0x8a867c, 0xaaa69c, 0x7e7a72]), r.rnd(-.9, .9), r.rnd(.4, 1), r.rnd(-.9, .9), r.rnd(0, TAU), true, r.rnd(-.4, .4), r.rnd(-.4, .4)); });
  const rocks = [0, 1, 2, 3].map(rockPF);
  const palms = [palmPF(8, .5), palmPF(10, .9), palmPF(11.5, 1.4)], pines = [pinePF(9, .6), pinePF(11, 1.2)], cypresses = [cypressPF(9), cypressPF(11.5)], planes = [planePF(8), planePF(9.5)];

  // mobiliario y coches (los que se pintan con tinte van en blanco)
  const lampPF = pf(B => { const c = 0x2e3a36; B.box(.5, .5, .5, c, 0, .25, 0); B.box(.2, 4.4, .2, c, 0, 2.6, 0); B.box(.3, .3, .3, c, 0, 4.85, 0); B.box(.55, .12, .55, c, 0, 5.05, 0, 0, false); B.lamp(.4, .55, .4, 0xffe6a0, 0, 5.38, 0); B.box(.62, .14, .62, c, 0, 5.72, 0); B.box(.2, .3, .2, c, 0, 5.92, 0, 0, false); });
  const lamp2PF = pf(B => { const c = 0x2e3a36; B.box(.6, .6, .6, c, 0, .3, 0); B.box(.22, 5, .22, c, 0, 2.9, 0); B.box(2.4, .14, .14, c, 0, 5.2, 0); for (const s of [-1, 1]) { B.box(.5, .1, .5, c, s * 1.1, 5.32, 0, 0, false); B.lamp(.38, .5, .38, 0xffe6a0, s * 1.1, 5.62, 0); B.box(.56, .12, .56, c, s * 1.1, 5.93, 0); } B.box(.18, .5, .18, c, 0, 5.6, 0, 0, false); });
  const benchPF = pf(B => { B.box(1.8, .08, .5, 0x9a6a3a, 0, .48, 0); B.box(1.8, .42, .06, 0x9a6a3a, 0, .78, -.24, 0, true, -.15); for (const s of [-1, 1]) B.box(.08, .5, .5, 0x2e3a36, s * .8, .24, 0, 0, false); });
  const chairPF = pf(B => { const c = 0x3a6ad8; B.box(.6, .06, .5, c, 0, .44, .02); B.box(.6, .62, .06, c, 0, .78, -.26, 0, true, -.25); for (const s of [-1, 1]) { B.box(.05, .44, .05, 0xe8e8e8, s * .27, .22, .2, 0, false); B.box(.05, .5, .05, 0xe8e8e8, s * .27, .25, -.2, 0, false); B.box(.05, .05, .5, 0xe8e8e8, s * .29, .62, 0, 0, false); } });
  const tablePF = pf(B => { B.box(.8, .06, .8, 0xf4f4f0, 0, .76, 0); B.box(.08, .74, .08, 0x3a3a40, 0, .38, 0, 0, false); for (const s of [-1, 1]) { B.box(.44, .05, .44, 0x2e3a36, s * .75, .45, 0, 0, false); B.box(.44, .5, .05, 0x2e3a36, s * .75, .72, 0, Math.PI / 2, false); B.box(.05, .45, .4, 0x2e3a36, s * .95, .7, 0, 0, false); } });
  const parasolPF = pf(B => { B.box(.08, 2.5, .08, 0xe8e8e8, 0, 1.25, 0, 0, false); B.box(2.8, .12, 2.8, 0xffffff, 0, 2.45, 0); B.box(1.9, .3, 1.9, 0xffffff, 0, 2.65, 0, 0, false); B.box(.18, .3, .18, 0xffffff, 0, 2.9, 0, 0, false); });
  const potPF = pf(B => { B.box(.6, .55, .6, 0xb0603a, 0, .28, 0); B.box(.68, .1, .68, 0xc07048, 0, .56, 0, 0, false); B.box(.6, .55, .6, 0x4a8a3e, 0, .85, 0, .4, false); B.box(.24, .2, .24, 0xe0304a, .15, 1.15, .1, 0, false); B.box(.2, .2, .2, 0xf088b0, -.15, 1.05, -.12, 0, false); });
  const binPF = pf(B => { B.box(.55, .9, .55, 0x3a6a4a, 0, .45, 0); B.box(.62, .1, .62, 0x2a4a3a, 0, .92, 0, 0, false); });
  const bollardPF = pf(B => { B.box(.24, .9, .24, 0x2e3a36, 0, .45, 0); B.box(.26, .12, .26, 0xf4f4f0, 0, .72, 0, 0, false); });
  const carHatch = pf(B => { for (const [x, z] of [[-.8, 1.15], [.8, 1.15], [-.8, -1.15], [.8, -1.15]]) B.box(.28, .56, .6, 0x1a1a1e, x, .28, z, 0, false); B.box(2, .02, 4, 0x55555e, 0, .02, 0, 0, false); B.box(1.72, .72, 3.7, 0xffffff, 0, .68, 0); B.box(1.6, .5, 1.9, GLASS, 0, 1.27, -.25, 0, false); B.box(1.56, .14, 1.7, 0xffffff, 0, 1.57, -.3); B.box(1.5, .16, .05, 0xfff2d0, 0, .82, 1.86, 0, false); B.box(1.5, .16, .05, 0xc83040, 0, .82, -1.86, 0, false); for (const s of [-1, 1]) B.box(1.76, .18, .12, 0x3a3a40, 0, .4, s * 1.86, 0, false); });
  const carSedan = pf(B => { for (const [x, z] of [[-.84, 1.35], [.84, 1.35], [-.84, -1.35], [.84, -1.35]]) B.box(.28, .58, .62, 0x1a1a1e, x, .29, z, 0, false); B.box(2.1, .02, 4.6, 0x55555e, 0, .02, 0, 0, false); B.box(1.78, .66, 4.4, 0xffffff, 0, .66, 0); B.box(1.62, .52, 2.2, GLASS, 0, 1.24, -.1, 0, false); B.box(1.58, .14, 1.9, 0xffffff, 0, 1.55, -.15); B.box(1.5, .16, .05, 0xfff2d0, 0, .8, 2.21, 0, false); B.box(1.5, .16, .05, 0xc83040, 0, .8, -2.21, 0, false); });
  const scooter = pf(B => { B.box(.14, .5, .5, 0x1a1a1e, 0, .25, .62, 0, false); B.box(.14, .5, .5, 0x1a1a1e, 0, .25, -.6, 0, false); B.box(.56, .5, 1.1, 0xffffff, 0, .62, -.25); B.box(.48, .12, .7, 0x3a2a24, 0, .92, -.3, 0, false); B.box(.3, .8, .3, 0xffffff, 0, .75, .55); B.box(.7, .06, .06, 0x2a2a30, 0, 1.18, .58, 0, false); });
  const stallPF = pf(B => { B.box(3, .9, 1.6, 0x9a7a56, 0, .45, 0); B.box(2.9, .12, 1.5, 0xc8a878, 0, .96, 0, 0, false); for (let k = 0; k < 6; k++) B.box(.6, .3, .5, [0xe0402a, 0xf2a030, 0x6aa84a, 0xf2d040, 0x9a3a6a, 0x88c040][k], -1.1 + (k % 3) * 1.1, 1.17, k < 3 ? -.35 : .35, 0, false); for (const s of [-1, 1]) for (const t of [-1, 1]) B.box(.1, 2.4, .1, 0xd8d0c0, s * 1.4, 1.2, t * .75, 0, false); B.box(3.4, .12, 2.2, 0xffffff, 0, 2.5, 0, 0, true, .18); });
  const PRE = { tablePF, parasolPF, potPF, chairPF, benchPF, binPF, bollardPF };

  // ================= tipos de celda =================
  const inP = (x, z) => { for (const k in PARCELS) { const [a, b, c, d] = PARCELS[k]; if (x >= a && x < b && z >= c && z < d) return k; } return null; };
  const rectP = (x0, x1, z0, z1) => { for (const k in PARCELS) { const [a, b, c, d] = PARCELS[k]; if (x1 > a && x0 < b && z1 > c && z0 < d) return k; } return null; };
  const zoneOf = (x0, x1, z0, z1) => z0 >= 112 ? 'mar' : (x1 <= -208 || x0 >= 192 || z1 <= -208) ? 'villa' : 'pueblo';
  const blockKind = (i, j) => { const bi = Math.floor((i + 1) / 4), bj = Math.floor((j + 1) / 3), h = hp(bi * 7.1, bj * 3.3, 11); return h < .1 ? 'plaza' : h < .17 ? 'parque' : 'bld'; };
  const cell = [];   // cell[i][j] = { t, sub?: [4 tipos], d }
  const kindFor = (i, j, x0, x1, z0, z1) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (z0 >= 160) return 'mar';
    if (water(cx, cz)) return 'agua';
    if (keptRect(x0, x1, z0, z1, 1)) return 'libre';
    if (isAve(i) || isSt(j)) return 'calle';
    const z = zoneOf(x0, x1, z0, z1);
    if (z === 'villa') return 'villa';
    return z === 'mar' ? 'bld' : blockKind(i, j);
  };
  for (let i = 0; i < NC; i++) {
    cell[i] = [];
    for (let j = 0; j < NC; j++) {
      const x0 = G0 + i * CS, z0 = G0 + j * CS, x1 = x0 + CS, z1 = z0 + CS;
      if (rectP(x0, x1, z0, z1)) { cell[i][j] = { t: 'pieza' }; continue; }
      const d = distRect(x0, x1, z0, z1);
      if (d < HWS + 1.2 || solidRect(x0 - 1, x1 + 1, z0 - 1, z1 + 1)) {   // pegada a la pista: cuatro de 8 m
        const sub = [];
        for (let k = 0; k < 4; k++) {
          const a0 = x0 + (k & 1) * 8, b0 = z0 + (k >> 1) * 8, d2 = distRect(a0, a0 + 8, b0, b0 + 8);
          sub.push(d2 < HWS + 1.2 || solidRect(a0 - .5, a0 + 8.5, b0 - .5, b0 + 8.5) || z0 >= 160 ? 'borde' : kindFor(i, j, a0, a0 + 8, b0, b0 + 8));
        }
        cell[i][j] = { t: 'mix', sub, d };
      } else cell[i][j] = { t: kindFor(i, j, x0, x1, z0, z1), d };
    }
  }
  const typeAt = (x, z) => {
    const i = Math.floor((x - G0) / CS), j = Math.floor((z - G0) / CS);
    if (i < 0 || j < 0 || i >= NC || j >= NC) return 'fuera';
    const c = cell[i][j]; if (c.t !== 'mix') return c.t;
    return c.sub[(x - (G0 + i * CS) >= 8 ? 1 : 0) + (z - (G0 + j * CS) >= 8 ? 2 : 0)];
  };
  const isBld = t => t === 'bld' || t === 'villa';

  // ================= suelo: calles, aceras, pasos de cebra =================
  const SW = 0xe2d8c4, ASF = 0x6c6c76, LINE = 0xe8e4d0;
  const streetCell = (i, j, x0, x1, z0, z1) => {
    const cx = G0 + i * CS + 8, cz = G0 + j * CS + 8, A = isAve(i), S = isSt(j);
    const xs = A ? [x0, Math.max(x0, cx - 4.5), Math.min(x1, cx + 4.5), x1] : [x0, x1], zs = S ? [z0, Math.max(z0, cz - 4.5), Math.min(z1, cz + 4.5), z1] : [z0, z1];
    for (let a = 0; a < xs.length - 1; a++) for (let b = 0; b < zs.length - 1; b++) {
      const u0 = xs[a], u1 = xs[a + 1], v0 = zs[b], v1 = zs[b + 1]; if (u1 - u0 < .05 || v1 - v0 < .05) continue;
      const road = (A && a === 1) || (S && b === 1);
      if (road) B.box(u1 - u0, .06, v1 - v0, ASF, (u0 + u1) / 2, .03, (v0 + v1) / 2, 0, false);
      else B.box(u1 - u0, .16, v1 - v0, SW, (u0 + u1) / 2, .08, (v0 + v1) / 2, 0, true);
    }
    const full = x1 - x0 > 15 && z1 - z0 > 15;
    if (A && S) {   // cruce: pasos de cebra en los lados que dan a calle
      if (!full) return;
      for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        if (typeAt(cx + dx * 12, cz + dz * 12) !== 'calle') continue;
        for (let k = -3; k <= 3; k++) { const along = k * 1.25; if (dx) B.box(2.6, .03, .6, LINE, cx + dx * 3.2, .075, cz + along, 0, false); else B.box(.6, .03, 2.6, LINE, cx + along, .075, cz + dz * 3.2, 0, false); }
      }
      return;
    }
    // tramo recto: línea discontinua, farola, árboles, coches aparcados
    for (let k = 0; k < 3; k++) { const v = -5.3 + k * 5.3; if (A) { if (cz + v > z0 && cz + v < z1) B.box(.18, .03, 2.2, LINE, cx, .075, cz + v, 0, false); } else if (cx + v > x0 && cx + v < x1) B.box(2.2, .03, .18, LINE, cx + v, .075, cz, 0, false); }
    const side = (i + j) % 2 ? 1 : -1, tree = A ? (i % 8 === 2 ? 'palm' : 'plane') : 'plane';
    for (const s of [-1, 1]) {
      const at = u => A ? [cx + s * 6.3, cz + u] : [cx + u, cz + s * 6.3];
      const [lx, lz] = at(0); if (s === side && inRect(lx, lz, x0, x1, z0, z1)) { lampPF.put(lx, .16, lz); nearSolid(lx, lz, .3, .3, 5.5); }
      for (const u of [-5, 5]) {
        const [tx, tz] = at(u); if (!inRect(tx, tz, x0, x1, z0, z1) || hp(tx, tz, 2) < .25) continue;
        if (tree === 'palm') palms[hp(tx, tz, 4) * 3 | 0].put(tx, .16, tz, hp(tx, tz) * TAU, rnd(.9, 1.1), rnd(.92, 1.06));
        else planes[hp(tx, tz, 4) * 2 | 0].put(tx, .16, tz, hp(tx, tz) * TAU, rnd(.85, 1.1), rnd(.9, 1.08));
        B.box(1.4, .04, 1.4, 0x6a5a48, tx, .17, tz, 0, false);   // alcorque
        nearSolid(tx, tz, .9, .9, 6);
      }
      for (let u = -6.5; u <= 6.5; u += 5.4) {   // coches junto a la acera
        const [px, pz] = A ? [cx + s * 3.5, cz + u] : [cx + u, cz + s * 3.5];
        if (!inRect(px, pz, x0, x1, z0, z1) || hp(px, pz, 9) < .42) continue;
        const pf2 = hp(px, pz, 5) < .55 ? carHatch : hp(px, pz, 5) < .85 ? carSedan : scooter;
        pf2.put(px, .06, pz, (A ? 0 : Math.PI / 2) + (hp(px, pz, 6) < .5 ? 0 : Math.PI), 1, pick(CARS));
      }
      if (hp(cx, cz, 13 + s) < .3) { const [bx, bz] = at(-1.6); if (inRect(bx, bz, x0, x1, z0, z1)) binPF.put(bx, .16, bz, A ? 0 : Math.PI / 2); }
    }
  };
  const inRect = (x, z, x0, x1, z0, z1) => x > x0 + .3 && x < x1 - .3 && z > z0 + .3 && z < z1 - .3;
  const nearSolid = (x, z, w, d, h) => { if (dist(x, z) < 60) SO.add(x, z, w, d, h); };

  // ================= edificios =================
  const faces = (x0, x1, z0, z1) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    return [
      { cx, cz: z1, nx: 0, nz: 1, tx: 1, tz: 0, L: x1 - x0, ry: 0 },
      { cx, cz: z0, nx: 0, nz: -1, tx: -1, tz: 0, L: x1 - x0, ry: Math.PI },
      { cx: x1, cz, nx: 1, nz: 0, tx: 0, tz: -1, L: z1 - z0, ry: Math.PI / 2 },
      { cx: x0, cz, nx: -1, nz: 0, tx: 0, tz: 1, L: z1 - z0, ry: -Math.PI / 2 },
    ];
  };
  const outside = (f, u, m = 1.5) => typeAt(f.cx + f.tx * u + f.nx * m, f.cz + f.tz * u + f.nz * m);
  // tejado a dos aguas con la cumbrera en el lado largo, hastiales escalonados, filas de teja y chimeneas
  function tileRoof(cx, cz, w, dd, H, wall, lod) {
    const alongX = w >= dd, L = Math.max(w, dd), Sd = Math.min(w, dd), ang = .5, half = Sd / 2 + .45, rise = Sd / 2 * Math.tan(ang), ry = alongX ? 0 : Math.PI / 2;
    const P = (across, y, sw, sh, sd2, c, hull, rx) => alongX ? B.box(sw, sh, sd2, c, cx, y, cz + across, 0, hull, rx) : B.box(sw, sh, sd2, c, cx + across, y, cz, ry, hull, rx);
    const yAt = a => H + .12 + rise * (1 - a / (Sd / 2));
    for (const s of [-1, 1]) {
      const ac = half / 2; P(s * ac, yAt(ac) + .06, L + .7, .32, half / Math.cos(ang), s > 0 ? TILE : shade(TILE, .93), true, s * ang);
      if (!lod) for (const f of [.3, .62, .9]) { const a = Sd / 2 * f; P(s * a, yAt(a) + .24, L + .66, .07, .14, TILE2, false, s * ang); }
    }
    P(0, H + .12 + rise + .14, L + .8, .3, .5, TILE2, true, 0);
    P(0, H + rise * .16, L - .1, rise * .32, Sd * .62, wall, false, 0); P(0, H + rise * .47, L - .1, rise * .3, Sd * .28, wall, false, 0);   // hastial escalonado, siempre por debajo de las tejas
    if (!lod) for (let k = 0; k < 1 + (hp(cx, cz, 21) < .5 ? 1 : 0); k++) {
      const u = (hp(cx, cz, 22 + k) - .5) * (L - 3), a = (k ? 1 : -1) * Sd * .18, [x, z] = alongX ? [cx + u, cz + a] : [cx + a, cz + u], y = H + rise * .7 + .9;
      B.box(.8, 1.9, .8, shade(wall, .9), x, y, z); B.box(1.1, .2, 1.1, shade(wall, .75), x, y + 1, z, 0, false); B.box(.3, .4, .3, 0xb05a3a, x + .15, y + 1.3, z, 0, false);
    }
    return H + rise + .5;
  }
  function terrace(cx, cz, w, dd, H, wall, lod) {
    const c = shade(wall, 1.05);
    for (const [px, pz, sw, sd2] of [[cx, cz + dd / 2 - .15, w, .3], [cx, cz - dd / 2 + .15, w, .3], [cx + w / 2 - .15, cz, .3, dd], [cx - w / 2 + .15, cz, .3, dd]]) B.box(sw, .9, sd2, c, px, H + .45, pz, 0, false);
    B.box(w - .5, .08, dd - .5, 0xc8baa4, cx, H + .04, cz, 0, false);
    if (lod) return H + 1;
    const r = hp(cx, cz, 31);
    if (r < .45) { parasolPF.put(cx + w * .15, H, cz, 0, .9, pick(AWN)[0]); tablePF.put(cx + w * .15, H, cz, .4); }
    if (r > .3) { B.box(1.4, 1.1, 1.4, 0xe8e8e4, cx - w * .25, H + 1.1, cz + dd * .2); for (const s of [-1, 1]) B.box(.12, .6, .12, 0x6a6a70, cx - w * .25 + s * .5, H + .3, cz + dd * .2, 0, false); }
    if (r > .6) { B.box(.08, 3, .08, 0x8a8a90, cx + w * .3, H + 1.5, cz - dd * .3, 0, false); B.box(1.6, .06, .06, 0x8a8a90, cx + w * .3, H + 2.6, cz - dd * .3, 0, false); }
    for (let k = 0; k < 3; k++) if (hp(cx + k, cz, 33) < .6) potPF.put(cx - w / 2 + 1 + k * 1.1, H, cz - dd / 2 + 1);
    return H + 1.2;
  }
  function mansard(cx, cz, w, dd, H, open, dome) {
    B.box(w - .8, 3.3, dd - .8, SLATE, cx, H + .45 + 1.65, cz); B.box(w - 1.8, .3, dd - 1.8, 0x7a8494, cx, H + .45 + 3.45, cz, 0, false);
    for (const f of faces(cx - w / 2 + .4, cx + w / 2 - .4, cz - dd / 2 + .4, cz + dd / 2 - .4)) {
      if (!open(f)) continue;
      const n = Math.max(1, Math.floor((f.L - 2) / 3.6));
      for (let k = 0; k < n; k++) { const u = -f.L / 2 + (k + .5) * f.L / n, x = f.cx + f.tx * u + f.nx * .35, z = f.cz + f.tz * u + f.nz * .35; B.box(1.4, 1.9, .9, 0xf0e8d8, x, H + 2.1, z, f.ry); B.box(.8, 1.1, .1, GLASS, x + f.nx * .46, H + 2, z + f.nz * .46, f.ry, false); B.box(1.7, .3, 1.2, SLATE, x, H + 3.15, z, f.ry, false); }
    }
    if (dome) {
      const [x, z] = dome, oct = (s, h, y, c, hull = true) => { for (let k = 0; k < 4; k++) B.box(s, h, s * .414, c, x, y, z, k * Math.PI / 4, hull && k === 0); };
      oct(5.4, 4.2, H + 2.1, shade(HOT[0], .97)); oct(5.9, .4, H + 4.3, STONE, false); oct(4.8, 1.4, H + 5.2, 0x5f8a84); oct(3.6, 1.2, H + 6.4, 0x6a988e); oct(2.2, 1, H + 7.4, 0x78a69a); oct(1, 1.4, H + 8.4, 0xf0e8d8); B.box(.22, 1.8, .22, 0xd8b040, x, H + 9.8, z, 0, false);
      return H + 10;
    }
    return H + 4;
  }
  // un edificio: kind 'pueblo' | 'mar' (hotel) | 'villa'. Devuelve su altura total
  function building(x0, x1, z0, z1, kind, d) {
    const w = x1 - x0, dd = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, lod = d > 105, h1 = hp(cx, cz, 1), h2 = hp(cx, cz, 2);
    const hotel = kind === 'mar', F0 = hotel ? 4.6 : 4.2, FH = hotel ? 3.4 : 3.2;
    const fl = hotel ? 5 + (h1 * 4 | 0) : 2 + (h1 * 4 | 0) - (d > 150 ? 1 : 0);
    const col = hotel ? HOT[h2 * HOT.length | 0] : PAL[h2 * PAL.length | 0], sc = SHUT[hp(cx, cz, 3) * SHUT.length | 0], H = F0 + fl * FH;
    B.box(w, H, dd, col, cx, H / 2, cz);
    B.box(w + .08, F0 - .3, dd + .08, shade(col, hotel ? .94 : .86), cx, (F0 - .3) / 2, cz, 0, false);
    B.box(w + .28, .28, dd + .28, shade(col, hotel ? .9 : 1.08), cx, F0 - .1, cz, 0, false);
    B.box(w + .5, .45, dd + .5, shade(col, .8), cx, H + .2, cz, 0, !lod);
    if (hotel) for (let k = 1; k < fl; k++) B.box(w + .16, .16, dd + .16, shade(col, .9), cx, F0 + k * FH, cz, 0, false);
    const fs = faces(x0, x1, z0, z1), open = f => [-f.L / 4, f.L / 4].some(u => !isBld(outside(f, u)));
    const bal = !hotel && h1 > .45, bougain = !hotel && !lod && hp(cx, cz, 41) < .16, laundry = !hotel && !lod && hp(cx, cz, 42) < .14;
    for (const f of fs) {
      if (!open(f)) continue;
      const n = Math.max(1, Math.floor((f.L - .6) / (hotel ? 3.1 : 3.4))), step = f.L / n, shopSide = !hotel && ['calle', 'plaza', 'borde', 'pieza'].includes(outside(f, 0));
      const at = (u, out = 0) => [f.cx + f.tx * u + f.nx * out, f.cz + f.tz * u + f.nz * out];
      if (hotel) {   // soportales en la planta baja y balcones corridos en cada planta
        for (let k = 0; k <= n; k++) { const [x, z] = at(-f.L / 2 + k * step, .35); B.box(.7, F0 - .4, .7, STONE, x, (F0 - .4) / 2, z); }
        for (let k = 0; k < n; k++) { const [x, z] = at(-f.L / 2 + (k + .5) * step); B.box(step - 1.2, 2.9, .16, GLASS, x, 1.75, z, f.ry, false); }
        for (let k = 0; k < fl; k++) {
          const y = F0 + k * FH, [x, z] = at(0, .55), [rx, rz] = at(0, 1.08);
          B.box(f.L - .4, .2, 1.1, STONE, x, y + .1, z, f.ry, !lod);
          if (!lod) { B.box(f.L - .4, .82, .05, IRON, rx, y + .6, rz, f.ry, false); B.box(f.L - .4, .09, .16, 0xf4f0e8, rx, y + 1.02, rz, f.ry, false); }
          for (let q = 0; q < n; q++) { const [wx, wz] = at(-f.L / 2 + (q + .5) * step); (lod ? hwinLo : hwin).put(wx, y + 1.45, wz, f.ry); }
        }
        if (f.nz > 0 && !lod) { const [x, z] = at(0, .3); B.lamp(Math.min(9, f.L * .5), 1.2, .24, 0xffe8a8, x, H - 1, z, f.ry); B.box(Math.min(9, f.L * .5) + .4, 1.5, .2, 0x2a2c34, x, H - 1, z - f.nz * .02, f.ry, false); }
        continue;
      }
      for (let k = 0; k < n; k++) {
        const u = -f.L / 2 + (k + .5) * step, [x, z] = at(u), r = hp(x, z, 7);
        // planta baja: tienda con toldo, puerta o ventana
        if (lod) B.box(Math.min(2.4, step - .8), 2.6, .14, GLASS, x, 1.7, z, f.ry, false);
        else if (shopSide && r < .62) {
          B.box(Math.min(2.6, step - .8), 2.7, .16, 0x34404c, x, 1.65, z, f.ry, false); B.box(Math.min(2.9, step - .5), .24, .24, shade(col, .7), x, 3.12, z, f.ry, false);
          if (r < .45) {
            const [a, b] = AWN[hp(x, z, 8) * AWN.length | 0], aw = Math.min(2.9, step - .5), [ax, az] = at(u, .74), [vx, vz] = at(u, 1.42);
            B.box(aw, .08, 1.55, a, ax, 3.55, az, f.ry, true, .42);
            for (const o of [-.375, .375]) { const [sx, sz] = [ax + f.tx * o * aw * .5, az + f.tz * o * aw * .5]; B.box(aw * .2, .1, 1.55, b, sx, 3.55, sz, f.ry, false, .42); }
            B.box(aw, .3, .05, a, vx, 3.08, vz, f.ry, false);
            if (outside(f, u, 4) === 'calle' && r < .3) { const [tx, tz] = at(u, 2.6); tablePF.put(tx, .16, tz, f.ry); }
          }
        } else if (r < .8) { B.box(1.3, 2.6, .16, 0x6a4028, x, 1.3, z, f.ry, false); B.box(1.7, .22, .24, STONE, x, 2.72, z, f.ry, false); B.box(1, .9, .1, GLASS, x, 3.45, z, f.ry, false); }
        else win[sc].closed.put(x, 2.2, z, f.ry);
        // plantas: contraventanas, alguna jardinera, balcón en la primera
        for (let q = 0; q < fl; q++) {
          const y = F0 + q * FH + FH * .55, m = hp(x, z + q, 9);
          const mode = lod ? 'lo' : (q === 0 && bal) ? 'balc' : m < .2 ? 'closed' : m < .36 ? 'flower' : 'open';
          win[sc][mode].put(x, mode === 'balc' ? y + .25 : y, z, f.ry);
        }
      }
      if (laundry && f.L > 7) { const y = F0 + FH * 1.2, [x, z] = at(0, .55); B.box(f.L * .55, .03, .03, 0xd8d8d8, x, y, z, f.ry, false); for (let k = 0; k < 5; k++) { const [cx2, cz2] = at(-f.L * .22 + k * f.L * .11, .55); B.box(.5, .7 - (k % 2) * .2, .05, pick([0xf4f4f0, 0xd83a4a, 0x3a7ad8, 0xf2c230, 0xf088b0]), cx2, y - .4, cz2, f.ry, false); } }
      if (bougain) { const [x, z] = at(f.L / 2 - .9, .35); for (let k = 0; k < 7; k++) B.box(rnd(.7, 1.3), rnd(.7, 1.2), .5, k % 3 ? 0xd8408a : 0x4a8a3e, x + f.tx * rnd(-.7, .4), 1 + k * (F0 + FH) / 7, z + f.tz * rnd(-.7, .4), f.ry, false); }
    }
    let top;
    if (hotel) top = mansard(cx, cz, w, dd, H + .45, f => open(faces(x0, x1, z0, z1).find(g => g.nx === f.nx && g.nz === f.nz)), h1 > .55 || (w > 12 && h2 < .4) ? [x1 - 3, z1 - 3] : null);
    else if (h2 < .3 || lod && h2 < .5) top = terrace(cx, cz, w, dd, H + .4, col, lod);
    else top = tileRoof(cx, cz, w, dd, H + .4, col, lod);
    if (hotel && !lod) for (const s of [-1, 1]) { const x = cx + s * (w / 2 - 1.5), z = z1 - 1; B.box(.12, 5, .12, 0xe8e8e8, x, top + 2.5, z, 0, false); FG.add(x, top + 4.3, z, Math.PI / 2, pick([0xd83a4a, 0x2a5ad8, 0xf4f4f0, 0xf2c230])); }
    if (d < 70) SO.add(cx, cz, w, dd, H);
    return top;
  }
  function villa(x0, x1, z0, z1, d) {
    const w = x1 - x0, dd = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, big = w > 12, lod = d > 130;
    B.box(w - .3, .12, dd - .3, 0x86b860, cx, .06, cz, 0, false);
    const fs = faces(x0, x1, z0, z1), front = fs.find(f => outside(f, 0, 2) === 'calle') || fs[0];
    for (const f of fs) {   // tapia con cancela hacia la calle y buganvilla encima
      const c = [f.cx - f.nx * .3, f.cz - f.nz * .3], len = f.L - .4;
      if (f === front) { for (const s of [-1, 1]) { const u = s * (len / 4 + .9); B.box(len / 2 - 1.8, 1, .4, 0xf0e4cc, c[0] + f.tx * u, .5, c[1] + f.tz * u, f.ry); } B.box(3, .9, .1, IRON, c[0], .7, c[1], f.ry, false); }
      else B.box(len, 1, .4, 0xf0e4cc, c[0], .5, c[1], f.ry);
      if (!lod && hp(f.cx, f.cz, 51) < .5) for (let k = 0; k < 4; k++) { const u = (hp(f.cx, f.cz, 52 + k) - .5) * (len - 2); B.box(rnd(1, 1.8), .6, .7, k % 2 ? 0xd8408a : 0xe868a8, c[0] + f.tx * u, 1.2, c[1] + f.tz * u, f.ry, false); }
    }
    const hw = big ? 9 : 5.6, hd = big ? 7.5 : 5.2, hx = cx - front.nx * (big ? 2.2 : .6), hz = cz - front.nz * (big ? 2.2 : .6), col = [0xf8f4ec, 0xf4e4c4, 0xf2d4b8, 0xf0e8d8][hp(cx, cz, 53) * 4 | 0], sc = SHUT[hp(cx, cz, 54) * 4 | 0];
    const H = big ? 6.6 : 3.4;
    B.box(hw, H, hd, col, hx, H / 2, hz); B.box(hw + .3, .3, hd + .3, shade(col, .85), hx, H + .1, hz, 0, false);
    for (const f of faces(hx - hw / 2, hx + hw / 2, hz - hd / 2, hz + hd / 2)) {
      const n = Math.max(1, Math.floor(f.L / 3));
      for (let k = 0; k < n; k++) { const u = -f.L / 2 + (k + .5) * f.L / n, x = f.cx + f.tx * u, z = f.cz + f.tz * u; for (let q = 0; q < (big ? 2 : 1); q++) win[sc][lod ? 'lo' : hp(x, z, q) < .3 ? 'flower' : 'open'].put(x, 1.7 + q * 3.2, z, f.ry); }
    }
    for (let k = 0; k < 3; k++) B.box(hw + 1 - k * hw * .3, .5, hd + 1 - k * hd * .3, k % 2 ? TILE2 : TILE, hx, H + .45 + k * .5, hz, 0, k === 0);
    if (big && !lod) {   // piscina con tumbonas
      const px = cx + front.nx * 4.3 + front.tx * 2.5, pz = cz + front.nz * 4.3 + front.tz * 2.5, al = front.nx !== 0;
      B.box(al ? 3.2 : 5.4, .22, al ? 5.4 : 3.2, 0xf4f4ee, px, .11, pz, 0, false); B.box(al ? 2.6 : 4.8, .24, al ? 4.8 : 2.6, 0x4ec8e6, px, .13, pz, 0, false);
      for (const s of [-1, 1]) B.box(al ? .7 : 1.8, .3, al ? 1.8 : .7, 0xf4f4f0, px - front.nx * 3 + (al ? 0 : s * 1.2), .3, pz - front.nz * 3 + (al ? s * 1.2 : 0), 0, false);
    }
    const tr = [[x0 + 1.6, z0 + 1.6], [x1 - 1.6, z1 - 1.6], [x0 + 1.6, z1 - 1.6], [x1 - 1.6, z0 + 1.6]];
    tr.forEach(([x, z], k) => { const r = hp(x, z, 55); if (k > (big ? 3 : 1)) return; (r < .45 ? cypresses[r * 4 | 0 & 1] : r < .7 ? olivePF : r < .85 ? pines[0] : bushes[k % 4]).put(x, .12, z, r * TAU, big ? rnd(.8, 1) : rnd(.6, .8)); });
    if (big && hp(cx, cz, 56) < .6) carHatch.put(cx + front.nx * 5.6 - front.tx * 4.5, .1, cz + front.nz * 5.6 - front.tz * 4.5, front.ry, 1, pick(CARS));
    if (d < 70) { SO.add(hx, hz, hw, hd, H); }
  }

  // ================= celdas =================
  let carousel = 0;
  const plaza = (x0, x1, z0, z1, center) => {
    const w = x1 - x0, dd = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    B.box(w, .1, dd, 0xe8dcc6, cx, .05, cz, 0, false);
    for (let a = 0; a < w / 4; a++) for (let b = 0; b < dd / 4; b++) if ((a + b) % 2) B.box(3.9, .02, 3.9, 0xdccfb4, x0 + a * 4 + 2, .11, z0 + b * 4 + 2, 0, false);
    if (w < 15) return;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = cx + sx * 5, z = cz + sz * 5; planes[hp(x, z) * 2 | 0].put(x, .1, z, hp(x, z, 1) * TAU, rnd(.85, 1.05)); B.box(1.6, .04, 1.6, 0x8a7a62, x, .12, z, 0, false); nearSolid(x, z, .9, .9, 7); }
    if (center && carousel++ === 0) carouselAt(cx, cz);
    else if (center) fountain(cx, cz, 2.8);
    else { for (const s of [-1, 1]) benchPF.put(cx + s * 3, .1, cz, s > 0 ? -Math.PI / 2 : Math.PI / 2); for (let k = 0; k < 2; k++) { const x = cx + (k ? 3 : -3), z = cz + (k ? -5.5 : 5.5); parasolPF.put(x, .1, z, 0, 1, pick(AWN)[0]); tablePF.put(x, .1, z, k); } }
    for (let k = 0; k < 2; k++) PE.add(cx + rnd(-5, 5), .1, cz + rnd(-5, 5), 0, { walk: { ax: cx - 6, az: cz + rnd(-6, 6), bx: cx + 6, bz: cz + rnd(-6, 6), v: rnd(.9, 1.3) } });
  };
  const park = (x0, x1, z0, z1) => {
    const w = x1 - x0, dd = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    B.box(w - .2, .1, dd - .2, 0x7ab456, cx, .05, cz, 0, false); B.box(w, .12, 2.2, 0xe0d0aa, cx, .06, cz, 0, false); B.box(2.2, .12, dd, 0xe0d0aa, cx, .06, cz, 0, false);
    if (w < 15) { olivePF.put(cx + 2, .1, cz + 2, 0, .8); return; }
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = cx + sx * 4.6, z = cz + sz * 4.6, r = hp(x, z, 61);
      (r < .5 ? pines[r * 4 | 0 & 1] : r < .8 ? olivePF : cypresses[0]).put(x, .1, z, r * TAU, rnd(.85, 1.1));
      for (let k = 0; k < 3; k++) B.box(2.4, .45, .5, 0x9a7ad8, cx + sx * 6.4, .3, cz + sz * (2.2 + k * 1.2), 0, false);   // lavanda
      nearSolid(x, z, .9, .9, 8);
    }
    benchPF.put(cx + 2, .1, cz - 1.6, 0); benchPF.put(cx - 2, .1, cz + 1.6, Math.PI);
  };
  function fountain(x, z, r) {
    const oct = (s, h, y, c, hull = false) => { for (let k = 0; k < 4; k++) B.box(s, h, s * .414, c, x, y, z, k * Math.PI / 4, hull && !k); };
    oct(r * 2 + .8, .7, .35, STONE, true); oct(r * 2, .72, .38, 0x6ac8e8); B.box(.9, 2.2, .9, STONE, x, 1.1, z); oct(2.4, .4, 2.3, STONE); oct(2, .42, 2.32, 0x6ac8e8); B.box(.5, 1.2, .5, STONE, x, 3, z); B.box(.3, 1.4, .3, 0xd8f4ff, x, 4.2, z, 0, false);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; B.box(.16, 1.2, .16, 0xd8f4ff, x + Math.cos(a) * .9, 1.4, z + Math.sin(a) * .9, 0, false, Math.cos(a) * .5, -Math.sin(a) * .5); }
    nearSolid(x, z, r * 2 + .8, r * 2 + .8, .9);
  }
  function carouselAt(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g); const C = new Bat();
    for (let k = 0; k < 4; k++) C.box(9, .5, 9 * .414, 0xd8c8a8, 0, .25, 0, k * Math.PI / 4, !k);
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * TAU, px = Math.cos(a) * 3.3, pz = Math.sin(a) * 3.3, c = [0xf4f4f0, 0xd83a4a, 0xf2c230, 0x3a7ad8][k % 4];
      C.box(.12, 3.4, .12, 0xe8c050, px, 2.1, pz, 0, false); C.box(.5, .6, 1.4, c, px, 1.5, pz, -a); C.box(.4, .6, .4, c, px + Math.cos(a + Math.PI / 2) * .6, 2, pz + Math.sin(a + Math.PI / 2) * .6, -a, false);
    }
    C.box(1.6, 3.8, 1.6, 0xe8c050, 0, 2.2, 0);
    for (let k = 0; k < 8; k++) C.box(4.6, .3, 1.9, k % 2 ? 0xd83a4a : 0xf4f4f0, Math.cos(k / 8 * TAU) * 2.2, 4.5, Math.sin(k / 8 * TAU) * 2.2, -k / 8 * TAU + Math.PI / 2, true, -.35);
    C.box(1.4, 1, 1.4, 0xd83a4a, 0, 5.4, 0); C.box(.3, 1.2, .3, 0xe8c050, 0, 6.4, 0, 0, false);
    for (let k = 0; k < 16; k++) C.lamp(.2, .2, .2, 0xffe6a0, Math.cos(k / 16 * TAU) * 4.1, 3.85, Math.sin(k / 16 * TAU) * 4.1);
    C.addTo(g, M); anim(t => { g.rotation.y = t * .5; });
    nearSolid(x, z, 9, 9, 6);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; PE.add(x + Math.cos(a) * 6.2, .1, z + Math.sin(a) * 6.2, Math.atan2(-Math.cos(a), -Math.sin(a))); }
  }
  for (let i = 0; i < NC; i++) for (let j = 0; j < NC; j++) {
    const c = cell[i][j], x0 = G0 + i * CS, z0 = G0 + j * CS;
    const one = (t, a0, a1, b0, b1, d, center) => {
      if (t === 'calle') streetCell(i, j, a0, a1, b0, b1);
      else if (t === 'plaza') plaza(a0, a1, b0, b1, center);
      else if (t === 'parque') park(a0, a1, b0, b1);
      else if (t === 'libre') B.box(a1 - a0, .06, b1 - b0, 0x9ac070, (a0 + a1) / 2, .03, (b0 + b1) / 2, 0, false);
      else if (t === 'villa') villa(a0, a1, b0, b1, d);
      else if (t === 'bld') {
        const kind = zoneOf(a0, a1, b0, b1), w = a1 - a0, r = hp(a0 + 3, b0 + 7, 71);
        if (w < 15 || r < .3) building(a0, a1, b0, b1, kind, d);
        else if (r < .66) { const s = a0 + 8 + Math.round((hp(a0, b0, 72) - .5) * 4); building(a0, s, b0, b1, kind, d); building(s, a1, b0, b1, kind, d); }
        else { const s = b0 + 8 + Math.round((hp(a0, b0, 73) - .5) * 4); building(a0, a1, b0, s, kind, d); building(a0, a1, s, b1, kind, d); }
      }
    };
    if (c.t === 'mix') c.sub.forEach((t, k) => { const a0 = x0 + (k & 1) * 8, b0 = z0 + (k >> 1) * 8; one(t, a0, a0 + 8, b0, b0 + 8, distRect(a0, a0 + 8, b0, b0 + 8), false); });
    else one(c.t, x0, x0 + CS, z0, z0 + CS, c.d, (i % 4 === 0) && (j % 3 === 0));
  }

  // ================= piezas grandes =================
  {   // CASINO: palacio con cúpula de cobre y torres, jardines con fuente y palmeras hacia el mar
    const [px0, px1, pz0, pz1] = PARCELS.casino, cx = (px0 + px1) / 2, CR = 0xf2e6cc, CU = 0x6aa890;
    B.box(px1 - px0, .1, pz1 - pz0, 0xe8dcc6, cx, .05, (pz0 + pz1) / 2, 0, false);
    const bx0 = -96, bx1 = -48, bz0 = 66, bz1 = 92, H = 14;
    B.box(bx1 - bx0, H, bz1 - bz0, CR, cx, H / 2, (bz0 + bz1) / 2); B.box(bx1 - bx0 + .6, .6, bz1 - bz0 + .6, STONE, cx, H + .3, (bz0 + bz1) / 2); B.box(bx1 - bx0 + .2, 1.2, bz1 - bz0 + .2, shade(CR, .9), cx, .6, (bz0 + bz1) / 2, 0, false);
    for (let x = bx0 + 1; x <= bx1 - 1; x += 1.2) B.box(.22, .8, .22, STONE, x, H + 1, bz1 - .2, 0, false);
    B.box(bx1 - bx0, .2, .3, STONE, cx, H + 1.45, bz1 - .2, 0, false);
    for (let k = 0; k < 10; k++) { const x = bx0 + 2.4 + k * 4.8; for (const y of [3.4, 9.6]) if (Math.abs(x - cx) > 6) arch.put(x, y, bz1, 0); }
    for (let k = 0; k < 5; k++) for (const y of [3.4, 9.6]) for (const s of [-1, 1]) arch.put(s > 0 ? bx1 : bx0, y, bz0 + 3 + k * 5, s * Math.PI / 2);
    // pabellón central con pórtico y frontón; cúpula grande
    B.box(14, 18, 6, CR, cx, 9, bz1 + 2); for (let k = 0; k < 6; k++) B.box(.9, 10, .9, STONE, cx - 6.25 + k * 2.5, 5, bz1 + 5.4);
    B.box(15, .9, 2.6, STONE, cx, 10.45, bz1 + 4.4); for (let k = 0; k < 3; k++) B.box(12 - k * 4, 1, 1, shade(CR, 1.02 - k * .03), cx, 11.4 + k, bz1 + 5, 0, k === 0);
    for (let k = 0; k < 3; k++) arch.put(cx - 4 + k * 4, 3.4, bz1 + 5.05, 0); arch.put(cx, 14, bz1 + 5.05, 0);
    const oct = (x, z, s, h, y, c, hull = true) => { for (let k = 0; k < 4; k++) B.box(s, h, s * .414, c, x, y, z, k * Math.PI / 4, hull && !k); };
    oct(cx, (bz0 + bz1) / 2, 12, 3, H + 1.5, CR); for (let k = 0; k < 8; k++) arch.put(cx + Math.sin(k / 8 * TAU) * 6, H + 1.8, (bz0 + bz1) / 2 + Math.cos(k / 8 * TAU) * 6, k / 8 * TAU);
    oct(cx, (bz0 + bz1) / 2, 11, 2, H + 4, CU); oct(cx, (bz0 + bz1) / 2, 9, 2, H + 6, shade(CU, 1.08)); oct(cx, (bz0 + bz1) / 2, 6.4, 1.6, H + 7.8, shade(CU, 1.15)); oct(cx, (bz0 + bz1) / 2, 3, 2.2, H + 9.7, CR); oct(cx, (bz0 + bz1) / 2, 2.4, 1, H + 11.3, CU);
    B.box(.3, 3, .3, 0xd8b040, cx, H + 13.3, (bz0 + bz1) / 2, 0, false);
    for (const tx of [bx0 + 3, bx1 - 3]) { const tz = bz1 - 3; B.box(7, H + 6, 7, CR, tx, (H + 6) / 2, tz); B.box(7.6, .6, 7.6, STONE, tx, H + 6.3, tz); for (const y of [3.4, 9.6, 16]) for (const [nx, nz, ry] of [[0, 1, 0], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) arch.put(tx + nx * 3.5, y, tz + nz * 3.5, ry); oct(tx, tz, 6, 2.2, H + 7.6, CU); oct(tx, tz, 4.4, 1.8, H + 9.6, shade(CU, 1.1)); oct(tx, tz, 2.4, 1.6, H + 11.3, shade(CU, 1.18)); B.box(.24, 2.4, .24, 0xd8b040, tx, H + 13.3, tz, 0, false); FG.add(tx, H + 14, tz, Math.PI / 2, 0xd83a4a, 2.6, 1.6); }
    SO.add(cx, (bz0 + bz1) / 2, bx1 - bx0, bz1 - bz0, H); SO.add(cx, bz1 + 3, 15, 6, 12);
    // jardines: cuatro parterres con bordes de flores, fuente grande en el eje y palmeras en fila
    const gz0 = bz1 + 7, gz1 = pz1 - 1, gzc = (gz0 + gz1) / 2;
    B.box(10, .12, gz1 - gz0, 0xe4d6b8, cx, .08, gzc, 0, false);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = cx + sx * 13.5, z = gzc + sz * 8, w = 15, d2 = (gz1 - gz0) / 2 - 3;
      B.box(w, .22, d2, 0x6aac4a, x, .11, z); B.box(w - 2, .26, d2 - 2, 0x78bc56, x, .13, z, 0, false);
      for (let k = 0; k < 2; k++) B.box(w - 3, .3, .7, k ? 0xf2c230 : 0xe0304a, x, .2, z + (k ? 1 : -1) * (d2 / 2 - 1.6), 0, false);
      B.box(2, 1.6, 2, 0x3f7a3a, x, 1, z); B.box(1.4, 1, 1.4, 0x4f8a44, x, 2.2, z, 0, false);   // seto recortado
    }
    fountain(cx, gzc, 4.2);
    for (let z = gz0 + 2; z < gz1; z += 7) for (const s of [-1, 1]) { palms[(z | 0) % 3].put(cx + s * 6.5, .1, z, hp(s, z) * TAU, 1, rnd(.94, 1.04)); nearSolid(cx + s * 6.5, z, .8, .8, 10); }
    for (let k = 0; k < 4; k++) [carSedan, carHatch][k % 2].put(cx - 22 + k * 3.2, .1, bz1 + 9, 0, 1.05, [0x2a2a30, 0xd8c060, 0x8a2a3a, 0xf4f4f0][k]);
    for (let k = 0; k < 10; k++) PE.add(cx + rnd(-4, 4), .1, gz0 + rnd(0, 30), 0, { walk: { ax: cx + rnd(-4, 4), az: gz0 + 1, bx: cx + rnd(-4, 4), bz: gz1 - 1, v: rnd(.8, 1.2) } });
    for (const s of [-1, 1]) lamp2PF.put(cx + s * 4.6, .1, gz1 - 2, Math.PI / 2);
  }
  {   // IGLESIA: nave de piedra ocre con frontón, campanario con jaula de hierro y mercado en la plaza
    const [px0, px1, pz0, pz1] = PARCELS.iglesia, OC = 0xe8c890;
    plaza(px0, px1, pz0, pz1, false);
    const nx0 = -22, nx1 = -6, nz0 = 20, nz1 = 42, H = 12;
    B.box(nx1 - nx0, H, nz1 - nz0, OC, (nx0 + nx1) / 2, H / 2, (nz0 + nz1) / 2); B.box(nx1 - nx0 + .4, 1.4, nz1 - nz0 + .4, shade(OC, .86), (nx0 + nx1) / 2, .7, (nz0 + nz1) / 2, 0, false);
    tileRoof((nx0 + nx1) / 2, (nz0 + nz1) / 2, nx1 - nx0, nz1 - nz0, H, OC, false);
    for (let k = 0; k < 4; k++) B.box(nx1 - nx0 - k * 3.6, 1.6, .9, shade(OC, 1.04), (nx0 + nx1) / 2, H + .8 + k * 1.6, nz1 + .2, 0, k === 0);   // frontón escalonado
    B.box(3.6, 5, .5, 0x6a4028, (nx0 + nx1) / 2, 2.5, nz1 + .1, 0, false); B.box(4.6, .5, .7, STONE, (nx0 + nx1) / 2, 5.2, nz1 + .2, 0, false);
    for (let k = 0; k < 4; k++) B.box(2.4, .5, .3, k % 2 ? 0x3a7ad8 : 0xd83a4a, (nx0 + nx1) / 2, 7.6 + Math.sin(k / 4 * TAU) * .9, nz1 + .2, k / 4 * Math.PI, false);   // rosetón
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) arch.put(s > 0 ? nx1 : nx0, 6, nz0 + 3 + k * 5, s * Math.PI / 2);
    const tx = -1, tz = 25, TH = 30;
    B.box(6, TH, 6, shade(OC, .96), tx, TH / 2, tz); for (let k = 1; k < 4; k++) B.box(6.4, .5, 6.4, STONE, tx, k * TH / 4, tz, 0, false);
    for (const [nx, nz, ry] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) { B.box(2, 3.6, .2, 0x2a2a30, tx + nx * 3, TH - 3, tz + nz * 3, ry, false); B.box(1.2, 1.2, .2, 0xf4f0e4, tx + nx * 3, TH - 9, tz + nz * 3, ry, false); }
    B.box(7, .7, 7, STONE, tx, TH + .35, tz);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(.12, 4.4, .12, IRON, tx + sx * 2.6, TH + 2.9, tz + sz * 2.6, 0, false);
    for (const s of [-1, 1]) { B.box(5.4, .1, .1, IRON, tx, TH + 5, tz + s * 2.6, 0, false); B.box(.1, .1, 5.4, IRON, tx + s * 2.6, TH + 5, tz, 0, false); B.box(.12, 2.4, .12, IRON, tx + s * 1.3, TH + 6, tz + s * 1.3, 0, false, s * .5, -s * .5); }
    B.box(1.6, 1.4, 1.6, 0xb8902a, tx, TH + 2.6, tz); B.box(.1, 2.2, .1, IRON, tx, TH + 7.6, tz, 0, false); B.box(1, .1, .1, IRON, tx, TH + 7.9, tz, 0, false);
    SO.add((nx0 + nx1) / 2, (nz0 + nz1) / 2, nx1 - nx0, nz1 - nz0, H); SO.add(tx, tz, 6, 6, TH);
    for (let k = 0; k < 5; k++) { const x = -26 + k * 9, z = 54; stallPF.put(x, .1, z, 0); B.box(3.4, .12, 2.2, k % 2 ? 0xd83a4a : 0x2a7ab8, x, 2.62, z, 0, false, .18); PE.add(x, .1, z - 2.2, 0); PE.add(x + rnd(-1, 1), .1, z + 2, Math.PI); }
  }
  {   // NORIA del puerto: aro con radios, luces y góndolas que no se inclinan
    const [px0, px1, pz0, pz1] = PARCELS.noria, X = 238, Z = 104, Y = 23, Rr = 18;
    plaza(px0, px1, pz0, pz1, false);
    B.box(16, .8, 30, STONE, X, .4, Z); B.box(3, 3.2, 4, 0xf4f4f0, X + 6, 1.6, Z - 12); B.box(3.4, .4, 4.4, 0xd83a4a, X + 6, 3.4, Z - 12, 0, false);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const fx = X + sx * 3.4, fz = Z + sz * 11, L = Math.hypot(Y, 11), th = Math.atan2(-sz * 11, Y); B.box(.9, L, .9, 0xf0f0f0, (fx + X + sx * 1.6) / 2, Y / 2, (fz + Z) / 2, 0, true, th); SO.add(fx, fz, 1.4, 1.4, 4); }
    B.box(5, 1.8, 1.8, 0xd8d8d8, X, Y, Z);
    const g = new THREE.Group(); g.position.set(X, Y, Z); root.add(g); const W = new Bat(), NS = 28;
    for (const sx of [-1.3, 1.3]) for (let k = 0; k < NS; k++) {
      const a = k / NS * TAU, seg = 2 * Rr * Math.sin(Math.PI / NS) + .2;
      W.box(.4, .45, seg, 0xf4f4f0, sx, Rr * Math.sin(a), Rr * Math.cos(a), 0, k % 2 === 0, -(a + Math.PI / 2));
      if (k % 2 === 0) W.box(.3, .3, Rr - 1, 0xd8d8d8, sx, Math.sin(a) * Rr / 2, Math.cos(a) * Rr / 2, 0, false, -a);
      W.lamp(.3, .3, .3, k % 2 ? 0xff7aa8 : 0xffe6a0, sx * 1.1, (Rr + .3) * Math.sin(a), (Rr + .3) * Math.cos(a));
    }
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; W.box(2.8, .2, .2, 0xd8d8d8, 0, Rr * Math.sin(a), Rr * Math.cos(a), 0, false); }
    W.addTo(g, M);
    const GN = 16, gb = new Bat(); gb.box(1.8, 1.6, 1.6, 0xffffff, 0, -1.6, 0); gb.box(1.9, .9, 1.7, GLASS, 0, -1.4, 0, 0, false); gb.box(2.1, .3, 1.9, 0xffffff, 0, -.6, 0); gb.box(.12, .9, .12, 0xd8d8d8, 0, -.25, 0, 0, false);
    const gm = new THREE.InstancedMesh(Bat.geo(gb.b), M.toon, GN), gh = new THREE.InstancedMesh(Bat.geo(gb.h, false), M.hull, GN); gm.frustumCulled = gh.frustumCulled = false; root.add(gm, gh);
    const GC = [0xd83a4a, 0xf2c230, 0x3a7ad8, 0x5ad06a, 0xf088b0, 0xff8a30, 0x40c0c8, 0xf4f4f0], o = new THREE.Object3D(), cc = new THREE.Color();
    for (let k = 0; k < GN; k++) gm.setColorAt(k, cc.setHex(GC[k % GC.length]));
    anim(t => {
      const a0 = t * .12; g.rotation.x = -a0;
      for (let k = 0; k < GN; k++) { const a = k / GN * TAU + a0; o.position.set(X, Y + Rr * Math.sin(a), Z + Rr * Math.cos(a)); o.rotation.set(0, 0, Math.sin(t * 1.3 + k) * .04); o.updateMatrix(); gm.setMatrixAt(k, o.matrix); gh.setMatrixAt(k, o.matrix); }
      gm.instanceMatrix.needsUpdate = gh.instanceMatrix.needsUpdate = true;
    });
    for (let k = 0; k < 14; k++) PE.add(X - 10 + rnd(-2, 2), .8, Z + rnd(-12, 12), Math.PI / 2, { walk: k % 2 ? { ax: X - 12, az: Z - 13, bx: X - 12, bz: Z + 13, v: rnd(.7, 1.1) } : null });
    for (let k = 0; k < 6; k++) { const x = px0 + 4 + k * 12; if (x < px1 - 2) { palms[k % 3].put(x, .1, pz1 - 3, k); palms[(k + 1) % 3].put(x, .1, pz0 + 3, k + 1); } }
  }
  {   // plaza de la tribuna: puestos de comida, banderas y árboles detrás de las gradas
    const [px0, px1, pz0, pz1] = PARCELS.tribuna;
    B.box(px1 - px0, .1, pz1 - pz0, 0xe8dcc6, (px0 + px1) / 2, .05, (pz0 + pz1) / 2, 0, false);
    for (let k = 0; k < 4; k++) { const z = pz0 + 6 + k * 15, x = px1 - 4; stallPF.put(x, .1, z, -Math.PI / 2); B.box(3.4, .12, 2.2, AWN[k][0], x, 2.62, z, -Math.PI / 2, false, .18); PE.add(x - 2.4, .1, z, -Math.PI / 2); PE.add(x - 3, .1, z + 1, -Math.PI / 2); }
    for (let k = 0; k < 6; k++) { const z = pz0 + 3 + k * 12.5, x = px1 - .8; B.box(.14, 8, .14, 0xe8e8e8, x, 4, z, 0, false); FG.add(x, 7.2, z, 0, AWN[k % 5][0], 1.6, 2.4); }
    for (let z = pz0 + 2; z < pz1; z += 8) planes[(z | 0) & 1].put(px1 + .5, .1, z, z);
    for (let k = 0; k < 16; k++) PE.add(rnd(px0 + 13, px1 - 6), .1, rnd(pz0 + 2, pz1 - 2), rnd(0, TAU), { walk: next() < .5 ? { ax: px1 - 7, az: pz0 + 2, bx: px1 - 7, bz: pz1 - 2, v: rnd(.8, 1.2) } : null });
  }

  // ================= paseo marítimo, puerto deportivo, espigón y faro =================
  {
    B.box(544, .08, 6, 0xeee4d0, 0, .04, 164.4, 0, false);
    for (let x = -268; x < 272; x += 4) B.box(1.9, .02, 5.8, 0xe0d2b8, x, .09, 164.4, 0, false);
    for (let x = -230; x < 240; x += 16) if (x < -125 || (x > -60 && x < 30) || x > 100) { palms[(x / 16 | 0) & 1 ? 1 : 2].put(x, .08, 164.5, hp(x, 1) * TAU, 1, rnd(.94, 1.04)); SO.add(x, 164.5, .8, .8, 9); }
    for (let x = -222; x < 240; x += 16) if (x < -118 || (x > -60 && x < 30) || x > 100) { lamp2PF.put(x, .08, 166.4, 0); SO.add(x, 166.4, .4, .4, 5.6); }
    for (let x = -238; x < 240; x += 2.2) if ((x < -116 || (x > -64 && x < 36) || x > 102) && hp(x, 7) < .5) { chairPF.put(x, .08, 166.6, Math.PI + rnd(-.3, .3)); if (hp(x, 8) < .25) PE.add(x, .2, 166.4, Math.PI, { s: .85 }); }
    for (let k = 0; k < 46; k++) { const x0 = rnd(-250, 240); PE.add(x0, .08, 162.6 + rnd(0, 1.6), 0, { walk: { ax: x0, az: 162.6 + rnd(0, 1.4), bx: x0 + rnd(20, 70) * (next() < .5 ? -1 : 1), bz: 162.6 + rnd(0, 1.4), v: rnd(.8, 1.4) } }); }
    for (const x of [-170, 60, 150]) { B.box(2.6, 2.4, 2, 0xf4f4f0, x, 1.2, 163.2); B.box(3.2, .3, 2.6, 0xf088b0, x, 2.6, 163.2, 0, true, .2); B.box(.5, .9, .5, 0xf2d0a0, x + .6, 3.2, 163.2, 0, false); }
    // puerto deportivo: pantalanes de madera y barcos amarrados (bosque de mástiles)
    const DK = 0xb08a5a;
    for (const z of [174, 198]) B.box(110, .5, 2.4, DK, 121, .25, z);
    for (let x = 70; x <= 172; x += 8.5) for (const z0 of [175.2, 199.2]) { B.box(1.4, .45, 14, DK, x, .22, z0 + 7); SO.add(x, z0 + 7, 1.4, 14, .5); }
    for (let x = 74.25; x < 172; x += 8.5) for (const z0 of [176, 200]) {
      const r = hp(x, z0, 81), y = .0, c = pick([0xf4f4f0, 0xf4f4f0, 0x1f3f8a, 0xd83a4a, 0x2a2a36]);
      if (r < .65) { B.box(2.6, 1.1, 8.6, c, x, .4, z0 + 6.2); B.box(2.2, .14, 8.2, 0xc8945a, x, 1.02, z0 + 6.2, 0, false); B.box(1.8, .8, 2.6, 0xf4f4f0, x, 1.4, z0 + 5.4); B.box(.2, 12 + r * 4, .2, 0xe8e8e0, x, 7 + r * 2, z0 + 6.6, 0, false); B.box(.12, .12, 4.4, 0xc8c8c0, x, 2.4, z0 + 4.6, 0, false); if (r < .2) B.box(.1, 7, 3, 0xf8f8f4, x, 6.4, z0 + 8.4, 0, false); }
      else { B.box(2.8, 1.3, 9.4, c, x, .5, z0 + 6.4); B.box(2.4, 1.2, 4, 0xf4f4f0, x, 1.7, z0 + 5.6); B.box(2.5, .55, 3.4, GLASS, x, 1.9, z0 + 6.6, 0, false); B.box(2.2, .2, 1.4, 0x8a6a4a, x, 1.18, z0 + 1.2, 0, false); }
      SO.add(x, z0 + 6.3, 2.8, 9.4, 1.6);
    }
    // espigón de escollera con paseo y el faro blanco y rojo al final
    B.box(160, 2.8, 6, 0x8a867c, 180, 1.4, 236); B.box(160, .5, 4, 0xd8d0c0, 180, 3.05, 236);
    for (let x = 102; x < 258; x += 2.6) for (const s of [-1, 1]) rocks[hp(x, s) * 4 | 0].put(x + rnd(-.6, .6), rnd(-.6, .2), 236 + s * rnd(3.6, 5), rnd(0, TAU), rnd(.8, 1.25), rnd(.9, 1.08));
    for (let x = 110; x < 250; x += 18) { lampPF.put(x, 3.3, 234.4); bollardPF.put(x + 9, 3.3, 237.6); }
    const LX = 250, LZ = 236, oct = (s, h, y, c, hull = true) => { for (let k = 0; k < 4; k++) B.box(s, h, s * .414, c, LX, y, LZ, k * Math.PI / 4, hull && !k); };
    oct(10, 4, 2, 0xd8d0c0); for (let k = 0; k < 6; k++) oct(5.4 - k * .24, 3, 5.5 + k * 3, k % 2 ? 0xd83a3a : 0xf6f4ee);
    oct(6.4, .4, 22.2, 0x3a3a42); for (let k = 0; k < 16; k++) B.box(.08, .9, .08, IRON, LX + Math.cos(k / 16 * TAU) * 3.05, 22.9, LZ + Math.sin(k / 16 * TAU) * 3.05, 0, false);
    oct(3.4, .3, 22.5, 0x3a3a42, false); for (let k = 0; k < 4; k++) B.lamp(3, 2.4, 3 * .414, 0xfff0a8, LX, 23.9, LZ, k * Math.PI / 4); oct(3.8, .9, 25.5, 0xd83a3a); oct(2.4, .8, 26.3, 0xd83a3a); B.box(.3, 1.6, .3, IRON, LX, 27.4, LZ, 0, false);
    // veleros fondeados al oeste
    for (let k = 0; k < 10; k++) { const x = -250 + k * 13 + rnd(-3, 3), z = rnd(186, 250), c = pick([0xf4f4f0, 0x1f3f8a, 0xd83a4a]); B.box(2.4, 1, 7.4, c, x, .3, z); B.box(1.6, .7, 2.2, 0xf4f4f0, x, 1.1, z - .6); B.box(.18, 10 + rnd(0, 3), .18, 0xe8e8e0, x, 6, z + .6, 0, false); }
    for (let x = -250; x < -110; x += 4) B.box(.7, .7, .7, x % 8 ? 0xf4f4f0 : 0xd83a3a, x, .2, 182, 0, false);   // boyas de la zona de baño
  }

  // ================= colinas con pueblos y bosque (entre el pueblo y las montañas) =================
  for (const [x0, x1, z0, z1, c] of [[-460, 460, -470, -288, 0xb4bc86], [-470, -288, -288, 150, 0xb4bc86], [288, 470, -288, 150, 0xb4bc86]]) B.box(x1 - x0, .04, z1 - z0, c, (x0 + x1) / 2, .02, (z0 + z1) / 2, 0, false);
  for (let k = 0; k < 46; k++) {
    let x, z; const side = next(); if (side < .5) { x = rnd(-440, 440); z = rnd(-440, -300); } else { x = (side < .75 ? -1 : 1) * rnd(300, 440); z = rnd(-300, 120); }
    const w = rnd(44, 90), h = rnd(10, 26), steps = 4, G = [0x8aa868, 0x98b070, 0xa4b878, 0xb2c080];
    for (let s = 0; s < steps; s++) { const f = 1 - s * .22; B.box(w * f, h / steps, w * f * rnd(.7, .9), G[s], x + rnd(-2, 2), h / steps * (s + .5), z + rnd(-2, 2), rnd(-.2, .2), s === 0); }
    const nh = 2 + (next() * 5 | 0);
    for (let q = 0; q < nh; q++) {
      const s = next() * steps | 0, f = 1 - s * .22, hx = x + rnd(-.32, .32) * w * f, hz = z + rnd(-.28, .28) * w * f, y = h / steps * (s + 1), c = pick([0xf8f4ec, 0xf4e4c4, 0xf2d4b8, 0xe8c070]), hw = rnd(5, 8), hd = rnd(4.5, 7), hh = rnd(4, 7);
      B.box(hw, hh, hd, c, hx, y + hh / 2, hz); B.box(hw + .8, .6, hd + .8, TILE, hx, y + hh + .3, hz); B.box(hw * .6, .6, hd * .6, TILE2, hx, y + hh + .9, hz, 0, false);
      for (let r = 0; r < 2; r++) B.box(hw + .06, .9, hd * .5, 0x4a5868, hx, y + 1.6 + r * 2.6, hz, 0, false);
    }
    for (let q = 0; q < 8; q++) { const s = next() * steps | 0, f = 1 - s * .22, r = next(); (r < .45 ? cypresses[q & 1] : r < .8 ? pines[q & 1] : olivePF).put(x + rnd(-.4, .4) * w * f, h / steps * (s + 1), z + rnd(-.32, .32) * w * f, rnd(0, TAU), rnd(.8, 1.2), rnd(.9, 1.1)); }
  }

  // ================= público junto a la valla (en las bocacalles, plazas y bordes libres) =================
  {
    const T = R.T, L = R.L;
    for (let s = 0; s < L; s += 2.2) {
      if (hp(s, 1, 91) < .45) continue;
      for (const sd of [-1, 1]) {
        const off = HWS + 1.5 + hp(s, sd, 92) * 2.6, p = T.pt(s, sd * off);
        if (p.y > .3 || !free(p.x, p.z, 1.2) || R.opens.some(([a, b, side]) => side === sd && s > a - 4 && s < b + 4)) continue;
        if (Math.abs(dist(p.x, p.z) - off) > 2) continue;
        const t = typeAt(p.x, p.z); if (!['calle', 'borde', 'plaza', 'libre', 'pieza', 'fuera'].includes(t) || t === 'pieza' && inP(p.x, p.z) === 'casino') continue;
        if (next() < .55) PE.add(p.x, t === 'calle' ? .16 : .02, p.z, Math.atan2(-p.dz * -sd, p.dx * -sd) + rnd(-.4, .4), { cheer: next() < .5 ? 1 : 0 });
      }
    }
  }

  // ================= a la escena =================
  B.addTo(root, M);
  for (const p of PF) p.addTo(root, M);
  PE.addTo(root, M, anim);
  FG.addTo(root, M, anim);
  return { solids: SO.list, root };
}
