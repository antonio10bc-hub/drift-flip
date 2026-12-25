// Drift Flip · CONVOYES DEL AEROPUERTO (DISENO.md §12.1), en coordenadas del mundo. Tres aviones ruedan en fila por la plataforma, cada uno con su
// camión escalera detrás: se sube por la cola, el lomo te engancha y al salir por el morro caes en la escalera del siguiente. En llegadas, un tren de
// autobuses con el techo corrido (y rampa detrás) da vueltas con los taxis. Y la pasarela de embarque gira. Todo lo que se mueve lleva sus suelos
// como superficies que giran con él, y a quien va encima se lo llevan.
import * as THREE from 'three';
import { AIR_DZ } from '../city/city-grid.js';
import { makeMoverRail } from '../city/map-kit.js';

const YEL = 0xf2c230, WHITE = 0xf0f2f4, INK = 0x0f0f1b, RED = 0xd83a4a, BLUE = 0x3a8ae8, GLASS = 0x2a3a5a;
const D2R = Math.PI / 180;

// circuito rectangular de esquinas redondas: punto y rumbo a s metros
export function loop(x0, x1, z0, z1, R) {
  const a = x1 - x0 - 2 * R, b = z1 - z0 - 2 * R, q = R * Math.PI / 2, len = 2 * (a + b) + 4 * q, P = [];
  let s = 0; for (const [L, x, z, yaw, cx, cz] of [[a, x0 + R, z0, 90, x1 - R, z0 + R], [b, x1, z0 + R, 0, x1 - R, z1 - R], [a, x1 - R, z1, -90, x0 + R, z1 - R], [b, x0, z1 - R, 180, x0 + R, z0 + R]]) { P.push({ s, L, x, z, yaw: yaw * D2R, cx, cz }); s += L + q; }
  return { len, at(s, o) {
    s = ((s % len) + len) % len; const p = P.findLast(p => s >= p.s), u = s - p.s;
    if (u <= p.L) { o.yaw = p.yaw; o.x = p.x + Math.sin(p.yaw) * u; o.z = p.z + Math.cos(p.yaw) * u; return o; }
    const y = p.yaw - (u - p.L) / R; o.yaw = y; o.x = p.cx - Math.cos(y) * R * -1; o.z = p.cz + Math.sin(y) * R * -1; return o;
  } };
}

// piezas para montar cosas que se mueven (las usa también src/airport/air-yards.js): body = suelos, barras y cajas que giran y suben juntos y llevan a quien va encima; copies = modelo instanciado
export function bodyKit({ world, part, BOX, bake, railPath, rails, boxes, surfs, drawPoly, mat, RAIL, HULL }) {
  const { moverRail, placeRail } = makeMoverRail(railPath, rails, drawPoly, { r: mat(RAIL), i: HULL, s: mat(0x2a2a36) });
  // cuerpo que se mueve: decks = suelos [x, z, giro, ancho, largo, desnivel, altura, desde el suelo], bars = barras, hit = cajas [x, z, ancho, largo, alto, grosor si va en alto]
  function body({ decks = [], bars = [], hit = [] }) {
    const D = decks.map(([x, z, ry, w, L, dh, b, solid]) => { const s = { k: 'k', x: 0, z: 0, yaw: 0, w, L, H: dh, b, end: L, s: 0, c: 1, dyn: true, hang: !solid, lx: x, lz: z, ry }; surfs.push(s); return s; });
    const Rl = bars.map(([pts, opt]) => { const g = new THREE.Group(), r = moverRail(g, pts, opt); return r; });
    const Bx = hit.map(([x, z, w, L, h, y1]) => { const b = { h0: h, y1, x: 0, z: 0, hw: w / 2, hd: L / 2, h, dyn: true, floor: false, lx: x, lz: z, w, L }; boxes.push(b); return b; });
    const at = { x: 0, z: 0, yaw: 0, y: 0 }; for (const q of D) q.b0 = q.b;
    const under = s => { if (!s.grounded || s.grind) return false; for (const q of D) { const dx = s.x - q.x, dz = s.z - q.z, u = dx * q.s + dz * q.c, v = dx * q.c - dz * q.s; if (u >= 0 && u <= q.end && Math.abs(v) <= q.w / 2 && Math.abs(s.y - q.b - q.H * u / q.L) < .6) return true; } return false; };
    return { at, bars: Rl, decks: D, place(x, z, yaw, dt, rider, y = 0) {
      const c = Math.cos(yaw), n = Math.sin(yaw);
      if (rider && dt > 0 && under(rider)) {   // viaja con el cuerpo, giro incluido
        const c0 = Math.cos(at.yaw), n0 = Math.sin(at.yaw), dx = rider.x - at.x, dz = rider.z - at.z, lx = dx * c0 - dz * n0, lz = dx * n0 + dz * c0, dy = Math.atan2(Math.sin(yaw - at.yaw), Math.cos(yaw - at.yaw));
        rider.y += y - at.y; rider.x = x + lx * c + lz * n; rider.z = z - lx * n + lz * c; if (Math.abs(dy) < .2) { rider.yaw += dy; const vx = rider.vx, vz = rider.vz, k = Math.cos(dy), m = Math.sin(dy); rider.vx = vx * k + vz * m; rider.vz = vz * k - vx * m; }
      }
      at.x = x; at.z = z; at.yaw = yaw; at.y = y;
      for (const s of D) { s.b = s.b0 + y; s.x = x + s.lx * c + s.lz * n; s.z = z - s.lx * n + s.lz * c; s.yaw = yaw + s.ry; s.s = Math.sin(s.yaw); s.c = Math.cos(s.yaw); }
      for (const r of Rl) placeRail(r, x, y, z, yaw, dt);
      for (const b of Bx) { if (b.y1) { b.h = b.h0 + y; b.y0 = b.h - b.y1; } b.x = x + b.lx * c + b.lz * n; b.z = z - b.lx * n + b.lz * c; const e = Math.abs(c), f = Math.abs(n), k = Math.min(e, f) > .1; b.off = k; b.hw = (e > f ? b.w : b.L) / 2; b.hd = (e > f ? b.L : b.w) / 2; }   // en la curva, las cajas (rectas) se apagan
    } };
  }
  // un modelo repetido: una malla instanciada por material
  const _m = new THREE.Matrix4(), _M = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _1 = new THREE.Vector3(1, 1, 1);
  function copies(n, make) {
    const g = new THREE.Group(); make(g); bake(g, { geo: BOX }); g.updateMatrixWorld(true); const L = [];
    g.traverse(o => { if (!o.isMesh) return; const m = new THREE.InstancedMesh(o.geometry, o.material, n); m.userData.dyn = m.userData.noMini = true; m.frustumCulled = false; m.renderOrder = o.renderOrder; L.push([m, o.matrixWorld.clone()]); world.add(m); });
    return { set(i, x, z, yaw, y = 0, pitch = 0) { _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(pitch, yaw, 0, 'YXZ')), _1); for (const [m, b] of L) { m.setMatrixAt(i, _M.multiplyMatrices(_m, b)); m.instanceMatrix.needsUpdate = true; } } };
  }
  return { body, copies };
}

export function makeConvoys(H) {
  const { world, part, glow, BOX, bake, railPath, rails, boxes, surfs, drawPoly, mat, RAIL, HULL, sfx, anchors, S } = H;
  const P = (g, w, h, d, c, x, y, z, hull, m) => part(g, w, h, d, c, x, y, z, hull, m);
  const wheels = (g, zs, x) => { for (const z of zs) for (const s of [-1, 1]) P(g, .4, .9, .9, INK, s * x, .45, z, false); };
  const { body, copies } = bodyKit(H);

  // ---------- AVIONES RODANDO ----------
  const NP = 3, STEP = 51, VP = 8.5, PL = loop(-40, 120, 840 + AIR_DZ, 920 + AIR_DZ, 21), TOP = 5.6;
  const planeModel = copies(NP, g => {
    P(g, 4.2, 4.2, 25, WHITE, 0, 3.5, 0); P(g, 3.6, 3.6, 2.6, WHITE, 0, 3.3, 13.6); P(g, 2.4, 2.4, 1.8, WHITE, 0, 3.1, 15.4); P(g, 2.6, .6, .3, GLASS, 0, 4.4, 14.9, false);
    P(g, 4.28, .6, 25, 0x2ea88a, 0, 2.6, 0, false); P(g, 4.28, .45, 22, GLASS, 0, 4.1, 0, false); P(g, 13, .4, 2.8, WHITE, 0, 4.9, -11);
    for (const s of [-1, 1]) {
      P(g, .6, 4.6, 3.4, 0x2ea88a, s * 6.2, 7, -11.2); for (let k = 0; k < 3; k++) P(g, 3.1, .5, 6 - k * 1.4, k === 2 ? 0x2ea88a : WHITE, s * (3.6 + k * 3), 2.85, 1 - k * 1.6);
      P(g, 2, 2, 4, 0xd8dce4, s * 5.4, 1.6, 2.4); P(g, 1.5, 1.5, .2, INK, s * 5.4, 1.6, 4.45, false); P(g, .8, 1.4, 1.4, INK, s * 1.6, .7, -2, false);
    }
    P(g, .4, 1.4, .8, INK, 0, .7, 11, false); P(g, .22, .22, 23.5, YEL, 0, TOP + .5, -.75, true); for (let z = -11; z <= 10; z += 5) P(g, .18, .5, .18, 0x4a4a56, 0, TOP + .25, z, false);
    for (const s of [-1, 1]) { const b = P(g, .22, .22, 9.2, YEL, s * 6.9, 3.6, -1.6, true); b.rotation.y = s * -1.12; }
    // camión escalera: sube desde el suelo hasta la cola
    for (let i = 0; i < 10; i++) { const h = (i + .6) / 10 * TOP; P(g, 3.6, h, 1.32, i % 2 ? 0xd8dce4 : 0xb8bcc4, 0, h / 2, -25.4 + i * 1.3, true); }
    for (const s of [-1, 1]) P(g, .15, .15, 13.6, YEL, s * 1.9, TOP / 2 + .5, -19.5, false).rotation.x = -Math.atan(TOP / 13);
    P(g, .5, .35, .5, 0xffb020, 0, TOP + 3.6, -11, false, glow(0xffb020));
  });
  const planes = Array.from({ length: NP }, (_, i) => ({ i, o: {}, b: body({
    decks: [[0, -26, 0, 3.6, 13, TOP, 0, true], [0, -13, 0, 4.2, 26, 0, TOP], [2, 1, Math.PI / 2, 5, 9.3, 0, 3.1], [-2, 1, -Math.PI / 2, 5, 9.3, 0, 3.1]], hit: [[0, 2.5, 4.2, 25, 5.5]],
    bars: [[[[0, TOP + .5, -12.5], [0, TOP + .5, 11]], { label: '¡AVIÓN RODANDO!', comboName: 'AVIÓN RODANDO', comboPts: 250, steady: .8 }], ...[-1, 1].map(s => [[[s * 2.8, 3.6, .4], [s * 11, 3.6, -3.6]], { label: '¡ALA!', comboName: 'ALA', comboPts: 200 }])] }) }));

  // ---------- TREN DE AUTOBUSES Y TAXIS ----------
  const BL = loop(-100, 100, 432 + AIR_DZ, 448 + AIR_DZ, 8), NB = 3, BLEN = 13.5, VB = 8, RT = 3.4;
  const busModel = copies(NB, g => {
    P(g, 3, 2.8, 12, 0x3a8ae8, 0, 2, 0); P(g, 3.06, 1, 11, GLASS, 0, 2.4, 0, false); P(g, 3.06, .3, 12.04, WHITE, 0, 1.3, 0, false); P(g, 2.7, 2.4, 1.6, INK, 0, 1.95, 6.7, false);
    P(g, .22, .22, BLEN, YEL, 0, RT + .5, .75, true); for (const z of [-5, -1, 3, 7]) P(g, .18, .5, .18, 0x4a4a56, 0, RT + .25, z, false); wheels(g, [-4, 4], 1.45);
  });
  const truckModel = copies(1, g => { for (let i = 0; i < 8; i++) { const h = (i + .6) / 8 * RT; P(g, 3, h, 1.28, i % 2 ? 0xffa050 : 0xff8a30, 0, h / 2, -4.4 + i * 1.25); } for (const s of [-1, 1]) P(g, .15, .15, 10.6, YEL, s * 1.6, RT / 2 + .4, 0, false).rotation.x = -Math.atan(RT / 10); wheels(g, [2, 4], 1.55); });
  const NT = 5, taxiModel = copies(NT, g => { P(g, 2.1, .8, 4.4, YEL, 0, .8, 0); P(g, 1.9, .65, 2.3, GLASS, 0, 1.45, -.2); P(g, 2.14, .25, 4.42, INK, 0, .8, 0, false); P(g, .9, .35, .5, WHITE, 0, 1.95, -.2, false, glow(WHITE)); wheels(g, [-1.4, 1.4], 1); });
  const buses = Array.from({ length: NB }, (_, i) => ({ i, o: {}, b: body({ decks: [[0, -6, 0, 3, i < NB - 1 ? BLEN + .3 : 12, 0, RT]], hit: [[0, 0, 3, 12, 3]],
    bars: [[[[0, RT + .5, -6], [0, RT + .5, i < NB - 1 ? BLEN - 6.2 : 5.5]], { label: '¡TREN DE AUTOBUSES!', comboName: 'AUTOBÚS', comboPts: 200, steady: .8 }]] }) }));
  buses.forEach((c, i) => { if (i < NB - 1) Object.assign(c.b.bars[0], { link: buses[i + 1].b.bars[0], linkName: '¡TREN DE AUTOBUSES!', linkCombo: 'AUTOBÚS' }); });   // de un autobús al siguiente sin soltarse
  const truck = { o: {}, b: body({ decks: [[0, -5, 0, 3, 10.2, RT, 0, true]] }) };
  const taxis = Array.from({ length: NT }, (_, i) => ({ i, o: {}, s: 0, v: VB, b: body({ hit: [[0, 0, 2.1, 4.4, 1.5]] }) }));

  // ---------- PASARELA QUE GIRA ----------
  const A = anchors.find(a => a.type === 'bridge'), AL = 21, armG = new THREE.Group(); armG.userData.dyn = true; world.add(armG);
  P(armG, 3.6, 2.6, AL, 0xc8ccd4, 0, 4.7, 3 + AL / 2); P(armG, 3.7, .5, AL + .1, BLUE, 0, 5.2, 3 + AL / 2, false); P(armG, 3.64, .7, AL - 2, GLASS, 0, 4.4, 3 + AL / 2, false);
  for (let i = 0; i < 4; i++) { const h = (i + .6) * .28; P(armG, 3.6, h, 1.05, YEL, 0, 6 + h / 2, 3 + AL - 3.6 + i); }
  P(armG, 1, 3.4, 1, 0x5a5e66, 0, 1.7, 19); for (const s of [-1, 1]) P(armG, .6, 1.4, 1.4, INK, s * 1.3, .7, 19, false); P(armG, .5, .4, .5, 0xffb020, 1.5, 6.3, 5, false, glow(0xffb020));
  P(armG, .22, .22, 14, YEL, 1.5, 6.6, 11, true); for (const z of [4.5, 11, 17.5]) P(armG, .18, .6, .18, 0x4a4a56, 1.5, 6.3, z, false); bake(armG, { geo: BOX });
  const arm = body({ decks: [[0, 0, 0, 3.6, 3 + AL - 4, 0, 6], [0, 3 + AL - 4, 0, 3.6, 4, 1.1, 6]], bars: [[[[1.5, 6.6, 4], [1.5, 6.6, 18]], { label: '¡PASARELA!', comboName: 'PASARELA', comboPts: 200 }]], hit: [[0, 19, 1, 1, 3.4]] });
  const armYaw = t => { const k = Math.max(-1, Math.min(1, 1.7 * Math.sin(t * .42))); return A.yaw + A.d * (.5 + .5 * k); };

  const J = { p: 60, b: 0, t: 0, vp: VP, vb: VB, honk: 0 };
  taxis.forEach((c, i) => { c.s = -75 - i * 62; });
  // tráfico que frena: hueco (m) hasta el coche del jugador si está delante, en el suelo
  const gapTo = (o, front, s) => { const dx = s.x - o.x, dz = s.z - o.z, u = dx * Math.sin(o.yaw) + dz * Math.cos(o.yaw), v = dx * Math.cos(o.yaw) - dz * Math.sin(o.yaw); return u > 0 && Math.abs(v) < 3 && s.y < 2 ? u - front - 2.6 : 1e9; };
  function place(dt, rider) {
    for (const c of planes) { PL.at(J.p - c.i * STEP, c.o); c.b.place(c.o.x, c.o.z, c.o.yaw, dt, rider); planeModel.set(c.i, c.o.x, c.o.z, c.o.yaw); }
    for (const c of buses) { BL.at(J.b - (NB - 1 - c.i) * BLEN, c.o); c.b.place(c.o.x, c.o.z, c.o.yaw, dt, rider); busModel.set(c.i, c.o.x, c.o.z, c.o.yaw); }
    BL.at(J.b - (NB - 1) * BLEN - 11.1, truck.o); truck.b.place(truck.o.x, truck.o.z, truck.o.yaw, dt, rider); truckModel.set(0, truck.o.x, truck.o.z, truck.o.yaw);
    for (const c of taxis) { BL.at(J.b + c.s, c.o); c.b.place(c.o.x, c.o.z, c.o.yaw, dt); taxiModel.set(c.i, c.o.x, c.o.z, c.o.yaw); }
    const y = armYaw(J.t); armG.position.set(A.x, 0, A.z); armG.rotation.y = y; arm.place(A.x, A.z, y, dt, rider);
  }
  place(0);
  return {
    J, planes, buses, taxis, truck, arm,
    update(dt, live) {
      const s = S(); J.t += dt; J.honk -= dt; let gb = 1e9, gp = 1e9;
      if (live && s) { for (const c of planes) gp = Math.min(gp, gapTo(c.o, 16.4, s)); gb = gapTo(buses[NB - 1].o, 6.5, s); for (const c of taxis) gb = Math.min(gb, gapTo(c.o, 2.2, s)); }
      J.vb += (VB * Math.max(0, Math.min(1, (gb - 1) / 8)) - J.vb) * Math.min(1, dt * 4); if (gb < 5 && J.honk <= 0) { J.honk = 5; sfx('horn', s.x, 2, s.z); }
      J.b = (J.b + J.vb * dt) % BL.len; J.vp += (VP * Math.max(0, Math.min(1, (gp - 1) / 8)) - J.vp) * Math.min(1, dt * 3); J.p = (J.p + J.vp * dt) % PL.len; place(dt, live ? s : null);
    },
    near: L => [...buses, ...taxis].filter(c => Math.hypot(c.o.x - L.x, c.o.z - L.z) < 90).map((c, i) => ({ id: 60 + i, x: c.o.x, z: c.o.z, v: J.vb, tow: false })),
    markers: () => planes.map(c => [c.o.x, c.o.z, '#5ad0b0']),
    snap(a) { a.push(J.p, J.b, J.t); }, show(w, i) { J.p = w[i]; J.b = w[i + 1]; J.t = w[i + 2]; place(0); return i + 3; },
  };
}
