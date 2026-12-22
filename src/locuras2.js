// Drift Flip · LOCURAS 2: puente levadizo del puerto, ballena, dirigible, monorraíl, torre giratoria, barrio pinball y ascensor imán Apex.
// city.js reserva el sitio (anclas, cajas, vía del tren, canal); aquí se monta lo que se mueve y su lógica.
// Barras móviles: se definen en el marco local del objeto ([x, y, z], z hacia delante) y cada frame se recolocan en el mundo.
import { rig } from './rig.js';
import * as THREE from 'three';
import { seaMesh } from './sea.js';
import { bake } from './bake.js';
import { makeWhale } from './beasts.js';
import { makeMoverRail } from './map-kit.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = t => t * t * (3 - 2 * t);
const angDiff = (a, b) => ((a - b + Math.PI) % TAU + TAU) % TAU - Math.PI;
const D2R = Math.PI / 180;

export function makeLocuras2(H) {
  const { scene, world, part, mat, glow, HULL, BOX, RAIL, railPath, rails, boxes, surfs, kicker, drawPoly, anchors, addCombo, showTrick, pop, sfx, spawn, V, SOUTH_LIMIT, grad, ringPath, pathAt, rnd, waterMat } = H;
  const S = H.S;
  const MT = { r: mat(RAIL), i: HULL, s: mat(0x2a2a36) };
  const dynGroup = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.userData.dyn = true; world.add(g); return g; };
  const turn = (o, a) => { o.rotation.y = a; o.parent.children.at(-1).rotation.y = a; return o; };   // gira una pieza y su contorno (part() añade el contorno justo después)

  // ---------- barras móviles ----------
  const { moverRail, placeRail } = makeMoverRail(railPath, rails, drawPoly, MT);
  // suelos que se mueven (lomo de la ballena, techos del tren): quien está encima viaja con ellos
  const carriers = [];
  function carry(s) {
    if (!s.grounded || s.grind) return;
    for (const c of carriers) { const b = c.box; if (b.off || Math.abs(s.y - b.h) > .45 || Math.abs(s.x - b.x) > b.hw || Math.abs(s.z - b.z) > b.hd) continue; s.x += c.dx; s.z += c.dz; return; }
  }

  // =================== PUENTE LEVADIZO (canal del puerto) ===================
  // Cada 30 s las dos hojas se levantan a 35°: quedan como trampolín (la de tu lado) y rampa de caída (la otra). Si llegas tarde, al agua.
  const CA = anchors.find(a => a.type === 'canal');
  const BRIDGE = CA && (() => {
    const cx = (CA.x0 + CA.x1) / 2, Lf = (CA.x1 - CA.x0) / 2, TH = 35 * D2R;
    const water = (waterMat ? seaMesh : (g, m) => new THREE.Mesh(g, m))(new THREE.PlaneGeometry(CA.x1 - CA.x0, CA.z1 - CA.z0), waterMat || new THREE.MeshToonMaterial({ color: 0x2f78a8, gradientMap: grad }));
    water.rotation.x = -Math.PI / 2; water.position.set(cx, .12, (CA.z0 + CA.z1) / 2); world.add(water);
    const leaves = [1, -1].map(sd => {   // sd = 1: hoja oeste (bisagra en x0, el tablero va hacia +x)
      const hx = sd > 0 ? CA.x0 : CA.x1, piv = dynGroup(hx, 0, CA.bz);
      part(piv, Lf, .45, CA.bw, 0x3b424e, sd * Lf / 2, -.16, 0);
      for (const z of [-CA.bw / 2 + .3, CA.bw / 2 - .3]) {
        part(piv, Lf, .14, .32, 0xf2c230, sd * Lf / 2, .1, z, false);                               // bordes amarillos
        part(piv, Lf, .55, .18, 0x2a303c, sd * Lf / 2, .45, z * 1.04, false);                       // barandilla metálica abatible
      }
      for (let k = 0; k < 3; k++) part(piv, .5, .06, 2.2, 0xe8dca0, sd * (k * 2.6 + 1.2), .09, 0, false);   // raya discontinua
      part(piv, 1.4, 1.8, CA.bw + .6, 0x2c323e, -sd * .7, -.55, 0);                                 // contrapeso de la bisagra
      bake(piv, { geo: BOX });
      const surf = { k: 'k', x: hx, z: CA.bz, yaw: sd * Math.PI / 2, w: CA.bw, L: Lf, H: 0, b: 0, end: Lf, s: sd, c: 0, dyn: true }; surfs.push(surf);
      return { sd, hx, piv, surf };
    });
    // torres marítimas del puente basculante con garita de control, barreras y luces intermitentes
    const lampM = new THREE.MeshBasicMaterial({ color: 0x5a1a1a });
    let ti = 0;
    for (const x of [CA.x0 - 1.5, CA.x1 + 1.5]) for (const z of [CA.bz - CA.bw / 2 - 1.0, CA.bz + CA.bw / 2 + 1.0]) {
      boxes.push({ x, z, hw: .75, hd: .75, h: 8.2, floor: false });
      part(world, 1.8, 1.4, 1.8, 0x464e5a, x, .7, z);                                               // base reforzada
      part(world, 1.25, 6.8, 1.25, 0x5e6674, x, 4.6, z);
      part(world, 1.45, .55, 1.45, 0xf2c230, x, 6.2, z, false);
      part(world, 1.45, .45, 1.45, 0xc83a34, x, 7.6, z, false);
      if (ti === 3) {                                                                               // garita de mando del puente en la torre NE
        part(world, 2.6, 2.2, 2.6, 0xe4e8ee, x + .8, 5.4, z + .8);
        part(world, 2.7, 1.0, 2.7, 0x264c76, x + .8, 5.5, z + .8, false);
      }
      part(world, .85, .85, .85, 0, x, 8.5, z, false, lampM).userData.dyn = true;
      ti++;
    }
    const B = { leaves, t: 6, th: 0, side: 0, warned: false, crossed: false, moved: false };
    B.set = th => { B.th = th; for (const L of leaves) { L.piv.rotation.z = L.sd * th; L.surf.L = L.surf.end = Lf * Math.cos(th); L.surf.H = Lf * Math.sin(th); } };
    const angle = t => t < 18 ? 0 : t < 21 ? smooth((t - 18) / 3) * TH : t < 27 ? TH : smooth(1 - (t - 27) / 3) * TH;
    B.update = (dt, live, s) => {
      const t0 = B.t; B.t = (B.t + dt) % 30; const t = B.t;
      B.set(angle(t));
      lampM.color.setHex(t > 16 && Math.sin(t * 12) > 0 ? 0xff3030 : 0x5a1a1a);
      const d = Math.hypot(s.x - cx, s.z - CA.bz);
      if ((t0 < 18 && t >= 18) || (t0 < 27 && t >= 27)) sfx('bend', cx, 2, CA.bz);   // maquinaria
      if (live && t > 15.5 && t < 18 && !B.warned && d < 110) { B.warned = true; pop('¡EL PUENTE SE ABRE!', '#ff1f3d'); sfx('bell', cx, 7, CA.bz); }
      if (t < 15) B.warned = false;
      const side = Math.sign(s.x - cx) || 1;   // saltar el canal con el puente abierto
      if (live && !s.grounded && B.th > .2 && B.side && side !== B.side && Math.abs(s.z - CA.bz) < CA.bw && !B.crossed) { B.crossed = true; showTrick('¡PUENTE LEVADIZO!', addCombo('PUENTE', 600)); }
      if (s.grounded) B.crossed = false; B.side = side;
    };
    B.onLeaf = (x, z) => leaves.some(L => { const u = (x - L.hx) * L.sd, v = -(z - CA.bz) * L.sd; return u >= 0 && u <= L.surf.end && Math.abs(v) <= CA.bw / 2; });
    B.water = (x, z) => x > CA.x0 && x < CA.x1 && z > CA.z0 && z < CA.z1 && !B.onLeaf(x, z);
    B.resp = vx => vx >= 0 ? { x: CA.x0 - 8, z: CA.bz, yaw: Math.PI / 2 } : { x: CA.x1 + 8, z: CA.bz, yaw: -Math.PI / 2 };
    B.set(0);
    return B;
  })();

  // =================== BALLENA ===================
  // Nada por el canal entre el muelle y los barcos; sale a la superficie un rato: su lomo es suelo y barra, y el chorro te lanza al cielo.
  // Al muelle se le añaden tres trampolines hacia el mar para alcanzarla (o desde la cubierta de los barcos).
  for (const x of [-112, 22, 108]) kicker(x, -276, Math.PI, 6, 5, 2.2);
  const WHALE = (() => {
    const Z = -296, g = dynGroup(0, -7, Z);
    const M = makeWhale({ part, g });   // el dibujo, en src/beasts.js
    const box = { x: 0, z: Z, hw: 9, hd: 2.8, h: 0, floor: true, dyn: true, off: true }; boxes.push(box); carriers.push({ box, dx: 0, dz: 0 });
    const rail = moverRail(g, [[0, 3.1, -8], [0, 3.1, 8]], { label: '¡ENCIMA DE LA BALLENA!', comboName: 'BALLENA', comboPts: 400 }); rail.off = true;
    rig([g], { margin: 6 });
    const W = { g, box, rail, Z, x: -60, dir: 1, ph: 'down', t: 0, y: -7, launched: false, tt: 0 };
    W.place = (dt = 0) => {
      const yaw = W.dir > 0 ? Math.PI / 2 : -Math.PI / 2, bob = W.ph === 'up' ? Math.sin(W.tt * 1.3) * .25 : 0;
      g.position.set(W.x, W.y + bob, Z); g.rotation.y = yaw; M.pose(W.tt);
      box.x = W.x; box.h = W.y + bob + 2.5; box.off = box.h < .4;
      placeRail(rail, W.x, W.y + bob, Z, yaw, dt); rail.off = W.y + bob < -1.2;
    };
    W.update = (dt, live, s) => {
      W.t += dt; W.tt += dt; const x0 = W.x;
      W.x += W.dir * (W.ph === 'down' ? 11 : 5) * dt;
      if (W.ph === 'down') {
        W.y = -7; if (Math.abs(W.x) > 150) { W.dir = -Math.sign(W.x); W.x = clamp(W.x, -150, 150); }   // da la vuelta bajo el agua
        if (W.t > 6 && Math.abs(W.x + W.dir * 60) < 150) { W.ph = 'rise'; W.t = 0; }
      } else if (W.ph === 'rise') {
        W.y = -7 + 7 * smooth(Math.min(1, W.t / 1.5));
        if (W.t >= 1.5) { W.ph = 'up'; W.t = 0; sfx('whale', W.x, 2, Z); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; spawn(i % 3 ? 0x8ad8f0 : 0xffffff, V(W.x + Math.cos(a) * 9, .3, Z + Math.sin(a) * 4), V(Math.cos(a) * 5, rnd(4, 9), Math.sin(a) * 3), rnd(.6, 1), rnd(.3, .6), { g: 22 }); } }
      } else if (W.ph === 'up') {
        W.y = 0; if (W.t > 9 || Math.abs(W.x) > 155) { W.ph = 'sink'; W.t = 0; }
      } else {
        W.y = -7 * smooth(Math.min(1, W.t / 1.5)); if (W.t >= 1.5) { W.ph = 'down'; W.t = 0; }
      }
      W.place(dt); carriers.find(c => c.box === box).dx = W.x - x0;
      if (s.grind && s.grind.r === rail && rail.off) s.grind = null;   // se hunde contigo encima: al agua
      // chorro: dos veces por subida
      const spout = W.ph === 'up' && ((W.t > 3 && W.t < 4.3) || (W.t > 6.5 && W.t < 7.8));
      if (!spout) W.launched = false;
      if (spout) {
        const bx = W.x + W.dir * 5, by = W.y + 2.8;
        for (let i = 0; i < 3; i++) spawn(i ? 0xe8f6ff : 0x8ad8f0, V(bx + rnd(-.4, .4), by, Z + rnd(-.4, .4)), V(rnd(-1.5, 1.5), rnd(14, 22), rnd(-1.5, 1.5)), rnd(.6, .9), rnd(.3, .55), { g: 18 });
        if (W.t - dt <= 3 || (W.t > 6.5 && W.t - dt <= 6.5)) sfx('spout', bx, by, Z);
        if (live && !W.launched && Math.hypot(s.x - bx, s.z - Z) < 3 && s.y > by - 1.5 && s.y < by + 9) {
          W.launched = true; s.grind = null; s.grounded = false; s.vy = 30; s.railCd = .4; s.trauma = Math.min(1, s.trauma + .5);
          showTrick('¡CHORRO!', addCombo('CHORRO', 350));
        }
      }
    };
    W.place();
    return W;
  })();

  // =================== DIRIGIBLE ===================
  // Da vueltas a 56 m sobre las calles de ±120 con un cable que cuelga hasta la calle: si lo coges desde detrás te sube solo
  // (como las barras-ascensor) hasta la barra del techo de la góndola; al acabarla, caída de 47 m para hacer trucos.
  const BLIMP = (() => {
    const P = ringPath(120, -1, 20), HC = 56, g = dynGroup();
    for (let k = -16; k <= 16; k += 2) { const r = 6 * Math.sqrt(Math.max(.05, 1 - (k / 17.5) ** 2)); part(g, r * 2, r * 1.8, 2.15, (k / 2) % 4 === 0 ? 0xd83a4a : 0xf4f4e8, 0, 0, k); }
    for (const [x, y, w, h] of [[0, 4, .4, 5], [0, -4, .4, 5], [4, 0, 5, .4], [-4, 0, 5, .4]]) part(g, w, h, 4, 0xd83a4a, x, y, -15.5);   // aletas
    part(g, 3, 2.6, 9, 0xe8ecf0, 0, -10, 0); part(g, 3.06, .9, 7.4, 0x2a3a5a, 0, -9.7, .3, false);                                     // góndola
    for (const x of [-1.1, 1.1]) for (const z of [-3, 3]) part(g, .3, 3.2, .3, 0x5a5e66, x, -7.2, z, false);                         // tirantes
    part(g, 12.4, 2.4, 6, 0x0f0f1b, 0, -1, 4, false); part(g, 12.6, 1.6, 5.4, 0xf2c230, 0, -1, 4, false);                            // cartel
    const props = [1, -1].map(sd => { const pr = new THREE.Group(); pr.position.set(sd * 2.2, -10, -4.8); pr.userData.dyn = true; g.add(pr); part(pr, .25, 3, .25, 0x2a2a36, 0, 0, 0, false); part(pr, 3, .25, .25, 0x2a2a36, 0, 0, 0, false); return pr; });
    const top = moverRail(g, [[0, -8.4, -4.4], [0, -8.4, 4.4]], { label: '¡GÓNDOLA!', comboName: 'GÓNDOLA', comboPts: 400 });
    const cable = moverRail(g, [[0, -54.8, -44], [0, -34, -26], [0, -11.4, -4.6]], { th: .22, lift: 24, link: top, linkName: '¡A LA GÓNDOLA!', linkCombo: 'GÓNDOLA', label: '¡DIRIGIBLE!', comboName: 'DIRIGIBLE', comboPts: 300 });
    bake(g, { geo: BOX });
    const Bp = { g, props, top, cable, P, s: 200, yaw: 0, v: 9 };
    Bp.place = (dt = 0, snapYaw = false) => {
      const q = pathAt(P, Bp.s), q2 = pathAt(P, Bp.s + 14), ty = Math.atan2(q2.x - q.x, q2.z - q.z);
      Bp.yaw = snapYaw ? ty : Bp.yaw + ((ty - Bp.yaw + Math.PI * 3) % TAU - Math.PI) * Math.min(1, dt * .8);
      const y = HC + Math.sin(Bp.s * .05) * .8;
      g.position.set(q.x, y, q.z); g.rotation.y = Bp.yaw;
      placeRail(top, q.x, y, q.z, Bp.yaw, dt); placeRail(cable, q.x, y, q.z, Bp.yaw, dt);
      return q;
    };
    Bp.update = dt => { Bp.s = (Bp.s + Bp.v * dt) % P.len; Bp.place(dt); for (const pr of props) pr.rotation.z += dt * 18; };
    Bp.place(0, true);
    return Bp;
  })();

  // =================== MONORRAÍL ===================
  // Tren de 3 vagones a 20 m/s sobre la viga de ±127; el techo de cada vagón es una barra (entre vagones: TRANSFER). Se sube desde las estaciones.
  const TA = anchors.find(a => a.type === 'train');
  const TRAIN = TA && (() => {
    const P = ringPath(127, 1, 12), h0 = TA.h, cars = [];
    for (let k = 0; k < 3; k++) {
      const g = dynGroup();
      part(g, 2.6, 2.8, 9, 0xf4f4e8, 0, 1.6, 0); part(g, 2.66, .5, 9.04, k ? 0x3a8ae8 : 0xd83a4a, 0, .55, 0, false);
      part(g, 2.66, .9, 7.6, 0x2a3a5a, 0, 2.15, 0, false); part(g, 1.2, .7, 7, 0x3a3a46, 0, -.1, 0);
      if (k === 0) { part(g, 2.4, 2.2, 1.4, 0xf4f4e8, 0, 1.3, 5.1); part(g, 2.2, .9, .3, 0x2a3a5a, 0, 2, 5.85, false); part(g, .6, .3, .1, 0xfff2c0, 0, .9, 5.85, false, glow(0xfff2c0)); }
      const rail = moverRail(g, [[0, 3.35, -4.2], [0, 3.35, 4.2]], { label: '¡MONORRAÍL!', comboName: 'TREN', comboPts: 250 });
      bake(g, { geo: BOX });
      const box = { x: 0, z: 0, hw: 1.3, hd: 4.5, h: h0 + 3, floor: true, dyn: true }; boxes.push(box); const cr = { box, dx: 0, dz: 0 }; carriers.push(cr);
      cars.push({ g, rail, box, cr });
    }
    const T = { P, cars, s: 0, v: 20, horn: 0 };
    T.place = (dt = 0) => {
      cars.forEach((c, k) => {
        const s0 = T.s - k * 10.2, q = pathAt(P, s0), q2 = pathAt(P, s0 + 3), yaw = Math.atan2(q2.x - q.x, q2.z - q.z);
        c.cr.dx = q.x - c.box.x; c.cr.dz = q.z - c.box.z;
        c.g.position.set(q.x, h0, q.z); c.g.rotation.y = yaw; placeRail(c.rail, q.x, h0, q.z, yaw, dt);
        const sx = Math.abs(Math.sin(yaw)) > .7071; c.box.x = q.x; c.box.z = q.z; c.box.hw = sx ? 4.5 : 1.3; c.box.hd = sx ? 1.3 : 4.5;
      });
    };
    T.update = (dt, live, s) => {
      T.s = (T.s + T.v * dt) % P.len; T.place(dt); T.horn -= dt;
      const f = cars[0].g.position;
      if (live && T.horn <= 0 && Math.hypot(s.x - f.x, s.z - f.z) < 55) { T.horn = 9; sfx('horn', f.x, h0 + 2, f.z); }
      // grindando la vía: si un vagón te alcanza (o vas de frente contra él) te lanza por encima, hacia su techo
      if (live && s.grind && s.grind.r === TA.rail) for (const c of cars) { const q = c.g.position;
        if (Math.hypot(s.x - q.x, s.z - q.z) > 5.4) continue;
        s.grind = null; s.grounded = false; s.vy = 14; s.railCd = .35; s.vx += Math.sin(c.g.rotation.y) * T.v * .6; s.vz += Math.cos(c.g.rotation.y) * T.v * .6;
        s.trauma = Math.min(1, s.trauma + .45); T.horn = 4; sfx('horn', q.x, h0 + 2, q.z); showTrick('¡SALTA-TREN!', addCombo('SALTA-TREN', 300)); break; }
    };
    T.place(); for (const c of cars) c.cr.dx = c.cr.dz = 0;
    return T;
  })();

  // =================== TORRE GIRATORIA ===================
  const TW = anchors.find(a => a.type === 'spin');
  const TOWER = TW && (() => {
    const g = dynGroup(TW.x, 0, TW.z), R = 6.5, Ht = 46, RS = 9.6, turns = 3.1;
    for (let k = 0; k < 4; k++) turn(part(g, R * 1.41, Ht, R * 1.41, k % 2 ? 0xb8bcc8 : 0xc4c8d2, 0, Ht / 2, 0), k * Math.PI / 8);    // núcleo de 16 lados
    for (let y = 4; y < Ht - 2; y += 4.5) for (let k = 0; k < 4; k++) turn(part(g, R * 1.43, 1.2, R * 1.43, 0x3a4a6a, 0, y, 0, false), k * Math.PI / 8);   // ventanas
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3; part(g, .7, Ht - 3, .7, [0xff4fd8, 0x40e0ff, 0xf2c230][k], Math.cos(a) * R * .97, Ht / 2, Math.sin(a) * R * .97, false, glow([0xff4fd8, 0x40e0ff, 0xf2c230][k])); }   // tiras de neón (se ve que gira)
    turn(part(g, R * 1.6, 1.2, R * 1.6, 0x3a3a46, 0, Ht + .6, 0), Math.PI / 4); part(g, R * 1.2, .4, R * 1.2, 0xff4fd8, 0, Ht + 1.4, 0, false, glow(0xff4fd8));
    const pts = [], N = 110;
    for (let k = 0; k <= N; k++) { const a = k / N * turns * TAU, h = 1.2 + (Ht - 3.2) * k / N; pts.push([Math.cos(a) * RS, h, Math.sin(a) * RS]); }
    { const a = turns * TAU, tx = -Math.sin(a), tz = Math.cos(a), [x, y, z] = pts[N]; pts.push([x + tx * 5, y, z + tz * 5]); }   // última recta: sale disparado
    const rail = moverRail(g, pts, { lift: 22, noVel: true, label: '¡TORRE GIRATORIA!', comboName: 'TORRE', comboPts: 300 });
    // espiral turbo: nitro azul al arrancar y en la última vuelta; al final, salto potente (si sales mirando al hueco de la torre art déco, te deja dentro)
    rail.boosts = [{ a: rail.len * .04, b: rail.len * .2 }, { a: rail.len * .68, b: rail.len - .6 }];
    const HOLE = anchors.find(a => a.type === 'hole');
    rail.kick = { v: 36, vy: 13, minSpd: 30, name: '¡TURBO-SALTO!', combo: 'TURBO-SALTO', hitName: '¡AL AGUJERO!', hitCombo: 'AL AGUJERO',
      target: HOLE && { x: HOLE.x, y: HOLE.y, z: HOLE.z }, cone: .56, range: 95 };
    { const dash = [glow(0x00d8ff), glow(0x62f4ff)], cum = [0];   // rayas de nitro sobre la barra (giran con la torre)
      for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][2] - pts[k - 1][2]));
      let n = 0;
      for (const b of rail.boosts) for (let t = b.a; t < b.b; t += 1.5, n++) {
        let k = 1; while (k < pts.length - 1 && cum[k] < t) k++;
        const [x0, y0, z0] = pts[k - 1], [x1, y1, z1] = pts[k], f = (t - cum[k - 1]) / (cum[k] - cum[k - 1] || 1);
        turn(part(g, .44, .44, .9, n % 2 ? 0x62f4ff : 0x00d8ff, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, z0 + (z1 - z0) * f, false, dash[n % 2]), Math.atan2(x1 - x0, z1 - z0));
      }
    }
    for (let k = 0; k <= N; k += 6) { const [x, y, z] = pts[k], ax = x * (R + .2) / RS, az = z * (R + .2) / RS; turn(part(g, .25, .25, Math.hypot(x - ax, z - az) + .2, 0x4a4a56, (x + ax) / 2, y - .35, (z + az) / 2, false), Math.atan2(x - ax, z - az)); }   // ménsulas
    bake(g, { geo: BOX });
    const T = { g, rail, yaw: 0 };
    T.place = (dt = 0) => { g.rotation.y = T.yaw; placeRail(rail, TW.x, 0, TW.z, T.yaw, dt); };
    T.update = dt => { T.yaw = (T.yaw + .22 * dt) % TAU; T.place(dt); };
    T.place();
    return T;
  })();

  // =================== BARRIO PINBALL ===================
  const BUMPERS = anchors.filter(a => a.type === 'bumper').map((a, i) => {
    const g = dynGroup(a.x, 0, a.z), col = [0xd83a4a, 0x3a8ae8, 0xf2c230][i % 3];
    for (const r of [0, Math.PI / 4]) { turn(part(g, 3, 1.4, 3, 0x2a2a36, 0, .7, 0), r); turn(part(g, 4.4, .9, 4.4, col, 0, 1.85, 0), r); }
    part(g, 2.6, .5, 2.6, 0xf4f4e8, 0, 2.5, 0);
    const gm = new THREE.MeshBasicMaterial({ color: 0x40e0ff }); part(g, 3.5, .3, 3.5, 0, 0, 1.25, 0, false, gm).userData.dyn = true;
    bake(g, { geo: BOX });
    return { x: a.x, z: a.z, g, gm, flash: 0, cd: 0 };
  });
  const FA = anchors.find(a => a.type === 'flippers');
  const FLIP = FA && (() => {
    const g = dynGroup(FA.x, 0, FA.z); g.rotation.y = FA.yaw;
    const pads = [1, -1].map(sd => {
      const piv = new THREE.Group(); piv.position.set(sd * 5.4, .5, -3.6); piv.userData.dyn = true; g.add(piv);
      part(piv, 1.3, .9, 5.4, 0xf4f4e8, 0, 0, 2.7); part(piv, 1.36, .3, 5.46, 0xd83a4a, 0, .35, 2.7, false); bake(piv, { geo: BOX });
      part(g, 1.4, 1.6, 1.4, 0x2a2a36, sd * 5.4, .8, -3.6);
      return { piv, sd, rest: -sd * .5 };
    });
    for (const sd of [1, -1]) part(g, .5, .05, 3, 0xff4fd8, sd * 1.4, .05, 1.5, false, glow(0xff4fd8));   // flecha de neón
    const F = { g, pads, t: 0, cd: 0, fx: Math.sin(FA.yaw), fz: Math.cos(FA.yaw) };
    F.pose = k => { for (const p of pads) p.piv.rotation.y = p.rest + p.sd * 1.05 * k; };
    F.pose(0);
    return F;
  })();
  function pinball(dt, live, s) {
    for (const b of BUMPERS) {
      b.cd -= dt; b.flash = Math.max(0, b.flash - dt * 4);
      b.gm.color.setHex(b.flash > .5 ? 0xffffff : b.flash > 0 ? 0xff4fd8 : 0x40e0ff); b.g.scale.setScalar(1 + b.flash * .12);
      if (!live || s.grind || s.y > 2.8) continue;
      const dx = s.x - b.x, dz = s.z - b.z, d = Math.hypot(dx, dz), R = 3.5; if (d > R || b.cd > 0) continue;
      const nx = d > .01 ? dx / d : 1, nz = d > .01 ? dz / d : 0, vn = s.vx * nx + s.vz * nz, out = Math.max(17, -vn * 1.15);
      s.vx += nx * (out - vn); s.vz += nz * (out - vn); s.x = b.x + nx * (R + .05); s.z = b.z + nz * (R + .05);
      s.yaw = Math.atan2(s.vx, s.vz); s.w = rnd(-2, 2); s.trauma = Math.min(1, s.trauma + .25); b.flash = 1; b.cd = .2;
      showTrick('¡BUMPER!', addCombo('BUMPER', 120)); sfx('bumper', b.x, 2, b.z);
      for (let i = 0; i < 10; i++) spawn(i % 2 ? 0xff4fd8 : 0x40e0ff, V(b.x + nx * 2.4, 1.8, b.z + nz * 2.4), V(nx * rnd(4, 9) + rnd(-3, 3), rnd(2, 6), nz * rnd(4, 9) + rnd(-3, 3)), .35, .2, { basic: true, g: 10 });
    }
    if (!FLIP) return;
    const F = FLIP; F.cd -= dt; F.t = Math.max(0, F.t - dt); F.pose(F.t > 0 ? 1 : 0);
    if (!live || F.cd > 0 || s.grind || s.y > 2.6) return;
    const dx = s.x - FA.x, dz = s.z - FA.z, lz = dx * F.fx + dz * F.fz, lx = dx * F.fz - dz * F.fx;   // en el marco de los flippers
    if (Math.abs(lx) > 5 || lz < -4.5 || lz > 2.5) return;
    const spd = Math.max(34, Math.hypot(s.vx, s.vz) * 1.15);
    s.vx = F.fx * spd; s.vz = F.fz * spd; s.vy = 13; s.grounded = false; s.yaw = FA.yaw; s.w = 0; s.railCd = .3; s.trauma = Math.min(1, s.trauma + .45);
    F.t = .28; F.cd = 1.2; showTrick('¡FLIPPER!', addCombo('FLIPPER', 300)); sfx('bumper', FA.x, 1, FA.z); sfx('catapult', FA.x, 1, FA.z);
  }

  // =================== ASCENSOR IMÁN APEX (Torre Central Chongqing) ===================
  // Corona grúa giratoria en la cima (108 m) con DOS ganchos electromagnéticos opuestos a 180° que suben y bajan en hélice:
  // si pasas por el anillo luminoso de la plaza cuando un gancho está abajo, te atrapa y te sube en espiral directa hasta el helipuerto.
  const AM = anchors.find(a => a.type === 'apexMag');
  const APEX_MAG = AM && (() => {
    const heli = AM.helipad || [AM.x, AM.yTop - 1.4, AM.z];
    // la corona va alta (AM.crownY, sobre el bastidor de la torre) para dejar despejada la vista desde el helipuerto
    const crownY = AM.crownY || AM.yTop + 2.8;
    const boomLen = AM.r * 2 + 4, boomLocalY = 3.2, trackY = crownY + boomLocalY - .9;

    // 1) Corona grúa giratoria en la cumbre de la torre Apex
    const topG = dynGroup(AM.x, crownY, AM.z);
    for (const r of [0, Math.PI / 4]) {
      turn(part(topG, 6.2, .8, 6.2, 0x222630, 0, .2, 0), r);                                         // anillo giratorio de acero oscuro
      turn(part(topG, 6.4, .28, 6.4, 0x40e0ff, 0, .65, 0, false, glow(0x40e0ff)), r);                // collar de neón cian
    }
    for (const sd of [-1, 1]) {
      part(topG, .85, 3.5, 3.6, 0x343a46, sd * 2.1, 2.25, 0);                                        // pórtico central
      part(topG, 1.05, .5, 3.8, 0xf2c230, sd * 2.1, 1.2, 0, false);                                  // refuerzo amarillo
    }
    part(topG, 4.4, 1.65, 5.2, 0x2a2f3a, 0, boomLocalY, 0);                                          // sala de motores central
    part(topG, .72, 4.2, .72, 0x2a2f3a, 0, boomLocalY + 2.6, 0);                                     // mástil cumbre
    part(topG, 1.15, 1.15, 1.15, 0x40e0ff, 0, boomLocalY + 4.9, 0, false, glow(0x40e0ff));           // baliza cenital cian
    // Pluma pesada que cruza ambos lados de la torre
    part(topG, 2.1, 1.5, boomLen, 0x282d38, 0, boomLocalY, 0);                                       // viga principal de acero oscuro
    for (const sd of [-1, 1]) part(topG, .36, 1.25, boomLen - .6, 0xf2c230, sd * 1.18, boomLocalY, 0, false);   // largueros amarillos de aviso
    for (let z = -AM.r; z <= AM.r; z += 4) part(topG, 2.6, .34, .48, (Math.round(z / 4) & 1) ? 0xc83a2e : 0xf2c230, 0, boomLocalY + .88, z, false);
    part(topG, .8, .38, AM.r * 2 + 1.2, 0x1c2028, 0, boomLocalY - .85, 0, false);                    // carril inferior del carro
    // Tambores de cabrestante y balizas luminosas en ambos extremos de la pluma
    for (const sd of [1, -1]) {
      const wz = sd * AM.r, ez = sd * (AM.r + 2.0);
      part(topG, 2.8, 1.35, 2.0, 0x3a404e, 0, boomLocalY + 1.25, wz);                                // tambor cabrestante
      for (const sx of [-1, 1]) part(topG, .35, 1.75, 2.3, 0xf2c230, sx * 1.45, boomLocalY + 1.25, wz, false);
      part(topG, 1.2, .75, 1.2, 0xc83a2e, 0, boomLocalY + 1.35, wz - sd * 1.4, false);               // freno hidráulico
      part(topG, 2.7, 1.8, .8, 0x222630, 0, boomLocalY, ez);                                         // remate de punta
      part(topG, 2.9, .65, .92, 0x40e0ff, 0, boomLocalY + .35, ez, false, glow(0x40e0ff));           // baliza cian de punta
      part(topG, 1.4, .95, .9, 0xf2c230, 0, boomLocalY + 1.25, ez + sd * .12, false, glow(0xf2c230));// foco dorado de punta
    }
    bake(topG, { geo: BOX });

    // 2) Anillo luminoso de recogida a ras de plaza alrededor de la torre
    const ringG = new THREE.Group(); ringG.position.set(AM.x, 0, AM.z); world.add(ringG);
    const NSEG = 24;
    for (let i = 0; i < NSEG; i++) {
      const a = i / NSEG * TAU, rx = Math.sin(a) * AM.r, rz = Math.cos(a) * AM.r;
      turn(part(ringG, 3.2, .06, 1.25, 0x1e2430, rx, .03, rz, false), a);
      const col = (i % 4 === 1) ? 0xf2c230 : 0x40e0ff;
      turn(part(ringG, i % 2 ? 2.3 : 2.9, .08, i % 2 ? .42 : .56, col, rx, .08, rz, false, glow(col)), a);
      if (i % 4 === 0) {
        const tx = Math.sin(a) * (AM.r + 1.3), tz = Math.cos(a) * (AM.r + 1.3);
        turn(part(ringG, .5, .08, 1.15, 0xf2c230, tx, .08, tz, false, glow(0xf2c230)), a);
      }
    }
    bake(ringG, { geo: BOX });

    // 3) DOS ganchos electromagnéticos gigantes (opuestos a 180°), cada uno con su cable vertical y carro deslizante
    const cableM = mat(0x1f242e), trolleyM = mat(0xf2c230);
    const hooks = [0, 1].map(k => {
      const hg = dynGroup();
      // Bloque de polea amarillo/negro
      part(hg, 1.7, .95, 1.1, 0xf2c230, 0, 2.7, 0);
      for (const sz of [-.48, .48]) part(hg, 1.85, .72, .34, 0x222630, 0, 2.7, sz, false);
      part(hg, 1.4, .28, .9, 0x1c2028, 0, 3.25, 0, false);
      part(hg, .65, .45, .65, 0x5a6272, 0, 3.5, 0);                                                  // grillete del cable
      // Gancho industrial curvo en J de acero pesado
      part(hg, .55, .85, .55, 0x586274, 0, 1.95, 0);
      part(hg, .6, .7, .65, 0x4a5262, .35, 1.45, 0);
      part(hg, 1.35, .52, .68, 0x687284, .05, 1.12, 0);
      part(hg, .52, .62, .58, 0x586274, -.58, 1.42, 0);
      part(hg, .72, .16, .24, 0xf2c230, -.32, 1.72, 0, false);                                       // pestillo de seguridad
      part(hg, .95, .36, .95, 0x3a404e, 0, .82, 0);
      for (let j = 0; j < 3; j++) {
        const ja = j * TAU / 3;
        part(hg, .26, .72, .26, 0x2a2f3a, Math.cos(ja) * 1.35, .7, Math.sin(ja) * 1.35, false);      // tirantes al imán
      }
      // Disco electromagnético de 5,6 m de ancho (silueta octogonal maciza)
      for (const r of [0, Math.PI / 4]) {
        turn(part(hg, 5.6, 1.05, 5.6, 0x262b36, 0, 0, 0), r);                                        // carcasa superior acero oscuro
        turn(part(hg, 3.8, .42, 3.8, 0x3a404e, 0, .68, 0), r);                                       // tapa de bobinas
        turn(part(hg, 5.85, .34, 5.85, 0xc83a2e, 0, .22, 0, false), r);                              // collarín rojo de advertencia
      }
      for (const [bx, bz] of [[2.65, 0], [-2.65, 0], [0, 2.65], [0, -2.65]]) part(hg, .82, .52, .82, 0xf2c230, bx, -.05, bz);
      // Núcleo magnético inferior luminoso (dinámico para pulsar y destellar en blanco-dorado)
      const gm = new THREE.MeshBasicMaterial({ color: 0x40e0ff });
      for (const r of [0, Math.PI / 4]) {
        const plate = part(hg, 4.6, .28, 4.6, 0, 0, -.64, 0, false, gm);
        plate.rotation.y = r; plate.userData.dyn = true;
      }
      const core = part(hg, 2.6, .18, 2.6, 0, 0, -.82, 0, false, gm);
      core.userData.dyn = true;
      bake(hg, { geo: BOX });

      const cable = new THREE.Mesh(BOX, cableM); cable.userData.dyn = true; world.add(cable);
      const trolley = new THREE.Mesh(BOX, trolleyM); trolley.scale.set(2.4, .72, 2.0); trolley.userData.dyn = true; world.add(trolley);
      return { k, g: hg, gm, cable, trolley, x: AM.x, y: AM.y0, z: AM.z, ang: k * Math.PI, rising: true, rx: 0, ry: 0, rz: 0, blend: 0 };
    });

    const placeHook = (h, x, y, z, ang) => {
      h.x = x; h.y = y; h.z = z; h.ang = ang;
      h.g.position.set(x, y, z);
      h.g.rotation.y = ang;
      const botY = y + 3.55, cLen = Math.max(.2, trackY - botY);
      h.cable.position.set(x, botY + cLen / 2, z);
      h.cable.scale.set(.24, cLen, .24);
      h.trolley.position.set(x, trackY, z);
      h.trolley.rotation.y = ang;
    };

    // 4) Haz vertical luminoso de recogida (visible desde varias manzanas cuando un gancho baja listo)
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x40e0ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 4.2, 26, 12, 1, true), beamMat);
    beam.userData.noMini = true;
    beam.userData.dyn = true;
    beam.visible = false;
    world.add(beam);

    const A = { topG, hooks, beam, beamMat, beamOp: 0, t: 0, th: 0, ride: null, cd: 0, sparkT: 0, riding: () => !!A.ride };

    const updateBeam = (dt = 0) => {
      let rh = null;
      if (!A.ride && A.cd <= 0) {
        for (const h of hooks) {
          if (h.rising && h.y < 20 && (!rh || h.y < rh.y)) rh = h;
        }
      }
      if (rh) {
        beam.position.set(rh.x, 13, rh.z);
        beam.rotation.y = A.t * .7;
        const fade = smooth(clamp((20 - rh.y) / 5.5, 0, 1));
        const pulse = .5 + .5 * Math.sin(A.t * 6.5);
        const target = (.18 + .12 * pulse) * fade;
        A.beamOp = dt > 0 ? A.beamOp + (target - A.beamOp) * Math.min(1, dt * 8) : target;
        beamMat.color.setRGB(.25 + .45 * pulse, .88 - .06 * pulse, 1 - .45 * pulse);
      } else {
        A.beamOp = dt > 0 && !A.ride ? Math.max(0, A.beamOp - dt * 1.5) : 0;
      }
      beamMat.opacity = A.beamOp;
      beam.visible = A.beamOp > .005;
    };

    const placeOrbitHook = (h, dt = 0) => {
      const ang = A.th + h.k * Math.PI, ph = A.t * .42 + h.k * Math.PI;
      const u = .5 - .5 * Math.cos(ph);
      h.rising = Math.sin(ph) >= -.15;
      let ox = AM.x + Math.sin(ang) * AM.r, oz = AM.z + Math.cos(ang) * AM.r, oy = AM.y0 + (AM.yTop - AM.y0) * u;
      if (h.blend > 0) {
        h.blend = Math.max(0, h.blend - dt * (h.top ? .55 : 1.15));
        // desde el helipuerto: primero sube, luego sale por encima del coche y de la cámara, y solo baja cuando ya está fuera de la torre
        const b = smooth(h.top ? clamp((h.blend - .4) / .45, 0, 1) : h.blend), bv = smooth(h.top ? Math.min(1, h.blend / .4) : h.blend);
        ox += (h.rx - ox) * b; oz += (h.rz - oz) * b;
        oy += (h.ry + (h.top ? 8 * smooth(Math.min(1, (1 - h.blend) / .15)) : 0) - oy) * bv;
      }
      placeHook(h, ox, oy, oz, ang);
      if (A.cd <= 0 && !A.ride && h.rising && oy < 13.5) {
        const pulse = .5 + .5 * Math.sin(A.t * 8 + h.k * Math.PI);
        h.gm.color.setRGB(.25 + .72 * pulse, .88 + .1 * pulse, 1 - .65 * pulse);
      } else {
        h.gm.color.setHex(A.cd > 0 ? 0x2a6680 : 0x40e0ff);
      }
    };

    A.place = () => { topG.rotation.y = A.th; for (const h of hooks) placeOrbitHook(h, 0); updateBeam(0); };

    A.show = (th, x0, y0, z0, x1, y1, z1, rideFlag) => {
      A.th = th; topG.rotation.y = th;
      placeHook(hooks[0], x0, y0, z0, th);
      placeHook(hooks[1], x1, y1, z1, th + Math.PI);
      hooks[0].gm.color.setHex(rideFlag === 1 ? 0xffe466 : 0x40e0ff);
      hooks[1].gm.color.setHex(rideFlag === 2 ? 0xffe466 : 0x40e0ff);
      if (rideFlag) {
        A.beamOp = 0; beamMat.opacity = 0; beam.visible = false;
      } else {
        const bh = hooks[0].y <= hooks[1].y ? hooks[0] : hooks[1];
        if (bh.y < 20) {
          beam.position.set(bh.x, 13, bh.z);
          A.beamOp = .22 * smooth(clamp((20 - bh.y) / 5.5, 0, 1));
          beamMat.opacity = A.beamOp;
          beamMat.color.setHex(0x40e0ff);
          beam.visible = A.beamOp > .005;
        } else {
          A.beamOp = 0; beamMat.opacity = 0; beam.visible = false;
        }
      }
    };

    // Subida: tres cuartos de vuelta en 6 s, para que la cámara (apexCam en game.js) la siga con calma por fuera de la torre.
    // r.ang = ángulo del gancho; r.camA = el de la cámara, un poco por detrás; r.q = 0..1 en el tramo final, del anillo al helipuerto
    const TURNS = .75, DUR = 6, RISE = .77, BACK = .5;
    const letGo = (r, cd, top = false) => { const h = hooks[r.k]; h.top = top; h.rx = h.x; h.ry = h.y; h.rz = h.z; h.blend = 1; A.ride = null; A.cd = cd; };
    A.step = (dt, s) => {
      const r = A.ride; if (!r) return;
      if (Math.hypot(s.x - r.px, s.y - r.py, s.z - r.pz) > 12) { letGo(r, 1); return; }   // te has teletransportado
      r.t += dt;
      const p = Math.min(1, r.t / DUR), e = smooth(Math.min(1, p / RISE)), q = r.q = smooth(clamp((p - RISE) / (1 - RISE), 0, 1));
      const ang = r.ang = r.ang0 + e * TURNS * TAU, x0 = AM.x + Math.sin(ang) * AM.r, z0 = AM.z + Math.cos(ang) * AM.r;
      const hx = x0 + (heli[0] - x0) * q, hz = z0 + (heli[2] - z0) * q, hy = r.y0 + (AM.yTop - r.y0) * e + (heli[1] + 2.5 - AM.yTop) * q;
      r.camA = ang - r.sg * BACK + (r.side - (r.ang0 + TURNS * TAU - r.sg * BACK)) * q;
      const pull = smooth(Math.min(1, r.t / .6));
      s.x = r.px = r.lx + (hx - r.lx) * pull; s.y = r.py = r.ly + (hy - 1.9 - r.ly) * pull; s.z = r.pz = r.lz + (hz - r.lz) * pull;
      r.ox = hx - s.x; r.oy = hy - s.y; r.oz = hz - s.z;
      s.yaw += angDiff(q > 0 ? r.exit : ang + r.sg * Math.PI / 2, s.yaw) * Math.min(1, dt * 6);

      // Salto anticipado opcional con Espacio
      if (s.elevBail && r.t > .6) {
        s.elevBail = false;
        s.vx = r.sg * Math.cos(ang) * 18; s.vz = -r.sg * Math.sin(ang) * 18; s.vy = 14;
        s.yaw = Math.atan2(s.vx, s.vz);
        s.railCd = .35; s.trauma = Math.min(1, s.trauma + .3);
        letGo(r, 2.5);
        pop('¡SALTO DEL ASCENSOR!', '#f2c230');
        sfx('catapult', s.x, s.y, s.z);
        return;
      }

      // Liberación en la cima: helipuerto central, de espaldas a la cámara y de frente a una de las cuatro rampas
      if (p >= 1) {
        s.x = heli[0]; s.y = heli[1] + .6; s.z = heli[2];
        s.yaw = r.exit; s.vx = Math.sin(r.exit) * 4; s.vz = Math.cos(r.exit) * 4; s.vy = 0;
        s.grounded = true; s.railCd = .5; s.elevBail = false;
        letGo(r, 4, true);
        showTrick('¡CIMA CHONGQING!', addCombo('HELIPUERTO', 800));
        sfx('catapult', s.x, s.y, s.z);
        for (let j = 0; j < 24; j++) {
          const a = j / 24 * TAU;
          spawn(j % 2 ? 0xf2c230 : 0x40e0ff, V(heli[0] + Math.cos(a) * 2.5, heli[1] + .9, heli[2] + Math.sin(a) * 2.5), V(Math.cos(a) * rnd(5, 10), rnd(3, 8), Math.sin(a) * rnd(5, 10)), rnd(.4, .75), rnd(.18, .32), { basic: true, g: 12 });
        }
      }
    };

    A.update = (dt, live, s) => {
      A.cd = Math.max(0, A.cd - dt);
      A.t += dt;
      if (!live && A.ride) A.ride = null;
      if (A.ride) {   // subiendo: el coche lo mueve A.step a paso fijo; aquí solo se pinta el gancho encima del coche ya dibujado (sin tirones entre los dos)
        A.beamOp = 0; beamMat.opacity = 0; beam.visible = false;
        const r = A.ride, rh = hooks[r.k], c = H.carPos(), hx = c.x + r.ox, hy = c.y + r.oy, hz = c.z + r.oz;
        const ang = r.q > 0 ? r.ang : Math.atan2(hx - AM.x, hz - AM.z);
        A.th = ((ang - r.k * Math.PI) % TAU + TAU) % TAU;
        topG.rotation.y = A.th;
        placeHook(rh, hx, hy, hz, ang);
        rh.gm.color.setHex(Math.sin(r.t * 28) > 0 ? 0xffffff : 0xffd240);
        placeOrbitHook(hooks[1 - r.k], dt);
        A.sparkT += dt;
        if (A.sparkT >= .05) {
          A.sparkT = 0;
          for (let j = 0; j < 2; j++) {
            spawn(j ? 0xf2c230 : 0x40e0ff, V(hx + rnd(-1.6, 1.6), hy - .9, hz + rnd(-1.6, 1.6)), V(rnd(-3.5, 3.5), rnd(-4, 1.5), rnd(-3.5, 3.5)), rnd(.25, .45), rnd(.14, .24), { basic: true, g: 14 });
          }
        }
        return;
      }

      // Órbita continua de los dos ganchos y comprobación de enganche a ras de calle
      A.th = (A.th + .62 * dt) % TAU;
      topG.rotation.y = A.th;
      for (const h of hooks) placeOrbitHook(h, dt);
      updateBeam(dt);

      if (live && A.cd <= 0 && !s.grind && !s.wall && !s.mag && !s.lip && s.y < 14) {
        for (let k = 0; k < 2; k++) {
          const h = hooks[k];
          if (!h.rising || h.y >= 13.5) continue;
          if (Math.hypot(s.x - h.x, s.z - h.z) < 7.2) {
            const y0 = Math.max(AM.y0, h.y, s.y + 1.9);
            // r.sg: 1 si entraste en el sentido del giro, -1 si a la contra; el coche sigue mirando hacia donde iba y la cámara se queda detrás, sin dar la vuelta
            const sg = Math.cos(s.yaw - h.ang - Math.PI / 2) >= 0 ? 1 : -1;
            const side = Math.round((h.ang + TURNS * TAU - sg * BACK) / (Math.PI / 2)) * (Math.PI / 2);   // lado de la torre donde acaba la cámara (N, S, E u O)
            A.ride = { k, t: 0, ang0: h.ang, ang: h.ang, q: 0, sg, camA: h.ang - sg * BACK, side, exit: side + Math.PI, x: AM.x, z: AM.z, r: AM.r, y0, lx: s.x, ly: s.y, lz: s.z, px: s.x, py: s.y, pz: s.z, ox: h.x - s.x, oy: h.y - s.y, oz: h.z - s.z, cam: null };
            s.elevBail = false;
            A.beamOp = 0; beamMat.opacity = 0; beam.visible = false;
            h.blend = 0;
            s.drifting = false; s.trick = null; s.vflip = null; s.manual = null; s.grounded = false; s.chute = null;
            s.vx = s.vy = s.vz = 0; s.w = 0;
            sfx('magGrab', s.x, s.y, s.z);
            pop('¡ASCENSOR IMÁN → HELIPUERTO!', '#40e0ff');
            addCombo('ASCENSOR', 400);
            for (let j = 0; j < 18; j++) {
              const a = j / 18 * TAU;
              spawn(j % 2 ? 0xf2c230 : 0x40e0ff, V(h.x + Math.cos(a) * 2.2, h.y - .8, h.z + Math.sin(a) * 2.2), V(Math.cos(a) * rnd(4, 9), rnd(1, 6), Math.sin(a) * rnd(4, 9)), rnd(.35, .6), rnd(.16, .28), { basic: true, g: 14 });
            }
            break;
          }
        }
      }
    };

    A.place();
    return A;
  })();

  // =================== AROS AÉREOS CUMBRE APEX (Base Jump) ===================
  const _hoopWhite = new THREE.Color(0xffffff);
  const _hoopGold = new THREE.Color(0xffe466);
  const turnZ = (o, a) => { o.rotation.z = a; o.parent.children.at(-1).rotation.z = a; return o; };
  let hoopT = 0;
  const APEX_HOOPS = anchors.filter(a => a.type === 'apexHoop').map((a, idx) => {
    const r = a.r ?? 6.8, col = a.col ?? 0x38e8ff, yaw = a.yaw || 0;
    const g = dynGroup(a.x, a.y, a.z);
    g.rotation.y = yaw;
    const ringMesh = new THREE.Group();
    ringMesh.userData.dyn = true;
    g.add(ringMesh);
    const glowM = new THREE.MeshBasicMaterial({ color: col });
    const accentM = new THREE.MeshBasicMaterial({ color: 0xf2c230 });
    const NSEG = 16, segLen = TAU * r / NSEG * 1.08;
    for (let i = 0; i < NSEG; i++) {
      const ang = i / NSEG * TAU, ca = Math.cos(ang), sa = Math.sin(ang);
      // Marco metálico exterior oscuro
      turnZ(part(ringMesh, .62, segLen, 1.15, 0x222836, ca * (r + .52), sa * (r + .52), 0), ang);
      // Anillo interior neón brillante
      const inner = part(ringMesh, .42, segLen * .96, .58, 0, ca * (r - .08), sa * (r - .08), 0, false, glowM);
      inner.rotation.z = ang;
      inner.userData.dyn = true;
    }
    // 4 balizas acento en las esquinas diagonales del aro
    for (let k = 0; k < 4; k++) {
      const ang = (k + .5) * Math.PI / 2, ca = Math.cos(ang), sa = Math.sin(ang);
      turnZ(part(ringMesh, 1.1, 1.1, 1.45, 0x1e2430, ca * (r + 1.12), sa * (r + 1.12), 0), ang);
      const bcn = part(ringMesh, .72, .72, .95, 0, ca * (r + 1.56), sa * (r + 1.56), 0, false, accentM);
      bcn.rotation.z = ang;
      bcn.userData.dyn = true;
    }
    bake(ringMesh, { geo: BOX }); rig([ringMesh], { margin: 3 });   // 22 mallas → 4: con la vista desde el aeropuerto salían 88 llamadas por los cuatro aros
    return { x: a.x, y: a.y, z: a.z, yaw, r, col, baseCol: new THREE.Color(col), g, ringMesh, glowM, accentM, cd: 0, hitT: 0, phase: idx * 1.3 };
  });
  function updateApexHoops(dt, live, s) {
    if (!APEX_HOOPS.length) return;
    hoopT += dt;
    for (const h of APEX_HOOPS) {
      h.cd = Math.max(0, h.cd - dt);
      h.hitT = Math.max(0, h.hitT - dt);
      h.ringMesh.rotation.z += dt * (.8 + (h.hitT > 0 ? 3.2 * (h.hitT / .8) : 0));
      const pulse = .5 + .5 * Math.sin(hoopT * 3.6 + h.phase);
      const sc = 1 + (pulse - .5) * .05 + (h.hitT > 0 ? Math.sin(h.hitT / .8 * Math.PI) * .16 : 0);
      h.ringMesh.scale.setScalar(sc);
      if (h.hitT > 0) {
        const f = h.hitT / .8;
        h.glowM.color.copy(f > .5 ? _hoopWhite : _hoopGold).lerp(h.baseCol, Math.max(0, 1 - f * 1.4));
        h.accentM.color.setHex(0xffffff);
      } else {
        h.glowM.color.copy(h.baseCol).lerp(_hoopWhite, pulse * .25);
        h.accentM.color.setHex(pulse > .5 ? 0xffe466 : 0xf2c230);
      }
      if (live && s && h.cd <= 0 && Math.hypot(s.x - h.x, s.y + .7 - h.y, s.z - h.z) < h.r + 1.4) {
        h.cd = 3.0;
        h.hitT = .8;
        showTrick('¡ARO CUMBRE!', addCombo('BASE JUMP', 600));
        sfx('clean');
        const hspd = Math.hypot(s.vx, s.vz);
        const bx = hspd > 1 ? s.vx / hspd : Math.sin(h.yaw);
        const bz = hspd > 1 ? s.vz / hspd : Math.cos(h.yaw);
        s.vx += bx * 5;
        s.vz += bz * 5;
        s.trauma = Math.min(1, s.trauma + .28);
        const cy = Math.cos(h.yaw), sy = Math.sin(h.yaw);
        for (let j = 0; j < 26; j++) {
          const ang = j / 26 * TAU, ca = Math.cos(ang), sa = Math.sin(ang);
          const rx = ca * cy, ry = sa, rz = -ca * sy, sp = rnd(7, 15);
          spawn(
            j % 3 === 0 ? 0xffffff : (j % 2 ? 0xf2c230 : h.col),
            V(h.x + rx * h.r, h.y + ry * h.r, h.z + rz * h.r),
            V(rx * sp + bx * rnd(2, 6), ry * sp + rnd(-2, 4), rz * sp + bz * rnd(2, 6)),
            rnd(.45, .85), rnd(.22, .42), { basic: true, g: 10 }
          );
        }
      }
    }
  }

  // ---------- API para game.js ----------
  return {
    update(dt, live) {
      const s = S();
      if (BRIDGE) BRIDGE.update(dt, live, s);
      WHALE.update(dt, live, s); BLIMP.update(dt); if (TRAIN) TRAIN.update(dt, live, s); if (TOWER) TOWER.update(dt);
      pinball(dt, live, s);
      if (APEX_MAG) APEX_MAG.update(dt, live, s);
      updateApexHoops(dt, live && !(APEX_MAG && APEX_MAG.ride), s);   // en el ascensor no cuentan: pasas rozándolos y sacudían la cámara
      if (live) carry(s);
    },
    water: (x, z) => z < -SOUTH_LIMIT - .2 || !!(BRIDGE && BRIDGE.water(x, z)),
    canalResp: (x, z, vx) => BRIDGE && x > CA.x0 - 1 && x < CA.x1 + 1 && z > CA.z0 && z < CA.z1 ? BRIDGE.resp(vx) : null,
    markers() {   // para el minimapa
      const m = [[BLIMP.g.position.x, BLIMP.g.position.z, '#f4f4e8']];
      if (WHALE.ph !== 'down') m.push([WHALE.x, WHALE.Z, '#8ad8f0']);
      if (TRAIN) m.push([TRAIN.cars[0].g.position.x, TRAIN.cars[0].g.position.z, '#3a8ae8']);
      if (APEX_MAG) m.push([AM.x, AM.z, '#40e0ff']);
      return m;
    },
    // repetición: estado mínimo por frame y cómo pintarlo sin simular
    snap(a) {
      a.push(BRIDGE ? BRIDGE.th : 0, WHALE.x, WHALE.y, WHALE.dir, WHALE.tt, BLIMP.s, BLIMP.yaw, TRAIN ? TRAIN.s : 0, TOWER ? TOWER.yaw : 0, FLIP ? FLIP.t : 0);
      if (APEX_MAG) a.push(APEX_MAG.th, APEX_MAG.hooks[0].x, APEX_MAG.hooks[0].y, APEX_MAG.hooks[0].z, APEX_MAG.hooks[1].x, APEX_MAG.hooks[1].y, APEX_MAG.hooks[1].z, APEX_MAG.ride ? APEX_MAG.ride.k + 1 : 0);
      else a.push(0, 0, 0, 0, 0, 0, 0, 0);
    },
    show(w, i) {
      if (BRIDGE) BRIDGE.set(w[i]);
      WHALE.x = w[i + 1]; WHALE.y = w[i + 2]; WHALE.dir = w[i + 3]; WHALE.tt = w[i + 4]; WHALE.place();
      BLIMP.s = w[i + 5]; BLIMP.yaw = w[i + 6]; BLIMP.place(0); BLIMP.yaw = w[i + 6]; BLIMP.g.rotation.y = w[i + 6];
      if (TRAIN) { TRAIN.s = w[i + 7]; TRAIN.place(); }
      if (TOWER) { TOWER.yaw = w[i + 8]; TOWER.place(); }
      if (FLIP) FLIP.pose(w[i + 9] > 0 ? 1 : 0);
      if (APEX_MAG && w.length >= i + 18) APEX_MAG.show(w[i + 10], w[i + 11], w[i + 12], w[i + 13], w[i + 14], w[i + 15], w[i + 16], w[i + 17]);
      return i + 18;
    },
    ridingApex: () => !!(APEX_MAG && APEX_MAG.riding()),
    apexRide: () => APEX_MAG && APEX_MAG.ride,
    apexStep: dt => { if (APEX_MAG) APEX_MAG.step(dt, S()); },
    apexAudio() {
      if (!APEX_MAG) return null;
      const h = APEX_MAG.ride
        ? APEX_MAG.hooks[APEX_MAG.ride.k]
        : (APEX_MAG.hooks[0].y <= APEX_MAG.hooks[1].y ? APEX_MAG.hooks[0] : APEX_MAG.hooks[1]);
      return {
        x: h.x, y: h.y, z: h.z,
        riding: !!APEX_MAG.ride,
        ready: !APEX_MAG.ride && APEX_MAG.cd <= 0 && APEX_MAG.hooks.some(hk => hk.rising && hk.y < 18),
      };
    },
    BRIDGE, WHALE, BLIMP, TRAIN, TOWER, BUMPERS, FLIP, APEX_MAG, APEX_HOOPS,
  };
}
