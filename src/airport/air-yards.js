// Drift Flip · EL HANGAR GIGANTE Y LA CLASIFICADORA (DISENO.md §12.1), en coordenadas del mundo. Ocupan las explanadas del norte de hangares y de carga.
// Hangar: nave de 116 × 140 m con puertas que suben al acercarte, un avión colgado del puente grúa que va de un muelle al otro y rampa interior a la
// cubierta (20 m), desde la que se salta al tejado de la terminal. Clasificadora: rampa y cintas a un piso a 16 m con tres salidas de color, un anillo
// de cintas a 5,6 m y una grúa que sube un contenedor contigo encima.
import * as THREE from 'three';
import { AIR_DZ } from '../city/city-grid.js';
import { bodyKit } from './air-convoys.js';

const YEL = 0xf2c230, WHITE = 0xf0f2f4, INK = 0x0f0f1b, RED = 0xd83a4a, BLUE = 0x3a8ae8, GREEN = 0x5ad06a, ORANGE = 0xff8a30, GLASS = 0x2a3a5a, STEEL = 0x6a7480, PI = Math.PI;
const GREY = [0x8a8e96, 0x9a9ea6];
const HANGAR = { x0: 142, x1: 258, z0: 718, z1: 858, top: 20, y0: 18.8, door: 13 };   // nave
const DOOR = { x: 200, w: 84 }, HUNG = { x: 200, y: 9, a: 774, b: 810 };          // puertas y recorrido del avión colgado
const SC = { x: -200, z: 785, top: 16, ring: 5.6 }, HOIST = { x: -186, z0: 892, z1: 807, h: 2.6 };   // clasificadora y contenedor de la grúa

const up = (o, ...k) => ({ ...o, ...Object.fromEntries(k.map(q => [q, o[q] + AIR_DZ])) });

export function buildYards(K) {
  const { B, setT, solid, deco, paint, ramp, rail, belts, arrow, screen, drums, pallets } = K;
  setT(0, 640, PI, 1);   // con este marco se escribe en coordenadas del mundo
  // ===================== HANGAR GIGANTE =====================
  const { x0, x1, z0, z1, top, y0, door } = HANGAR, slab = (a, b, c, d) => { solid(b - a, top - y0, d - c, 0xd8dce2, (a + b) / 2, (c + d) / 2, y0, true, true); };
  slab(x0, x1, z0, 760); slab(x0, x1, 826, z1); slab(x0, 188, 760, 826); slab(212, 245.5, 760, 826); slab(245.5, x1, 760, 773); slab(245.5, x1, 797, 826); slab(255.2, x1, 773, 797);
  const wall = (w, d, x, z, b = 0, h = y0) => { solid(w, h - b, d, 0x7a8a96, x, z, b); if (!b) deco(w + .1, 1.4, d + .1, 0x4a5662, x, .7, z, 0, false); deco(w + .12, .9, d + .12, GREEN, x, Math.max(b + 1.4, 15.2), z, 0, false); };
  wall(3, z1 - z0, x1 - 1.5, (z0 + z1) / 2);
  wall(3, 50, x0 + 1.5, z0 + 25); wall(3, 50, x0 + 1.5, z1 - 25); wall(3, 40, x0 + 1.5, 788, door);
  for (const z of [z0 + 1.5, z1 - 1.5]) { wall(13, 3, x0 + 9.5, z); wall(13, 3, x1 - 9.5, z); wall(DOOR.w, 3, DOOR.x, z, door); for (const e of [-1, 1]) deco(1.2, door, 3.4, YEL, DOOR.x + e * (DOOR.w / 2 + .6), door / 2, z, 0, false); }
  for (const [z, s] of [[z0 - .1, -1], [z1 + .1, 1]]) { deco(26, 3, .4, 0x1a2a4a, 200, 16.4, z, 0); for (let k = -5; k <= 5; k++) deco(1.3, k % 2 ? 1.7 : 1, .5, k % 2 ? YEL : 0x8ad8f0, 200 + k * 2.2, 16.4, z, 0, false, true); }
  for (let z = z0 + 10; z < z1; z += 20) for (const [a, b] of [[x0 + 3, 186.5], [213.5, x1 - 3]]) { deco(b - a, .7, .7, 0x4a5662, (a + b) / 2, 18.2, z, 0, false); for (const x of [a + 10, b - 8]) deco(3, .2, 1, 0xfff2c0, x, 17.7, z, 0, false, true); }
  // bordes de la cubierta, hueco del avión y hueco de la rampa
  const edge = (a, b, c, d) => deco(b - a, .3, d - c, YEL, (a + b) / 2, top - .1, (c + d) / 2, 0, false, true);
  for (const x of [x0, x1]) edge(x - .25, x + .25, z0, z1); for (const z of [z0, z1]) edge(x0, x1, z - .25, z + .25);
  edge(188, 212, 759.8, 760.3); edge(188, 212, 825.7, 826.2); edge(187.8, 188.3, 760, 826); edge(211.7, 212.2, 760, 826); edge(245.3, 245.8, 773, 797); edge(254.9, 255.4, 773, 797);
  for (const x of [186.4, 213.6]) rail([[x, 764, top + .5], [x, 822, top + .5]]);
  // rampa interior a la cubierta, pegada a la pared del fondo; al salir, todo recto, trampolín a la pista
  ramp(250.3, 736, 0, 9, 60, top, 0, GREY, false); arrow(238, 728, 1.1); arrow(250, 802, 0); for (const z of [742, 756, 770]) deco(.4, 1, 6, YEL, 245.4, (z - 736) / 60 * top + 1, z, 0, false);
  ramp(250.3, 848, 0, 9, 9, 2.4, top); ramp(152, 735, -PI / 2, 8, 9, 2.4, top); arrow(168, 735, -PI / 2);   // el del oeste cruza al tejado de la terminal
  // cubierta: lucernario con rampas a los dos lados y H; el resto, libre
  ramp(228, 768, 0, 7, 6, 1.8, top, GREY, false); solid(7, 1.8, 22, 0x8ec8dc, 228, 785, top, true, true); ramp(228, 802, PI, 7, 6, 1.8, top, GREY, false); rail([[225.2, 775, top + 2.4], [225.2, 795, top + 2.4]]);
  deco(16, .04, 16, 0x5a5e66, 166, top + .02, 800, 0, false); for (const e of [-3, 3]) deco(1.2, .05, 9, WHITE, 166 + e, top + .05, 800, 0, false); deco(6, .05, 1.2, WHITE, 166, top + .05, 800, 0, false);
  // muelles del avión colgado: rampa, andén y bajada hacia la puerta del otro lado
  ramp(200, 728, 0, 8, 22, 9, 0, GREY, false); solid(8, 9, 8, STEEL, 200, 754, 0, true, true); deco(8.1, .3, 8.1, YEL, 200, 8.9, 754, 0, false, true);
  ramp(200, 855, PI, 8, 21, 9, 0, GREY, false); solid(8, 9, 7, STEEL, 200, 830.5, 0, true, true); deco(8.1, .3, 7.1, YEL, 200, 8.9, 830.5, 0, false, true);
  for (const x of [188.6, 211.4]) deco(.9, .9, 74, YEL, x, 17.4, 793, 0);   // carriles del puente grúa
  deco(110, .02, 134, 0x7fa08e, 200, .045, 788, 0, false); deco(36, .02, 134, 0x96b4a4, 200, .06, 788, 0, false);   // suelo pintado: pasillo central y bahías
  for (const x of [181.6, 218.4]) deco(.5, .02, 134, YEL, x, .075, 788, 0, false);
  for (const z of [745, 765, 811, 831]) { deco(34, .02, .4, WHITE, 163, .075, z, 0, false); deco(22, .02, .4, WHITE, 231, .075, z, 0, false); }
  for (let k = 0; k < 8; k++) deco(1.6, .02, 5, k % 2 ? INK : YEL, 194.4 + k * 1.6, .08, 723.5, 0, false);
  // taller por el suelo: motores en sus bancos y barras a los dos lados del pasillo
  for (const x of [176, 226]) rail([[x, 744, 1.3], [x, 832, 1.3]]);
  for (const [x, z] of [[156, 752], [156, 826], [238, 822]]) { solid(4, 4.2, 7, 0xd8dce4, x, z); deco(3.2, 3.2, .3, INK, x, 2.2, z + 3.6, 0, false); deco(1, 1, .5, WHITE, x, 2.2, z + 3.7, 0, false); for (const v of [-2.4, 0, 2.2]) deco(4.1, 4.24, .5, v ? 0x8a92a0 : RED, x, 2.12, z + v, 0, false); deco(2.6, 2.6, 1.6, 0x4a5662, x, 2.2, z - 4.2, 0); for (const v of [-2.4, 2.4]) deco(5, .5, .7, YEL, x, .4, z + v, 0, false); }
  for (const [x, z] of [[166, 746], [234, 838], [164, 838]]) drums(x, z);
  paint(10, 1.2, YEL, 200, 712); arrow(200, 706, 0); arrow(134, 788, PI / 2);

  // ===================== CLASIFICADORA =====================
  const D = SC.top, cx = SC.x, cz = SC.z;
  ramp(cx, 706, 0, 9, 64, D, 0, GREY, false, .8); for (let u = 20; u < 64; u += 14) { const h = D * u / 64 - .8; for (const e of [-1, 1]) solid(.8, h, .8, 0x8a8e96, cx + e * 5, 706 + u); }
  arrow(cx, 700, 0);
  solid(48, .8, 30, 0x6a6e76, cx, cz, D - .8, true, true); deco(47.4, .05, 29.4, 0xb4b8c0, cx, D + .02, cz, 0, false);
  for (const x of [-222.5, -177.5]) for (const z of [772, 798]) { solid(1.4, D - .8, 1.4, 0x8a8e96, x, z); deco(1.5, 1, 1.5, YEL, x, 1, z, 0, false); }
  // cintas de paquetes que suben al piso, una a cada lado de la rampa
  for (const e of [-14, 14]) { const r = belts([[cx + e, 706, 1.1], [cx + e, 712, 1.6], [cx + e, 768, D + .9], [cx + e, 774, D + .7]], 22); Object.assign(r, { label: '¡PAQUETE URGENTE!', comboName: 'PAQUETE', comboPts: 200 }); }
  // tres salidas con su color: azul = terminal (tobogán), verde = pista (tobogán), naranja = vuelta a carga (cinta)
  const gate = (x, z, c, ry) => { const n = Math.abs(Math.cos(ry)) > .5; for (const e of [-1, 1]) deco(.8, 5, .8, c, x + (n ? e * 5 : 0), D + 2.5, z + (n ? 0 : e * 5), 0); deco(n ? 10.8 : .9, 1.2, n ? .9 : 10.8, c, x, D + 5.2, z, 0, true, true); };
  gate(-177, cz, BLUE, PI / 2); ramp(-138, cz, -PI / 2, 8, 38, D, 0, [BLUE, 0x6aaaf0], false, .8);
  gate(-200, 799, GREEN, 0); ramp(-200, 855, PI, 8, 55, D, 0, [GREEN, 0x7ae08a], false, .8);
  gate(-220, 771, ORANGE, 0); Object.assign(belts([[-220, 779, D + .7], [-220, 768, D + .5], [-223, 754, 12.6], [-226, 716, 1.6], [-226, 710, 1.1]], 20), { label: '¡DEVUELTO!', comboName: 'DEVUELTO', comboPts: 200 });
  for (const [x, z, c, w, d] of [[-186, cz, BLUE, 12, 3], [-200, 791, GREEN, 3, 10], [-220, 784, ORANGE, 3, 6]]) deco(w, .04, d, c, x, D + .06, z, 0, false, true);
  for (const e of [-1, 1]) for (const [h, u] of [[11, 14], [7.5, 23]]) { deco(.4, h - .8, .4, 0x8a8e96, -176 + u, (h - .8) / 2, cz + e * 4.2, 0, false); }
  // anillo de cintas a 5,6 m, con dos subidas
  const Q = 40, CR = 8, pts = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= 6; k++) { const a = (a0 + k / 6) * PI / 2; pts.push([cx + sx * (Q - CR) + Math.cos(a) * CR, cz + sz * (Q - CR) + Math.sin(a) * CR, SC.ring]); }
  const loop = belts([...pts, pts[0]], 22, true); Object.assign(loop, { label: '¡CLASIFICADORA!', comboName: 'CLASIFICADORA', comboPts: 250 });
  for (const s of [-1, 1]) {
    const P = [[-34.5, -30, 1.1], [-34.5, -22, 1.6], [-35, 14, SC.ring + .3], [-37.5, 20, SC.ring + .2], [-39.6, 26, SC.ring]].map(([x, z, h]) => [cx + x * s, cz + z * s, h]);
    Object.assign(belts(P, 20), { link: loop, linkName: '¡CLASIFICADORA!', linkCombo: 'CLASIFICADORA' }); arrow(cx - 34.5 * s, cz - 35 * s, s > 0 ? 0 : PI);
  }
  for (const e of [-1, 1]) for (const u of [-27, -9, 9, 27]) { deco(.6, 4.6, .6, 0x8a8e96, cx + e * (Q + 2.6), 2.3, cz + u, 0, false); if (Math.abs(u) > 10) deco(.6, 4.6, .6, 0x8a8e96, cx + u, 2.3, cz + e * (Q + 2.6), 0, false); }
  screen(-178, D + 7, 799, 6); screen(-218, D + 7.5, 799.5, 6);
  // grúa de contenedores: dos pórticos y la viga por la que corre el carro; rampa para subirse al contenedor
  for (const z of [899, 846]) { for (const e of [-1, 1]) solid(1, 25, 1, YEL, HOIST.x + e * 7, z); deco(15, 1.4, 1.2, YEL, HOIST.x, 25.6, z, 0); }
  for (const e of [-1, 1]) { solid(1, 9, 1, YEL, HOIST.x + e * 7, 798, D, true); } deco(15, 1.4, 1.2, YEL, HOIST.x, 25.6, 798, 0);
  for (const e of [-1, 1]) deco(.8, 1, 104, YEL, HOIST.x + e * 2.4, 26.6, 849, 0);
  ramp(HOIST.x, 908, PI, 5, 9.6, HOIST.h, 0, [ORANGE, 0xffa050], false); arrow(HOIST.x, 914, PI);
  for (const x of [-250, -234, -218, -170, -158]) deco(.4, .02, 46, YEL, x, .05, 872, 0, false); for (let k = 0; k < 10; k++) deco(9, .02, 1.2, k % 2 ? INK : GREEN, -200, .05, 858 + k * 1.2, 0, false);
  // patio de contenedores: subida, pasillo alto con barra en los dos cantos y pilas para wallride
  const CC = [RED, BLUE, GREEN, ORANGE, 0x8a3ab0, 0x2ea88a];
  const stack = (x, z, n, k) => { for (let i = 0; i < n; i++) { solid(5, 2.6, 12, CC[(i * 2 + k) % 6], x, z, i * 2.6, true, true); for (let v = -4; v <= 4; v += 2) deco(5.08, 2.2, .3, 0x2a2a36, x, i * 2.6 + 1.3, z + v, 0, false); } };
  ramp(-242, 834, 0, 5, 14, 5.2, 0, GREY, false); stack(-242, 854.1, 2, 0); stack(-242, 866.2, 2, 3); for (const e of [-1, 1]) rail([[-242 + e * 2.2, 849, 5.8], [-242 + e * 2.2, 871.5, 5.8]]);
  stack(-226, 878, 3, 1); stack(-256, 880, 4, 2); stack(-150, 838, 3, 4); stack(-150, 852, 2, 5);
  for (const [x, z] of [[-164, 866], [-228, 846], [-166, 720], [-238, 716]]) pallets(x, z);
}

export function makeYardLife(H) {
  const HG = up(HANGAR, 'z0', 'z1'), PLANE = up(HUNG, 'a', 'b'), LIFT = up(HOIST, 'z0', 'z1');   // aquí, en coordenadas del mundo
  const { world, part, glow, BOX, bake, boxes, sfx, S } = H, { body, copies } = bodyKit(H);
  const P = (g, w, h, d, c, x, y, z, hull, m) => part(g, w, h, d, c, x, y, z, hull, m);
  // puertas: dos hojas por puerta que suben una detrás de otra
  const LH = HG.door / 2, leaf = copies(4, g => { P(g, DOOR.w, LH, .6, 0xb8c0c8, 0, LH / 2, 0); for (let x = -38; x <= 38; x += 9.5) P(g, .5, LH - .4, .7, 0x7a8a96, x, LH / 2, 0, false); P(g, DOOR.w, .5, .72, YEL, 0, .3, 0, false); P(g, DOOR.w - 6, 1.2, .66, GLASS, 0, LH - 1.8, 0, false); });
  const doors = [[HG.z0 + 1.5, -1], [HG.z1 - 1.5, 1]].map(([z, s], n) => ({ z, k: 0, up: false, box: [0, 1].map(i => { const b = { x: DOOR.x, z: z + s * (i ? .4 : -.4), hw: DOOR.w / 2, hd: .3, h: LH, dyn: true, floor: false }; boxes.push(b); return { b, id: n * 2 + i, i }; }) }));
  const setDoor = d => { for (const { b, id, i } of d.box) { const y = i ? LH + d.k * LH : d.k * HG.door; b.y0 = y > .3 ? y : 0; b.h = y + LH; leaf.set(id, b.x, b.z, 0, y); } };
  // avión colgado del puente grúa
  const crane = copies(1, g => {
    const T = PLANE.y; P(g, 4.2, 4.2, 25, WHITE, 0, T - 2.1, -1); P(g, 3.4, 3.4, 2.4, WHITE, 0, T - 2.3, 12.6); P(g, 4.28, .6, 25, ORANGE, 0, T - 3, -1, false); P(g, 4.28, .45, 22, GLASS, 0, T - 1.5, -1, false); P(g, 2.6, .6, .3, GLASS, 0, T - 1.2, 13.4, false);
    for (const s of [-1, 1]) { P(g, 6, .5, 5, WHITE, s * 5, T - 2.65, 0); P(g, 2, 2, 4, 0xd8dce4, s * 6, T - 4, 1.4); P(g, .6, 4.4, 3, ORANGE, s * 4.6, T + 1.2, -11.6); for (const z of [-7, 7]) P(g, .14, 17 - T, .14, INK, s * 2.3, (17 + T) / 2, z, false); }
    P(g, 9, .4, 2.6, WHITE, 0, T - .7, -11.6); P(g, .22, .22, 22, YEL, 0, T + .5, 0, true); for (let z = -10; z <= 10; z += 5) P(g, .18, .5, .18, 0x4a4a56, 0, T + .25, z, false);
    for (const z of [-7, 7]) P(g, 23.6, 1.2, 1.4, YEL, 0, 17.4, z); P(g, 1, .6, 1, 0xffb020, 9, 18.3, 7, false, glow(0xffb020));
  });
  const plane = body({ decks: [[0, -14, 0, 4.2, 27.4, 0, PLANE.y], [2, 0, PI / 2, 5, 6, 0, PLANE.y - 2.4], [-2, 0, -PI / 2, 5, 6, 0, PLANE.y - 2.4]], bars: [[[[0, PLANE.y + .5, -11], [0, PLANE.y + .5, 11]], { label: '¡AVIÓN COLGADO!', comboName: 'AVIÓN COLGADO', comboPts: 300, steady: .7 }]], hit: [[0, -1, 4.2, 25, PLANE.y - .1, 4.1]] });
  // contenedor de la grúa y su carro con cables
  const box = copies(1, g => { P(g, 4.8, 2.6, 12, 0x2ea88a, 0, LIFT.h - 1.3, 0); for (let z = -5; z <= 5; z += 2) P(g, 4.88, 2.2, .3, 0x1a6a58, 0, LIFT.h - 1.3, z, false); P(g, 4.9, .25, .4, YEL, 0, LIFT.h, 5.9, false, glow(YEL)); P(g, 4.9, .25, .4, YEL, 0, LIFT.h, -5.9, false, glow(YEL)); });
  const trolley = copies(1, g => { P(g, 7, 1.4, 5, STEEL, 0, 27.6, 0); P(g, .8, .6, .8, 0xffb020, 0, 28.6, 0, false, glow(0xffb020)); });
  const cables = new THREE.InstancedMesh(BOX, H.mat(INK), 4); cables.userData.dyn = cables.userData.noMini = true; cables.frustumCulled = false; world.add(cables);
  const cont = body({ decks: [[0, -6, 0, 4.8, 12, 0, LIFT.h]], hit: [[0, 0, 4.8, 12, LIFT.h - .05, 2.6]] }), _m = new THREE.Matrix4();
  const sm = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }, J = { t: 0 }, PP = 26, PL = 34;
  const planeAt = t => { t %= PP; return PLANE.a + (PLANE.b - PLANE.a) * (sm((t - 7) / 6) - sm((t - 20) / 6)); };   // 7 s en cada muelle y 6 de viaje
  const liftAt = t => { t %= PL; const up = sm((t - 8) / 6) - sm((t - 28) / 5), go = sm((t - 12) / 7) - sm((t - 24) / 6); return [(SC.top - LIFT.h + .1) * up, LIFT.z0 + (LIFT.z1 - LIFT.z0) * go]; };   // 8 s en el suelo, sube, viaja, 5 s en el piso y vuelve
  function place(dt, rider) {
    const z = planeAt(J.t); plane.place(PLANE.x, z, 0, dt, rider); crane.set(0, PLANE.x, z, 0);
    const [y, cz] = liftAt(J.t); cont.place(LIFT.x, cz, 0, dt, rider, y); box.set(0, LIFT.x, cz, 0, y); trolley.set(0, LIFT.x, cz, 0);
    const a = y + LIFT.h, b = 27; [[-2, -4], [2, -4], [-2, 4], [2, 4]].forEach(([x, w], i) => { _m.makeScale(.14, b - a, .14).setPosition(LIFT.x + x, (a + b) / 2, cz + w); cables.setMatrixAt(i, _m); }); cables.instanceMatrix.needsUpdate = true;
    for (const d of doors) setDoor(d);
  }
  place(0);
  return {
    J, doors, plane, cont, planeAt, liftAt,
    update(dt, live) {
      const s = S(); J.t = (J.t + dt) % (PP * PL);
      for (const d of doors) { const near = !!s && Math.abs(s.x - DOOR.x) < 75 && Math.abs(s.z - d.z) < 62; if (near !== d.up) { d.up = near; if (live) sfx('bell', DOOR.x, 6, d.z); } d.k = Math.max(0, Math.min(1, d.k + (near ? dt / 1.1 : -dt / 2.5))); }
      place(dt, live ? s : null);
    },
    snap(a) { a.push(J.t, doors[0].k, doors[1].k); }, show(w, i) { J.t = w[i]; doors[0].k = w[i + 1]; doors[1].k = w[i + 2]; place(0); return i + 3; },
  };
}
