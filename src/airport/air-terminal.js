// Drift Flip · LA TERMINAL VIVA (DISENO.md §12.1): la gran cinta de equipajes que da la vuelta al carrusel por dentro del edificio,
// los toboganes de evacuación y el mirador de la cubierta, y los vehículos de rampa que circulan por las calles de rodaje de alrededor.
import * as THREE from 'three';
import { AIR_DZ } from '../city/city-grid.js';
import { rig } from '../core/rig.js';

const YEL = 0xf2c230, WHITE = 0xf0f2f4, INK = 0x0f0f1b, ORANGE = 0xff8a30;
const SUIT = [0xd83a4a, 0x3a8ae8, 0xf2c230, 0x5ad06a, 0xe86a8a, 0x2a2a36, 0xff8a30, 0x8a3ab0, 0x2ea88a];
const LOOP_H = 7.2, LQ = 40, CR = 8;

// ---- lo construido (coordenadas propias del aeropuerto, antes de girarlo) ----
export function buildTerminal(K) {
  const { solid, deco, rail, rails, railPath, W, ramp, roofBox, arrow, ROOF, setT, belts } = K;
  setT(0, 0, 0, 1);
  // LA GRAN CINTA: anillo a 7 m sobre las cuatro calles interiores, colgado de la cubierta. La barra va por el centro y las maletas a los lados
  const pts = []; for (const [cx, cz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= 6; k++) { const a = (a0 + k / 6) * Math.PI / 2; pts.push([cx * (LQ - CR) + Math.cos(a) * CR, cz * (LQ - CR) + Math.sin(a) * CR]); }
  railPath(pts.map(([x, z]) => [...W(x, z), LOOP_H]), true, true); const loop = rails.at(-1);
  Object.assign(loop, { lift: 24, metal: true, steady: .5, bag: true, label: '¡CINTA DE EQUIPAJES!', comboName: 'CINTA DE EQUIPAJES', comboPts: 250 });
  const L = (LQ - 4) * 2, y0 = LOOP_H - 1.1;
  for (const s of [-1, 1]) {
    solid(4.8, .5, L, 0x5a5e66, s * LQ, 0, y0, true, true); solid(L, .5, 4.8, 0x5a5e66, 0, s * LQ, y0, true, true);
    deco(4.2, .06, L, 0x1a1a24, s * LQ, y0 + .53, 0, 0, false); deco(L, .06, 4.2, 0x1a1a24, 0, y0 + .53, s * LQ, 0, false);
    for (const e of [-1, 1]) {
      deco(.2, .5, L, YEL, s * LQ + e * 2.4, y0 + .4, 0, 0, false); deco(L, .5, .2, YEL, 0, y0 + .4, s * LQ + e * 2.4, 0, false);
      solid(7.6, .5, 7.6, 0x5a5e66, s * (LQ - 1.4), e * (LQ - 1.4), y0, true, true); deco(7, .06, 7, 0x1a1a24, s * (LQ - 1.4), y0 + .53, e * (LQ - 1.4), 0, false);
      for (const u of [-24, 24]) { deco(.18, ROOF.y0 - y0, .18, 0x8a92a0, s * LQ + e * 2.5, (ROOF.y0 + y0) / 2, u, 0, false); deco(.18, ROOF.y0 - y0, .18, 0x8a92a0, u, (ROOF.y0 + y0) / 2, s * LQ + e * 2.5, 0, false); }
    }
  }
  // dos subidas a la cinta desde los cruces interiores: desembocan en el anillo y siguen por él
  for (const s of [-1, 1]) {
    const P = [[-34.5, -30, 1.1], [-34.5, -22, 1.6], [-35, 14, LOOP_H + .3], [-37.5, 20, LOOP_H + .2], [-39.6, 26, LOOP_H]].map(([x, z, h]) => [x * s, z * s, h]);
    const r = belts(P, 22); Object.assign(r, { link: loop, linkName: '¡CINTA DE EQUIPAJES!', linkCombo: 'CINTA DE EQUIPAJES' });
    arrow(-34.5 * s, -34 * s, s > 0 ? 0 : Math.PI);
  }
  // TOBOGANES DE EVACUACIÓN: bajada rodando de la cubierta a la calle, uno por lado
  const { top } = ROOF;
  for (const s of [-1, 1]) {
    solid(8, .6, 12, ORANGE, s * 130, s * 26, top - .6, true, true); deco(8.1, .3, 12.1, YEL, s * 130, top - .15, s * 26, 0, false, true);
    ramp(s * 130.4, s * -26, s > 0 ? 0 : Math.PI, 6.2, 46, top, 0, [ORANGE, 0xffa050], false, .8);
    for (const u of [12, 24, 36]) { const h = top * u / 46 - .8; for (const e of [-3.3, 3.3]) deco(.3, h + 1.5, .3, 0xffa050, s * 130.4 + e, (h + 1.5) / 2, s * (-26 + u), 0, false); }
    arrow(s * 118, s * 26, s * Math.PI / 2);
  }
  // MIRADOR: terraza en el borde que da a la ciudad, con subida por los dos lados, prismáticos y barra en la barandilla
  roofBox(0, 105, 26, 9, 1.8, 0xd0d6de);
  for (const s of [-1, 1]) ramp(s * 21, 105, -s * Math.PI / 2, 8, 8, 1.8, top, [0xc8ccd4, 0xb8bcc4], false);
  rail([[-12, 108.8, top + 2.4], [12, 108.8, top + 2.4]], true); for (let x = -12; x <= 12; x += 6) deco(.16, .6, .16, 0x4a4a56, x, top + 2, 108.8, 0, false);
  for (const x of [-9, 0, 9]) { deco(.3, 1.2, .3, 0x5a5e66, x, top + 2.4, 107, 0); deco(.8, .6, 1.1, 0x3a8ae8, x, top + 3.1, 107.1, 0); }
}

// ---- lo que se mueve: maletas y vehículos (coordenadas del mundo) ----
const ZC = 640 + AIR_DZ, RING = 120, RC = 14, SIDE = (RING - RC) * 2, ARC = RC * Math.PI / 2, LAP = 4 * (SIDE + ARC);
function ringAt(s, o) {   // anillo de calles alrededor de la terminal: punto y rumbo en el eje
  s = ((s % LAP) + LAP) % LAP; const k = s / (SIDE + ARC) | 0, u = s - k * (SIDE + ARC), a = k * Math.PI / 2; let x, z, t;
  if (u < SIDE) { x = RING; z = -SIDE / 2 + u; t = 0; } else { t = (u - SIDE) / RC; x = RING - RC + Math.cos(t) * RC; z = RING - RC + Math.sin(t) * RC; }
  const c = Math.cos(a), n = Math.sin(a); o.x = x * c - z * n; o.z = ZC + x * n + z * c; const b = a + t; o.yaw = Math.atan2(-Math.sin(b), Math.cos(b)); return o;
}
export function makeTerminalLife(H) {
  const { world, part, glow, BOX, bake, boxes, rails, railAt, mat, S } = H;
  // maletas: una sola malla instanciada sobre todas las cintas marcadas (r.bag)
  const paths = rails.filter(r => r.bag), bags = [];
  for (const r of paths) for (let s = 3, i = 0; s < r.len - 2; s += 5.2, i++) bags.push({ r, s: s + (i * 7 % 5) * .4, side: i & 1 ? 1.55 : -1.55, w: .8 + (i * 13 % 7) * .06, h: .55 + (i * 11 % 5) * .09, d: 1 + (i * 5 % 6) * .1, c: SUIT[i * 5 % SUIT.length], ry: ((i * 17) % 9 - 4) * .08 });
  const im = new THREE.InstancedMesh(BOX, mat(0xffffff), bags.length); im.userData.dyn = im.userData.noMini = true; im.frustumCulled = false; const col = new THREE.Color(); bags.forEach((b, i) => im.setColorAt(i, col.setHex(b.c))); world.add(im);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  // vehículos de rampa
  const P = (g, w, h, d, c, x, y, z, hull, m) => part(g, w, h, d, c, x, y, z, hull, m);
  const wheels = (g, zs, x = 1) => { for (const z of zs) for (const s of [-1, 1]) P(g, .35, .8, .8, INK, s * x, .4, z, false); };
  const lamp = g => P(g, .5, .3, .3, 0xffb020, 0, 0, 0, false, glow(0xffb020));
  const KIND = {
    bus: { len: 12, w: 3, h: 3.4, make(g) { P(g, 3, 2.9, 12, 0xf4f4f0, 0, 1.95, 0); P(g, 3.06, 1, 11, 0x2a3a5a, 0, 2.3, 0, false); P(g, 3.06, .4, 12.04, 0x3a8ae8, 0, 1.1, 0, false); P(g, 2.4, .25, .1, 0xfff2c0, 0, .9, 6.05, false, glow(0xfff2c0)); wheels(g, [-4, 4], 1.4); } },
    tug: { len: 13, w: 2.2, h: 1.9, make(g) { P(g, 2, 1.1, 2.8, YEL, 0, .85, 4.8); P(g, 1.8, .9, 1.1, 0x2a3a5a, 0, 1.75, 4.4); lamp(g).position.set(0, 2.35, 4.4); wheels(g, [4, 5.7]);
      for (const z of [.6, -3.6]) { P(g, 1.8, .2, 3.4, 0x8a8e96, 0, .7, z); wheels(g, [z - 1.1, z + 1.1], .9); [-1.1, 0, 1.1].forEach((k, i) => P(g, 1.3, .8, .8, SUIT[(i * 2 + (z > 0 ? 1 : 4)) % 9], 0, 1.2, z + k)); P(g, .15, .15, 1, INK, 0, .6, z + 2.1, false); } } },
    fuel: { len: 9, w: 2.6, h: 3.1, make(g) { P(g, 2.5, 2, 6, WHITE, 0, 1.9, -1.4); P(g, 2.56, .5, 6.04, 0xd83a4a, 0, 1.8, -1.4, false); P(g, 2.4, 2.2, 2.2, 0xd83a4a, 0, 1.6, 3.2); P(g, 2.44, .8, 1.4, 0x2a3a5a, 0, 2.1, 3.65, false); lamp(g).position.set(0, 2.9, 3); wheels(g, [-3, -1.2, 3.1], 1.15); } },
    follow: { len: 4.6, w: 2.1, h: 1.7, make(g) { P(g, 2, .8, 4.4, YEL, 0, .75, 0); P(g, 1.8, .7, 2.2, 0x2a3a5a, 0, 1.4, -.2); P(g, 2.02, .3, 1, INK, 0, .8, 1, false); P(g, 1.9, .6, .3, INK, 0, 2.1, -.4); P(g, 1.6, .3, .32, YEL, 0, 2.1, -.4, false, glow(YEL)); wheels(g, [-1.4, 1.4], .95); } },
  };
  const cars = [['bus', 0, 1], ['tug', .25, 1], ['fuel', .52, 1], ['tug', .78, 1], ['follow', .1, -1], ['bus', .36, -1], ['tug', .6, -1], ['fuel', .84, -1]].map(([k, f, dir]) => {
    const T = KIND[k], g = new THREE.Group(); g.userData.dyn = true; world.add(g); T.make(g);
    const box = { x: 0, z: 0, hw: T.w / 2, hd: T.len / 2, h: T.h, floor: k === 'bus', dyn: true }; boxes.push(box); return { ...T, g, box, dir, s: f * LAP, v: 9, o: {} };
  });
  const place = c => { ringAt(c.s, c.o); const f = c.dir > 0 ? 0 : Math.PI, y = c.o.yaw + f; c.x = c.o.x - Math.cos(y) * 5; c.z = c.o.z + Math.sin(y) * 5; c.g.position.set(c.x, 0, c.z); c.g.rotation.y = c.yaw = y;
    const n = Math.abs(Math.sin(y)), m = Math.abs(Math.cos(y)); c.box.x = c.x; c.box.z = c.z; c.box.hw = c.w / 2 * m + c.len / 2 * n * (n > .95 ? 1 : .7); c.box.hd = c.w / 2 * n + c.len / 2 * m * (m > .95 ? 1 : .7); };
  cars.forEach(place); for (const m of rig(cars.map(c => c.g), { parent: world, margin: Infinity })) m.userData.car = true;   // sin textura, como los demás coches
  const J = { t: 0 };
  const bagStep = () => { const V = 5; for (let i = 0; i < bags.length; i++) { const b = bags[i], r = b.r, q = railAt(r, (b.s + J.t * V) % r.len); _p.set(q.x + q.dz * b.side, q.h - .5 + b.h / 2, q.z - q.dx * b.side); _q.setFromEuler(_e.set(-Math.atan(q.dh), Math.atan2(q.dx, q.dz) + b.ry, 0)); im.setMatrixAt(i, _m.compose(_p, _q, _s.set(b.w, b.h, b.d))); } im.instanceMatrix.needsUpdate = true; };
  bagStep();
  return {
    cars,
    update(dt, live) {
      const s = S(); J.t += dt; if (!s || s.z > 330) bagStep();
      for (const c of cars) {
        let gap = 1e9; const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), see = (x, z, m) => { const dx = x - c.x, dz = z - c.z, u = dx * fx + dz * fz; if (u > 0 && Math.abs(dx * fz - dz * fx) < 3) gap = Math.min(gap, u - c.len / 2 - m); };
        if (live && s && s.y < 3) see(s.x, s.z, 2.6);
        for (const o of cars) if (o !== c && o.dir === c.dir) see(o.x, o.z, o.len / 2);
        c.v += (Math.min(9, Math.max(0, (gap - 3) * .8)) - c.v) * Math.min(1, dt * 3); c.s += c.dir * c.v * dt; place(c);
      }
    },
    near: L => cars.filter(c => Math.hypot(c.x - L.x, c.z - L.z) < 90).map((c, i) => ({ id: 40 + i, x: c.x, z: c.z, v: c.v, tow: false })),
    snap(a) { a.push(J.t); for (const c of cars) a.push(c.s); },
    show(w, i) { J.t = w[i++]; for (const c of cars) { c.s = w[i++]; place(c); } bagStep(); return i; },
  };
}
