// Drift Flip · ALREDEDORES DEL AEROPUERTO (DISENO.md §12.1), en coordenadas del mundo. Todo queda fuera del muro: es decorado, sin colisiones.
// Al norte, la otra mitad del aeropuerto: carretera de acceso con tráfico, segunda pista donde aterrizan y despegan aviones, dos terminales satélite,
// aparcamientos, radares, bomberos y depósitos. A los lados, las luces de aproximación de la pista principal. De noche se encienden pistas, focos y ventanas.
import * as THREE from 'three';
import { AIR_DZ } from '../city/city-grid.js';
import { bodyKit } from './air-convoys.js';
import { seedAt } from '../core/seed.js';

const YEL = 0xf2c230, WHITE = 0xf0f2f4, INK = 0x0f0f1b, RED = 0xd83a4a, BLUE = 0x3a8ae8, GREEN = 0x5ad06a, ORANGE = 0xff8a30, GLASS = 0x2a3a5a, STEEL = 0x6a7480, ROAD = 0x3c3e46;
const ROADZ = 1058, R2 = 1108, RW = 26, XL = 540, MAIN = 970;   // carretera, segunda pista (eje y ancho), medio largo y eje de la pista principal
const T2 = [{ x: -270, c: BLUE }, { x: 250, c: GREEN }], TZ = 1172, RADAR = { x: -20, z: 1160 };
export const LIT = [];     // ventanas que se encienden de noche: [ancho, alto, fondo, x, y, z, color]
const PARK = [[-460, 1160], [-90, 1172], [90, 1166]];

export function buildAround({ B }) {
  seedAt('a:alrededores');
  const b = (w, h, d, c, x, y, z, hull = false, glow = false, ry = 0) => B.box(w, h, d, c, x, y, z + AIR_DZ, ry, hull, glow), R = Math.random;
  // carretera de acceso con valla
  b(XL * 2, .04, 11, ROAD, 0, .05, ROADZ); for (let x = -XL; x < XL; x += 16) b(6, .04, .35, WHITE, x, .08, ROADZ);
  for (const z of [1048, 1068]) { b(XL * 2, .18, .18, 0x9aa2ac, 0, 2.4, z); for (let x = -XL; x <= XL; x += 18) b(.25, 2.6, .25, 0x7a828c, x, 1.3, z); }
  for (const x of [-360, -120, 120, 360]) { for (const e of [-7, 7]) b(.6, 7, .6, STEEL, x + e * 1.4, 3.5, ROADZ, true); b(20.4, 3, .5, x % 240 ? 0x2a6a48 : 0x2a4a8a, x, 8, ROADZ, true); for (let k = -3; k <= 3; k++) b(1.8, k % 2 ? .6 : 1, .6, WHITE, x + k * 2.6, 8, ROADZ, false, true); }
  // segunda pista y su calle de rodaje
  b(XL * 2, .04, RW, 0x34363e, 0, .06, R2); b(XL * 2 - 60, .04, 9, ROAD, 0, .05, 1082); b(XL * 2 - 60, .02, .35, YEL, 0, .09, 1082);
  for (const x of [-480, -240, 0, 240, 480]) b(9, .04, 20, ROAD, x, .05, 1090);
  for (let x = -XL + 40; x < XL - 40; x += 18) b(9, .03, .8, WHITE, x, .1, R2);
  for (const z of [R2 - RW / 2 + 1, R2 + RW / 2 - 1]) b(XL * 2, .03, .6, WHITE, 0, .1, z);
  for (const s of [-1, 1]) for (let k = -4; k <= 4; k++) if (k) b(16, .03, 1.6, WHITE, s * (XL - 14), .1, R2 + k * 2.6);
  for (let x = -XL; x <= XL; x += 24) for (const z of [R2 - RW / 2 - 1, R2 + RW / 2 + 1]) b(.6, .6, .6, WHITE, x, .3, z, false, true);
  // terminales satélite: cuerpo de cristal, cubierta en dos alas y aviones aparcados de morro
  const jet = (x, z, c, k = 1) => {   // avión parado, morro hacia -z
    b(4.4 * k, 4.4 * k, 26 * k, WHITE, x, 4 * k, z, true); b(3.4 * k, 3.2 * k, 3 * k, WHITE, x, 3.7 * k, z - 14.3 * k, true); b(4.5 * k, .6 * k, 24 * k, c, x, 3.2 * k, z); b(4.5 * k, .5 * k, 20 * k, GLASS, x, 4.8 * k, z);
    b(28 * k, .5 * k, 5 * k, WHITE, x, 3 * k, z + 1, true); b(.7 * k, 6 * k, 4 * k, c, x, 8.6 * k, z + 11 * k, true); b(10 * k, .4 * k, 3 * k, WHITE, x, 5.4 * k, z + 11 * k); for (const s of [-1, 1]) b(2 * k, 2 * k, 4 * k, 0xc8ccd4, x + s * 7 * k, 1.9 * k, z - .5 * k, true);
  };
  for (const { x, c } of T2) {
    b(200, .04, 50, 0x9ea2a8, x, .05, 1147); b(170, 11, 20, 0x7ab4cc, x, 5.5, TZ, true); b(178, 1.6, 26, WHITE, x, 12, TZ, true); b(178.2, .5, 26.2, c, x, 11.2, TZ);
    for (let k = -8; k <= 8; k++) b(.7, 11, 20.4, 0x4a5a72, x + k * 10, 5.5, TZ); b(60, 7, 16, 0x8ac4dc, x, 16, TZ + 2, true); b(66, 1.4, 21, WHITE, x, 20, TZ + 2, true);
    for (let k = -8; k < 8; k++) LIT.push([8.4, 2.6, .3, x + k * 10 + 5, 3.4, TZ - 10.3, k % 3 ? 0xffe0a0 : 0xbfe8ff], [8.4, 2, .3, x + k * 10 + 5, 8, TZ - 10.3, 0xffe8b8]);
    LIT.push([56, 3, .3, x, 16.4, TZ - 6.2, 0xffd890]);
    [-68, -34, 0, 34, 68].forEach((o, i) => { if (i !== (c === BLUE ? 1 : 3)) jet(x + o, 1144, [c, RED, ORANGE, 0x2ea88a, 0x8a3ab0][i], .95); b(2.4, 2.4, 16, 0xc8ccd4, x + o + 6, 4.6, 1156, true); b(.8, 3.6, .8, STEEL, x + o + 6, 1.8, 1149); });
    for (const o of [-95, 95]) b(1.2, 26, 1.2, STEEL, x + o, 13, 1150, true);
  }
  // aparcamientos llenos, con farolas
  const CAR = [RED, BLUE, WHITE, YEL, 0x2a2a36, 0x8a92a0, 0x2ea88a];
  for (const [px, pz] of PARK) {
    b(74, .04, 42, 0x52555e, px, .05, pz);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 12; k++) { const x = px - 33 + k * 6, z = pz - 15 + r * 10; b(.25, .03, 5, WHITE, x - 3, .09, z); if (R() < .22) continue; const c = CAR[R() * 7 | 0]; b(2.1, 1, 4.4, c, x, .85, z); b(1.8, .7, 2.2, GLASS, x, 1.6, z + .2); }
    for (const e of [-18, 18]) { b(.5, 9, .5, STEEL, px + e, 4.5, pz); b(5, .3, .8, 0xfff2c0, px + e, 9, pz, false, true); }
  }
  // radar, bomberos, depósitos de combustible y cúpula meteorológica
  b(8, 20, 8, 0xd8dce4, RADAR.x, 10, RADAR.z, true); b(11, 1.4, 11, RED, RADAR.x, 20.6, RADAR.z, true); b(8.2, 1.4, 8.2, RED, RADAR.x, 8, RADAR.z);
  b(12, 9, 12, 0xd8dce4, 30, 4.5, 1168, true); for (const [w, h, y] of [[13, 5, 11.5], [11, 9, 12.5], [7, 11, 13]]) b(w, h, w, WHITE, 30, y, 1168, w > 12);
  b(44, 9, 16, 0xc83a3a, 400, 4.5, 1160, true); b(45, 1, 17, WHITE, 400, 9.4, 1160, true); b(6, 18, 6, 0xc83a3a, 426, 9, 1162, true); for (const o of [-15, -5, 5, 15]) { b(8, 6, .4, 0xd8dce4, 400 + o, 3, 1151.8); b(3, 2.4, 7, RED, 400 + o, 1.7, 1144); b(3.1, .6, 7.1, WHITE, 400 + o, 1.6, 1144); }
  for (const [x, z] of [[470, 1150], [490, 1150], [470, 1172], [490, 1172], [510, 1161]]) { b(13, 9, 13, WHITE, x, 4.5, z, true); b(9, 9.8, 17, WHITE, x, 4.9, z); b(17, 9.8, 9, WHITE, x, 4.9, z); b(17.2, 1, 9.2, ORANGE, x, 7, z); b(9.2, 1, 17.2, ORANGE, x, 7, z); }
  for (let k = 0; k < 90; k++) { const x = -XL + R() * XL * 2, z = 1186 + R() * 16, h = 4 + R() * 4; b(.8, h, .8, 0x5a4434, x, h / 2, z); b(4, h * .8, 4, k % 2 ? 0x4f8a4a : 0x3f7448, x, h, z); }   // arboleda que tapa el pie de los montes
  // focos: mástiles altos detrás del muro que alumbran la plataforma
  for (const x of [-230, -80, 80, 230]) { b(1.4, 30, 1.4, STEEL, x, 15, 1045, true); b(10, 2.2, 1.6, 0x4a5662, x, 30, 1045, true); for (let k = -2; k <= 2; k++) b(1.4, 1.4, .5, 0xfff6d8, x + k * 1.9, 30, 1044.1, false, true); }
  // luces de aproximación de la pista principal, a los dos lados del muro: postes cada vez más altos
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const x = s * (296 + k * 26), h = 1.2 + k * .55; for (const o of [-4, 0, 4]) b(.25, h, .25, ORANGE, x, h / 2, MAIN + o); b(.4, .3, 11, STEEL, x, h, MAIN); }
}

export function makeAround(H) {
  const { world, part, glow, BOX, bake, mat } = H, { copies } = bodyKit(H);
  const P = (g, w, h, d, c, x, y, z, hull, m) => part(g, w, h, d, c, x, y, z, hull, m);
  const inst = (geo, m, n) => { const o = new THREE.InstancedMesh(geo, m, n); o.userData.dyn = o.userData.noMini = true; o.frustumCulled = false; world.add(o); return o; };
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
  const put = (o, i, x, y, z, w, h, d, ry = 0, rx = 0) => o.setMatrixAt(i, _m.compose(_p.set(x, y, z + AIR_DZ), _q.setFromEuler(_e.set(rx, ry, 0)), _s.set(w, h, d)));
  // ventanas encendidas
  const winM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }), win = inst(BOX, winM, LIT.length);
  LIT.forEach(([w, h, d, x, y, z, c], i) => { put(win, i, x, y, z, w, h, d); win.setColorAt(i, _c.setHex(c)); });
  // halos en el suelo: bordes y cabeceras de las dos pistas, eje de rodaje y charcos de los focos
  const HALO = []; const halo = (x, z, r, c) => HALO.push([x, z, r, c]);
  for (let x = -260; x <= 260; x += 20) for (const z of [MAIN - 19.5, MAIN + 19.5]) halo(x, z, 4.5, 0xffe6a8);
  for (let k = -4; k <= 4; k++) { halo(-262, MAIN + k * 4, 4, 0x40ff80); halo(262, MAIN + k * 4, 4, 0xff4050); halo(-XL, R2 + k * 3, 5, 0x40ff80); halo(XL, R2 + k * 3, 5, 0xff4050); }
  for (let x = -XL; x <= XL; x += 24) for (const z of [R2 - 14, R2 + 14]) halo(x, z, 6, 0xffe6a8);
  for (let x = -100; x <= 100; x += 10) halo(x, 960 - 128, 2.2, 0x50ff90); for (let z = 780; z <= 940; z += 10) for (const x of [-80, 0, 80]) halo(x, z, 2.2, 0x50ff90);
  for (const x of [-230, -80, 80, 230]) { halo(x, 1012, 52, 0x6a6450); halo(x * .8, 930, 64, 0x3a3830); }
  for (const { x } of T2) for (const o of [-60, 0, 60]) halo(x + o, 1145, 44, 0x6a6048);
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; { const g = cv.getContext('2d'), q = g.createRadialGradient(32, 32, 1, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.35, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
  const haloM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), hs = inst(new THREE.PlaneGeometry(1, 1), haloM, HALO.length); hs.renderOrder = 3;
  HALO.forEach(([x, z, r, c], i) => { put(hs, i, x, .16, z, r * 2, r * 2, 1, 0, -Math.PI / 2); hs.setColorAt(i, _c.setHex(c)); });
  // luces de aproximación: un destello corre hacia la pista
  const APP = []; for (const s of [-1, 1]) for (let k = 0; k < 9; k++) for (const o of [-5, -2.5, 0, 2.5, 5]) APP.push([s * (296 + k * 26), 1.5 + k * .55, MAIN + o, k, o]);
  const app = inst(BOX, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), APP.length); APP.forEach(([x, y, z, , o], i) => { put(app, i, x, y, z, .8, .8, .8); app.setColorAt(i, _c.setHex(o ? 0xffe6a8 : 0xffffff)); });
  // radar que gira
  const rad = copies(1, g => { P(g, 1, 3, 1, STEEL, 0, 22.5, 0, false); P(g, 14, 4.6, .8, WHITE, 0, 25.6, .6, false); P(g, 14, .5, 1, RED, 0, 28, .6, false); P(g, 2, 1.4, 2.6, STEEL, 0, 25, -1, false); P(g, .8, .8, .8, 0xff3040, 0, 28.8, .6, false, glow(0xff3040)); });
  // tráfico de la carretera de acceso
  const NC = 14, cars = copies(NC, g => { P(g, 2.4, 1.2, 5, WHITE, 0, .95, 0, false); P(g, 2.1, .8, 2.6, GLASS, 0, 1.9, -.2, false); P(g, 1.9, .3, .15, 0xfff2c0, 0, .95, 2.55, false, glow(0xfff2c0)); P(g, 1.9, .3, .15, 0xff3040, 0, .95, -2.55, false, glow(0xff3040)); });
  const lorry = copies(4, g => { P(g, 2.8, 3, 9, ORANGE, 0, 2.2, -1.2, false); P(g, 2.6, 2.4, 2.4, WHITE, 0, 1.7, 5, false); P(g, 2.2, .3, .15, 0xfff2c0, 0, 1, 6.25, false, glow(0xfff2c0)); });
  // vuelos de la segunda pista: 0-26 s aterriza uno, 28-52 s despega otro; siempre de oeste a este
  const LOOP = 56, plane = c => g => {
    P(g, 5, 5, 34, WHITE, 0, 0, 0); P(g, 3.8, 3.6, 3.6, WHITE, 0, -.3, 18.6); P(g, 5.1, .8, 32, c, 0, -1, 0, false); P(g, 5.1, .6, 28, GLASS, 0, .9, 0, false); P(g, 36, .6, 6, WHITE, 0, -1.2, -1); P(g, .8, 7.5, 5, c, 0, 5.6, -14.5); P(g, 13, .5, 3.6, WHITE, 0, 1.4, -14.8);
    for (const s of [-1, 1]) { P(g, 2.4, 2.4, 5, 0xc8ccd4, s * 9, -2.6, 1.5); P(g, .7, .5, .7, s > 0 ? 0xff3040 : 0x40ff80, s * 18, -.9, -1, false, glow(s > 0 ? 0xff3040 : 0x40ff80)); P(g, .8, 2.2, 1.6, INK, s * 2.4, -3.4, -2, false); }
    P(g, 1.4, .9, .5, 0xfffbe0, 0, -1.8, 20.3, false, glow(0xfffbe0)); P(g, .6, 2.2, 1.2, INK, 0, -3.4, 13, false);
  }, PL = copies(2, plane(BLUE));   // los dos comparten modelo: menos llamadas de dibujo
  const fly = { a: { x: 0, y: -90 }, d: { x: 0, y: -90 } }, GY = 4.6;
  const landing = t => { if (t > 26) return null; const T = 11, x0 = -1250, xt = -330; if (t < T) { const u = t / T; return { x: x0 + (xt - x0) * u, y: GY + 88 * (1 - u) ** 1.25, p: -.03 + .1 * u * u }; } const s = t - T, v = 83.6, d = v / 15 * .5; return { x: xt + v * s - d * s * s, y: GY, p: Math.max(0, .07 - s * .04) }; };
  const takeoff = t => { t -= 28; if (t < 0 || t > 24) return null; const x = -500 + 3.6 * t * t, tl = 12.5; const s = Math.max(0, t - tl); return { x, y: GY + (s < 3 ? 1.6 * s * s : 14.4 + (s - 3) * 17), p: Math.min(.2, s * .09) }; };
  const J = { t: 6, night: 0 };
  function place() {
    const t = J.t % LOOP, a = landing(t), d = takeoff(t); fly.a = a || { x: 0, y: -90, p: 0 }; fly.d = d || { x: 0, y: -90, p: 0 };
    PL.set(0, fly.a.x, R2 + AIR_DZ, Math.PI / 2, fly.a.y, -fly.a.p); PL.set(1, fly.d.x, R2 + AIR_DZ, Math.PI / 2, fly.d.y, -fly.d.p);
    rad.set(0, RADAR.x, RADAR.z + AIR_DZ, J.t * 1.1);
    const W = XL * 2, wrap = v => ((v % W) + W) % W - XL;
    for (let i = 0; i < NC; i++) { const s = i & 1 ? 1 : -1; cars.set(i, wrap(i * 79 + s * J.t * (15 + i % 3)), ROADZ + AIR_DZ - s * 2.7, s * Math.PI / 2); }
    for (let i = 0; i < 4; i++) { const s = i & 1 ? 1 : -1; lorry.set(i, wrap(i * 263 + 40 + s * J.t * 14.5), ROADZ + AIR_DZ - s * 2.7, s * Math.PI / 2); }
    const f = (J.t * 9) % 14; APP.forEach(([, , , k, o], i) => { if (!o) app.setColorAt(i, _c.setHex(Math.abs(8 - k - f) < .7 ? 0xffffff : 0x5a5848)); }); app.instanceColor.needsUpdate = true;
  }
  place();
  return {
    J, fly,
    update(dt) { J.t = (J.t + dt) % (LOOP * 1080); place(); },
    setNight(n) { J.night = n; const k = Math.max(0, Math.min(1, (n - .1) / .5)); winM.opacity = k; haloM.opacity = k * .8; win.visible = hs.visible = k > .01; },
    // cuánto suena el reactor más cercano (0 a 1) para la capa de ambiente
    jet(L, extra = []) { let k = 0; for (const [q, r, v] of [[fly.a, 520, .7], [fly.d, 620, 1]]) if (q.y > -50) k = Math.max(k, v * (1 - Math.hypot(q.x - L.x, R2 + AIR_DZ - L.z, q.y - L.y) / r)); for (const q of extra) k = Math.max(k, .5 * (1 - Math.hypot(q.x - L.x, q.z - L.z) / 70)); return Math.max(0, k); },
    snap(a) { a.push(J.t); }, show(w, i) { J.t = w[i]; place(); return i + 1; },
  };
}
