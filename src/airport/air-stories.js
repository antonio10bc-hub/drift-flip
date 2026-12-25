// Drift Flip · LA GRAN VUELTA, EL ZEPELÍN Y LAS ESCENAS DEL AEROPUERTO (DISENO.md §12.1). Coordenadas del mundo.
//   LA GRAN VUELTA: la barra infinita del norte. Rodea el barrio, las pistas, los hangares y la carga por encima de la calle exterior, con dos jorobas
//   por donde cruza la escuadrilla. Se sube por seis barras-ascensor. EL ZEPELÍN da vueltas sobre la cubierta: su cable roza el techo y te sube a la góndola.
//   ESCENAS: cada una cuenta algo que acaba de pasar. `sitio` busca el hueco libre más cercano al punto pedido; nada estorba a un recorrido.
import * as THREE from 'three';
import { PEOPLE } from './air-barrio.js';
import { loop } from './air-convoys.js';
import { makeMoverRail } from '../city/map-kit.js';
import { TAU } from '../core/math.js';

const HP = Math.PI / 2, WHITE = 0xf4f0e8, INK = 0x1a1c28, STEEL = 0x5a6070, YEL = 0xf2c230, RED = 0xd83a4a, GREEN = 0x4a9a6a, ORANGE = 0xe8803a, BLUE = 0x3a6ab8, PINK = 0xff5aa0, WOOD = 0x9a6a42, CREAM = 0xf4e8c8, TEAL = 0x20a0a8;
const X = 200, Z0 = 300, Z1 = 1000, R = 24, bump = (x, z, px, pz) => { const d = Math.hypot(x - px, z - pz); return d < 95 ? .5 + .5 * Math.cos(d / 95 * Math.PI) : 0; };
// alto de la barra: 32 m con ondas suaves; 44 m donde pasa la escuadrilla por debajo
const altura = (x, z, k) => { const b = Math.max(bump(x, z, X, 837), bump(x, z, -X, 800)); return (32 + 2 * Math.sin(k * TAU * 7)) * (1 - b) + 44 * b; };
const VUELTA = [];
{
  const P = [], seg = (ax, az, bx, bz) => { const n = Math.round(Math.hypot(bx - ax, bz - az) / 14); for (let i = 1; i < n; i++) P.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n]); };
  const C = [[X - R, Z1 - R, 0], [-(X - R), Z1 - R, 1], [-(X - R), Z0 + R, 2], [X - R, Z0 + R, 3]];
  C.forEach(([cx, cz, q], i) => { for (let k = 0; k <= 8; k++) { const a = (q + k / 8) * HP; P.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); } const [nx, nz, nq] = C[(i + 1) % 4], [ax, az] = P.at(-1); seg(ax, az, nx + Math.cos(nq * HP) * R, nz + Math.sin(nq * HP) * R); });
  P.forEach(([x, z], i) => VUELTA.push([x, z, altura(x, z, i / P.length)]));
}
const hAt = (x, z) => VUELTA.reduce((m, p) => { const d = Math.hypot(p[0] - x, p[1] - z); return d < m[0] ? [d, p[2]] : m; }, [1e9, 32])[1];

export function buildStories(K, T) {
  const { B, setT, seedAt, solid, deco, arrow, rail, rails, railPath, brk, suitcases, stanchions, cone, drums, pallets, cart } = K, { libre, sign, face, pick, rnd } = T;
  setT(0, 0, 0, 1); seedAt('a:vuelta');
  railPath(VUELTA.map(p => [...p]), true, true); const ring = rails.at(-1); Object.assign(ring, { own: true, sky: true, vuelta: true, label: '¡LA GRAN VUELTA!' });
  // barras-ascensor: [x, z] de salida, [x, z] de llegada a la barra, altura del suelo
  for (const [ax, az, bx, bz, y] of [[196, 312, X, 424, 0], [-196, 312, -X, 424, 0], [196, 527, X, 618, 0], [-196, 868, -X, 756, 0], [196, 1000, X, 934, 20], [-78, 1003, -172, Z1, 0]]) {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, h1 = hAt(bx, bz), P = [[ax, az, y + 1.1], [ax + ux * 6, az + uz * 6, y + 1.6]];
    for (let k = 1; k <= 6; k++) { const t = k / 6, s = t < .5 ? 1.7 * t * t + .15 * t : 1 - 2 * (1 - t) * (1 - t); P.push([ax + ux * (6 + (L - 6) * t), az + uz * (6 + (L - 6) * t), y + 1.6 + (h1 - y - 1.6) * (t === 1 ? 1 : Math.min(1, s))]); }
    Object.assign(rail(P, true), { link: ring, lift: 26, metal: true, steady: .5, linkName: '¡LA GRAN VUELTA!', linkCombo: 'GRAN VUELTA' });
    const yaw = Math.atan2(ux, uz), qx = -uz, qz = ux; if (!y) arrow(ax - ux * 5, az - uz * 5, yaw);
    for (const s of [-1, 1]) { B.box(.4, 5, .4, INK, ax + qx * s * 3.4 + ux * 3, y + 2.5, az + qz * s * 3.4 + uz * 3, yaw); B.box(.5, .5, .5, 0x40e8ff, ax + qx * s * 3.4 + ux * 3, y + 5.2, az + qz * s * 3.4 + uz * 3, yaw, false, true); }
    B.box(7.2, .5, .4, 0x40e8ff, ax + ux * 3, y + 5, az + uz * 3, yaw, true, true);
  }

  // ===================== ESCENAS =====================
  const gente = (x, z, yaw = rnd(0, TAU), y = 0) => PEOPLE.push([x, z, yaw, y]), perdidas = [];
  // las calles de la cuadrícula se quedan libres (la explanada, el hangar y la clasificadora no tienen)
  const enCalle = (x, z, w, d) => { if (z > 1000 || (z > 875 && Math.abs(x) > 130)) return false; const f = (v, l) => Math.abs(v - Math.round(v / 80) * 80) + l / 2 > 27; return f(x, w) || f(z, d); };
  const sitio = (nombre, x, z, w, d, f, max = 40) => {   // hueco libre más cercano a (x, z); dentro, f trabaja en metros desde el centro
    for (let r = 0; r <= max; r += 3) for (let k = 0, n = Math.max(1, Math.round(r * 1.2)); k < n; k++) { const a = k / n * TAU, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (Math.abs(px) > 268 || enCalle(px, pz, w, d) || !libre(px, pz, w, d, .8, 6, true)) continue; libre(px, pz, w, d, .8); seedAt('a:e-' + nombre); f(px, pz); K.anchors.push({ type: 'escena', n: nombre, x: px, z: pz }); return; }
    perdidas.push(nombre);
  };
  const flat = (w, d, c, x, z, y = .085, ry = 0) => deco(w, .02, d, c, x, y, z, ry, false), box = (w, h, d, c, x, y, z, ry = 0, hull = true) => deco(w, h, d, c, x, y, z, ry, hull);
  const maleta = (x, z, c, y = 0, ry = 0) => { box(.7, 1, .4, c, x, y + .5, z, ry); box(.3, .25, .1, INK, x, y + 1.12, z, ry, false); };
  const cartel = (x, z, str, c, tx, h = 2.6, s = .16) => { const w = str.length * 4 * s + .8; box(.12, h, .12, STEEL, x, h / 2, z, 0, false); const p = face(x, z, .1, .16, 's'); box(w, 1.2, .14, c, x, h, z); for (const q of ['n', 's']) sign(face(x, z, w, .14, q), str, 0, h, s, tx, { o: .05, glow: false }); void p; };
  const silla = (x, z, c, ry = 0) => { box(.7, .1, .7, c, x, .5, z, ry, false); box(.7, .7, .1, c, x - Math.sin(ry) * .35, .85, z - Math.cos(ry) * .35, ry, false); box(.6, .45, .5, STEEL, x, .24, z, ry, false); };

  // la maleta perdida: va soltando ropa desde la parada hasta la puerta; el dueño corre detrás
  sitio('maleta', 6, 578, 20, 4, (x, z) => {
    for (let k = 0; k < 11; k++) { const u = -9 + k * 1.5, v = Math.sin(k * 1.1) * 1.1, c = pick([RED, 0x4a9ae0, WHITE, PINK, YEL, GREEN]); if (k % 3 === 0) { flat(.9, .7, c, x + u, z + v, .09, k); flat(1.6, .3, c, x + u, z + v, .092, k); } else if (k % 3 === 1) { flat(.4, 1.3, c, x + u, z + v, .09, k); flat(.4, 1.3, c, x + u + .45, z + v, .091, k + .2); } else flat(.35, .5, c, x + u, z + v, .09, k); }
    box(1.5, .3, 1, 0xc87a3a, x + 8.4, .2, z, .3); box(1.5, 1, .2, 0xc87a3a, x + 8.7, .6, z - .7, .3); flat(.8, .6, WHITE, x + 8.3, z + .1, .37); gente(x - 9.4, z + .6, HP); gente(x + 6.6, z - 1.6);
  });
  // bienvenida: familia con cartel, globos y ramo
  sitio('bienvenida', -92, 618, 10, 6, (x, z) => {
    cartel(x, z, 'HOLA PAPA', WHITE, RED, 2.9); for (const u of [-3, -1.6, 1.6, 3]) gente(x + u, z + .6, 0); for (const [u, h, c] of [[-4, 4.4, RED], [-3.5, 5, PINK], [4, 4.7, 0x4a9ae0], [4.4, 5.3, YEL]]) { box(.04, h - 1, .04, WHITE, x + u, (h + .6) / 2, z, 0, false); box(.8, .9, .8, c, x + u, h, z); }
    gente(x, z + 4, Math.PI); maleta(x + 1, z + 4.4, BLUE);
  });
  // vuelo cancelado: campamento con tienda, colchonetas y colada de cargadores
  sitio('cancelado', 60, 846, 12, 7, (x, z) => {
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) box(4.2, .5, .5, k % 2 ? ORANGE : 0xf0a050, x - 3.4, .3 + k * .45, z + s * (1.7 - k * .38), 0, k === 4);
    for (const [u, c] of [[1, BLUE], [2.6, RED], [4.2, GREEN]]) { box(1.1, .16, 2.4, c, x + u, .16, z); box(.8, .3, .5, WHITE, x + u, .34, z - .9, 0, false); box(.6, .4, 1.5, 0xc8a078, x + u, .4, z + .3, 0, false); } cartel(x + .2, z + 2.8, 'DIA 3', INK, 0xff7a5a, 1.7, .13); maleta(x - 5.6, z + 2.4, TEAL); maleta(x - 5.4, z + 1.4, PINK, 0, .5); gente(x - 1, z - 2.6); gente(x + 5.6, z + 1);
  });
  // la torre de maletas que nadie se atreve a tocar
  sitio('torre', -44, 744, 5, 5, (x, z) => { for (let k = 0; k < 9; k++) box(1.7 - (k % 3) * .3, .62, 1.1, [RED, BLUE, YEL, 0x7a4ac8, GREEN, ORANGE][k % 6], x + Math.sin(k * 1.7) * .22, .4 + k * .62, z + Math.cos(k * 2.1) * .16, k * .35); gente(x + 2, z + 1); gente(x - 1.8, z + 1.4); });
  // cazadores de aviones: sillas, escalera de mano, trípodes y la furgoneta
  for (const [n, px, pz, a] of [['spotters', 262, 1072, 0], ['spotters2', -262, 1068, 0]]) sitio(n, px, pz, 8, 13, (x, z) => {
    box(2.2, 1.7, 4.8, n === 'spotters' ? TEAL : ORANGE, x + 2.2, 1.25, z - 3.4); box(2.24, .5, 4.84, WHITE, x + 2.2, 1.9, z - 3.4, 0, false); box(2, .6, .2, 0x2a3a5a, x + 2.2, 1.8, z - .95, 0, false); for (const e of [-1, 1]) for (const v of [-1.6, 1.6]) box(.3, .8, .8, INK, x + 2.2 + e, .4, z - 3.4 + v, 0, false);
    for (let k = 0; k < 4; k++) { const v = -4.5 + k * 2.6; silla(x - 2.4, z + v, [RED, BLUE, YEL, GREEN][k], a); gente(x - .8, z + v + .5, a); box(.1, 1.5, .1, INK, x - 3.3, .75, z + v + 1, 0, false); box(.35, .35, .9, INK, x - 3.3, 1.6, z + v + 1.1, 0, false); }
    box(1.6, .7, 1, 0x6ab0d0, x + 1, .4, z + 1.4); box(1.64, .2, 1.04, WHITE, x + 1, .8, z + 1.4, 0, false); for (const e of [-.5, .5]) box(.12, 2.6, .12, YEL, x + 2.2 + e, 1.3, z + 4.4, 0, false); for (let k = 0; k < 5; k++) box(1, .1, .3, YEL, x + 2.2, .4 + k * .5, z + 4.4, 0, false); gente(x + 2.2, z + 4.4, a, 2.5);
  }, 70);
  // mecánicos en su descanso: partida de cartas, radio y el gato dormido en el motor
  sitio('descanso', 232, 740, 9, 7, (x, z) => {
    box(1.7, .9, 1.7, WOOD, x, .45, z); for (let k = 0; k < 6; k++) flat(.25, .36, k % 2 ? WHITE : RED, x + Math.cos(k) * .5, z + Math.sin(k) * .5, .92, k); for (const [u, v] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) { box(.6, .5, .6, [RED, GREEN, YEL, BLUE][(u > 0) + (v > 0) * 2], x + u, .25, z + v); gente(x + u * 1.15, z + v * 1.15, Math.atan2(-u, -v)); }
    box(1.4, .8, .5, INK, x + 3.6, 1.1, z - 2, .3); box(.5, .5, .1, 0xffb040, x + 3.4, 1.1, z - 1.72, .3, false); box(1.2, .7, 1, WOOD, x + 3.6, .35, z - 2, .3); solid(2, 2, 3, 0xd8dce4, x - 3.2, z + 1.4); box(1.5, 1.5, .1, INK, x - 3.2, 1, z + 2.95, 0, false); box(.9, .4, .5, 0xe89a4a, x - 3.2, 2.2, z + 1.2); box(.4, .4, .4, 0xe89a4a, x - 2.7, 2.35, z + 1.2); box(.7, .12, .12, 0xe89a4a, x - 3.8, 2.1, z + 1.5, .5, false);
  });
  // lo que hay bajo la lona: el platillo del hangar
  sitio('platillo', 232, 968, 11, 11, (x, z) => {
    for (const [w, h, y, c] of [[8, .6, 1.5, 0xb8c4d0], [6, .6, 2, 0x9aa8b8], [6, .5, 1, 0x7a8898], [3, 1.2, 2.8, 0x8affc8]]) for (const a of [0, Math.PI / 4]) deco(w, h, w, c, x, y, z, a, a === 0, c === 0x8affc8); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; deco(.4, .3, .4, k % 2 ? 0x8aff7a : 0xff6af0, x + Math.cos(a) * 3.9, 1.5, z + Math.sin(a) * 3.9, a, false, true); }
    for (const [u, v] of [[2, 2], [-2, 2], [2, -2], [-2, -2]]) box(.3, 1, .3, STEEL, x + u, .5, z + v, 0, false); box(5, .2, 8.6, 0x5a7a5a, x - 2.8, 3, z, 0); box(.2, 2.6, 8.6, 0x5a7a5a, x - 5.2, 1.7, z, 0); cartel(x + 4.6, z + 4.4, 'AQUI NO HAY NADA', YEL, INK, 2, .13); gente(x + 4.4, z - 4.4); stanchions?.(x, z + 5.2);
  }, 60);
  // aduana: lo requisado, con el pato gigante encima
  sitio('requisado', -232, 660, 10, 8, (x, z) => {
    for (const [u, v, y, c] of [[-2, 1, 0, WOOD], [-.4, 1.2, 0, BLUE], [1.3, 1, 0, WOOD], [-1.2, 1, 1.5, ORANGE], [.5, 1.1, 1.5, GREEN]]) box(1.5, 1.5, 1.5, c, x + u, y + .75, z + v, y * .1); box(2, 1.4, 2.6, YEL, x - .3, 3.7, z + 1); box(1.3, 1.3, 1.3, YEL, x - .3, 4.8, z + 1.7); box(.7, .3, .6, ORANGE, x - .3, 4.7, z + 2.5); for (const e of [-.4, .4]) box(.18, .24, .1, INK, x - .3 + e, 5.1, z + 2.4, 0, false);
    box(2.6, .9, 1, STEEL, x + .3, .45, z - 2); for (const [u, c] of [[-.7, RED], [0, GREEN], [.7, WHITE]]) box(.3, .5, .3, c, x + .3 + u, 1.15, z - 2, 0, false); cartel(x + 3.8, z - 1, 'REQUISADO', RED, WHITE, 2.5, .13); gente(x + .3, z - 3.2, 0); gente(x + 2.4, z + .4);
  });
  // alfombra roja: alguien famoso acaba de bajar y todos quieren foto
  sitio('estrella', -100, 1040, 9, 16, (x, z) => {
    flat(2.4, 15, RED, x, z, .09); for (const s of [-1, 1]) { for (let v = -7; v <= 7; v += 3.5) { box(.2, 1.1, .2, 0xffd060, x + s * 1.6, .55, z + v, 0, false); if (v < 7) box(.1, .14, 3.3, 0xb02040, x + s * 1.6, .9, z + v + 1.75, 0, false); } for (let v = -5; v <= 5; v += 2.4) { gente(x + s * 3, z + v, -s * HP); box(.3, .25, .4, INK, x + s * 2.5, 1.7, z + v, 0, false); } }
    gente(x, z + 2, Math.PI); gente(x - .9, z + 3.6, Math.PI); gente(x + .9, z + 3.6, Math.PI);
  }, 70);
  // el taxi que lo lleva todo encima
  sitio('mudanza', 100, 604, 4, 8, (x, z) => { solid(2.1, 1.5, 4.6, YEL, x, z); box(2.14, .3, 4.64, INK, x, .9, z, 0, false); box(1.9, .6, 2.4, 0x2a3a5a, x, 1.7, z - .2, 0, false); for (const [u, y, v, w, h, d, c] of [[0, 2.3, 0, 2.2, .7, 2.6, 0xc87a3a], [-.3, 3, .2, 1.5, .8, 2, BLUE], [.3, 3.7, -.1, 1.7, .6, 1.4, RED], [0, 4.3, 0, 2.6, .4, 1.1, WOOD], [.7, 4.9, .1, .3, 1, .3, GREEN], [.7, 5.6, .1, 1, .9, 1, 0x5ab05a]]) box(w, h, d, c, x + u, y, z + v, y * .13); gente(x + 2.4, z + 1); gente(x - 2.3, z - 1); });
  // la fuga: cajón abierto junto a los animales vivos (los pingüinos los mueve makeStories)
  sitio('fuga', -160, 778, 15, 10, (x, z) => { FUGA.at = [x, z]; for (const s of [-1, 1]) box(2.4, 2, .16, WOOD, x - 5.6, 1, z + s * 1.2); box(.16, 2, 2.4, WOOD, x - 6.8, 1, z); flat(2.2, 2.4, WOOD, x - 3.2, z, .1); box(2.4, .16, 2.4, WOOD, x - 5.6, 2.1, z); cartel(x - 5.6, z - 3.2, 'FRAGIL', RED, WHITE, 2, .15); box(2, 1, 2, 0xc8f0ff, x + 1, .5, z); box(.7, .5, .9, 0x7ab0d0, x + 1, 1.1, z + .4, .4); gente(x + 6.4, z + 3.6); gente(x - 6, z + 3.8); }, 60);
  if (perdidas.length) console.warn('[ESCENAS] sin sitio', perdidas.join());
  setT(0, 0, 0, 1);
}
const FUGA = { at: null };

export function makeStories(H) {
  const { world, part, glow, BOX, bake, mat, railPath, rails, drawPoly, RAIL, HULL, addCombo, showTrick, sfx } = H, S = H.S, ring = rails.find(r => r.vuelta);
  const dyn = () => { const g = new THREE.Group(); g.userData.dyn = true; world.add(g); return g; };
  // la gran vuelta: blanca y cian, sin niebla, en un solo grupo (4 llamadas)
  const basic = o => new THREE.MeshBasicMaterial({ fog: false, ...o }), rg = dyn();
  drawPoly(rg, [...VUELTA, VUELTA[0]], { r: basic({ color: 0x58e4ff }), i: basic({ color: INK, side: THREE.BackSide }), s: basic({ color: 0xffffff }), g: basic({ color: 0x9af4ff, transparent: true, opacity: .22, depthWrite: false }) }, .55); bake(rg, { geo: BOX }); rg.traverse(o => { if (o.isMesh) o.userData.noMini = false; });

  // ---- EL ZEPELÍN CORREO: morro de tiburón, franjas de barbería y saca de cartas colgando ----
  const g = dyn(), HC = 62, top = 15.4, P = (w, h, d, c, x, y, z, hull, m) => part(g, w, h, d, c, x, y, z, hull, m); g.rotation.order = 'YXZ';
  for (let k = -18; k <= 18; k += 2) { const r = 5.6 * Math.sqrt(Math.max(.05, 1 - (k / 19.5) ** 2)), c = k > 12 ? WHITE : [TEAL, TEAL, CREAM, ORANGE, CREAM][((k + 18) / 2) % 5]; P(r * 2, r * 1.5, 2.15, c, 0, 0, k); P(r * 1.5, r * 2, 2.15, c, 0, 0, k); }
  for (const s of [-1, 1]) { P(.2, 1.5, 1.7, WHITE, s * 4.2, 1.7, 12.6, false); P(.24, .9, .9, INK, s * 4.25, 1.7, 13, false); for (let k = 0; k < 5; k++) P(.3, .9, .7, k % 2 ? WHITE : RED, s * (4.1 - k * .22), -1.7, 11 + k * .8, false); P(.5, 2.6, 5, ORANGE, s * 6, 0, 0, false); P(.4, .6, 13, 0xfff0b0, s * 5.7, 0, -1, false, glow(0xffe890)); }
  P(.5, 7, 5, ORANGE, 0, 4.6, -16.4); P(.5, 5, 4, ORANGE, 0, -4.2, -16.4); P(12, .5, 4.4, ORANGE, 0, 0, -16.4); P(3.4, 2.4, 13, WOOD, 0, -9.4, 0); P(3.5, .9, 11, 0xffe8a8, 0, -9, 0, false, glow(0xffe8a8)); for (let k = -5; k <= 5; k += 2) P(3.6, 1, .3, WOOD, 0, -9, k, false); P(4.2, .3, 14, YEL, 0, -10.7, 0, false);
  for (const s of [-1, 1]) for (const z of [-5, 0, 5]) P(.2, 3.8, .2, INK, s * 1.4, -6.8, z, false); P(1.8, 2.2, 1.8, CREAM, 0, -13.4, 4); P(1.9, .3, 1.9, RED, 0, -12.6, 4, false); P(.12, 1.6, .12, INK, 0, -11.6, 4, false);
  const MT = { r: mat(RAIL), i: HULL, s: mat(0x2a2a36) }, { moverRail, placeRail } = makeMoverRail(railPath, rails, drawPoly, MT);
  const gond = moverRail(g, [[0, -7.9, -6.4], [0, -7.9, 6.4]], { label: '¡CORREO AÉREO!', comboName: 'CORREO AÉREO', comboPts: 400 });
  const cable = moverRail(g, [[0, top + 1.2 - HC, -40], [0, -28, -25], [0, -10, -6.6]], { th: .22, lift: 24, link: gond, linkName: '¡CORREO AÉREO!', linkCombo: 'CORREO AÉREO', label: '¡ZEPELÍN!', comboName: 'ZEPELÍN', comboPts: 300 });
  bake(g, { geo: BOX });
  const hel = [-1, 1].map(s => { const q = new THREE.Group(); q.userData.dyn = true; q.position.set(s * 2.6, -9.4, -5); part(q, .25, 3.4, .3, INK, 0, 0, 0, false); part(q, 3.4, .25, .3, INK, 0, 0, 0, false); g.add(q); bake(q, { geo: BOX }); return q; });
  const LP = loop(-72, 72, 722, 876, 30), Bz = { g, s: 60, yaw: 0, v: 8, gond, cable }, o1 = {}, o2 = {};
  const placeZ = (dt, snap) => { LP.at(Bz.s, o1); LP.at((Bz.s + 12) % LP.len, o2); const ty = Math.atan2(o2.x - o1.x, o2.z - o1.z); Bz.yaw = snap ? ty : Bz.yaw + (((ty - Bz.yaw) % TAU + TAU * 1.5) % TAU - Math.PI) * Math.min(1, dt * .8); const y = HC + Math.sin(Bz.s * .05) * .4; g.position.set(o1.x, y, o1.z); g.rotation.y = Bz.yaw; placeRail(gond, o1.x, y, o1.z, Bz.yaw, dt); placeRail(cable, o1.x, y, o1.z, Bz.yaw, dt); };
  placeZ(0, true);

  // ---- los pingüinos fugados: desfilan en fila alrededor del hielo, saltan con tus trucos y se dispersan si te acercas ----
  const N = 9, PART = [[.62, .95, .55, INK, .6, 0], [.42, .7, .1, WHITE, .55, .26], [.2, .14, .3, 0xffa030, 1, .4], [.6, .12, .5, 0xffa030, .07, .1]], pim = PART.map(([, , , c]) => { const m = new THREE.InstancedMesh(BOX, mat(c), N); m.userData.dyn = m.userData.noMini = true; m.frustumCulled = false; world.add(m); return m; });
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), off = Array.from({ length: N }, () => [0, 0]), F = FUGA.at;
  let t = 0, hype = 0, dist = 0, run = 0;
  const pingu = (s, dt) => { for (let i = 0; i < N; i++) { const a = t * .28 - i * .42, x0 = F[0] + 1 + Math.cos(a) * 5, z0 = F[1] + Math.sin(a) * 3.6, o = off[i], d = s ? Math.hypot(s.x - x0, s.z - z0) : 99, push = s && s.y < 3 ? Math.max(0, 1 - d / 7) * 4 : 0;
    o[0] += ((push ? push * (x0 - s.x) / (d || 1) : 0) - o[0]) * Math.min(1, dt * (push ? 10 : 1.5)); o[1] += ((push ? push * (z0 - s.z) / (d || 1) : 0) - o[1]) * Math.min(1, dt * (push ? 10 : 1.5));
    const yaw = Math.atan2(-Math.sin(a) * 5, Math.cos(a) * 3.6) + Math.sin(t * 7 + i) * .16, y = (hype > 0 && d < 45 ? Math.abs(Math.sin(t * 10 + i)) * .7 : Math.abs(Math.sin(t * 7 + i)) * .06) + push * .2, x = x0 + o[0], z = z0 + o[1]; _q.setFromAxisAngle(UP, yaw);
    PART.forEach(([w, h, l, , cy, cz], k) => pim[k].setMatrixAt(i, _m.compose(_p.set(x + Math.sin(yaw) * cz, y + cy, z + Math.cos(yaw) * cz), _q, _s.set(w, h, l)))); } for (const m of pim) m.instanceMatrix.needsUpdate = true; };
  if (F) pingu(null, 0); else for (const m of pim) m.visible = false;

  return {
    ring, Z: Bz, get fuga() { return pim[0].visible ? F : null; },
    marker: () => [g.position.x, g.position.z, '#20a0a8'],
    update(dt, live) {
      const s = S(); t += dt; Bz.s = (Bz.s + Bz.v * dt) % LP.len; placeZ(dt); for (const q of hel) q.rotation.z += dt * 18;
      hype = live && s && (s.grind || (s.combo && s.combo.items.length > 0)) ? 1.2 : Math.max(0, hype - dt);
      if (F) { const near = !!s && Math.hypot(s.x - F[0], s.z - F[1]) < 170; for (const m of pim) m.visible = near; if (near) pingu(live ? s : null, dt); }
      // la vuelta entera tiene premio: se cuenta lo recorrido sin bajarse
      if (live && s && s.grind && s.grind.r === ring) { dist += s.grind.spd * dt; if (dist > ring.len * (run + 1)) { run++; addCombo('VUELTA ENTERA', 2500); showTrick('¡VUELTA ENTERA AL AEROPUERTO!'); sfx('sky'); } } else { dist = run = 0; }
    },
    snap(a) { a.push(Bz.s, Bz.yaw, t); }, show(w, i) { Bz.s = w[i++]; const y = w[i++]; t = w[i++]; Bz.yaw = y; placeZ(0); if (F) pingu(null, 0); return i; },
  };
}
