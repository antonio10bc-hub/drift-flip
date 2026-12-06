// Drift Flip · LOCURAS 2: puente levadizo del puerto, ballena, dirigible, monorraíl, torre giratoria y barrio pinball.
// city.js reserva el sitio (anclas, cajas, vía del tren, canal); aquí se monta lo que se mueve y su lógica.
// Barras móviles: se definen en el marco local del objeto ([x, y, z], z hacia delante) y cada frame se recolocan en el mundo.
import * as THREE from 'three';
import { bake } from './bake.js?v=1';

const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = t => t * t * (3 - 2 * t);
const D2R = Math.PI / 180;

export function makeLocuras2(H) {
  const { scene, world, part, mat, glow, HULL, BOX, RAIL, railPath, rails, boxes, surfs, kicker, drawPoly, anchors, addCombo, showTrick, pop, sfx, spawn, V, SOUTH_LIMIT, grad, ringPath, pathAt, rnd } = H;
  const S = H.S;
  const MT = { r: mat(RAIL), i: HULL, s: mat(0x2a2a36) };
  const dynGroup = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.userData.dyn = true; world.add(g); return g; };
  const turn = (o, a) => { o.rotation.y = a; o.parent.children.at(-1).rotation.y = a; return o; };   // gira una pieza y su contorno (part() añade el contorno justo después)

  // ---------- barras móviles ----------
  function moverRail(g, pts, opt = {}) {
    railPath(pts.map(([x, y, z]) => [x, z, y]), false, true);
    const r = rails[rails.length - 1];
    Object.assign(r, { own: true, moving: true, dyn: true, local: pts, vx: 0, vz: 0 }, opt);
    drawPoly(g, pts.map(([x, y, z]) => [x, z, y]), MT, opt.th || .3);
    return r;
  }
  function placeRail(r, px, py, pz, yaw, dt) {
    const c = Math.cos(yaw), s = Math.sin(yaw), L = r.local, ox = r.segs[0].ax, oz = r.segs[0].az;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < r.segs.length; i++) {
      const g = r.segs[i], a = L[i], b = L[i + 1];
      const ax = px + a[0] * c + a[2] * s, az = pz - a[0] * s + a[2] * c, bx = px + b[0] * c + b[2] * s, bz = pz - b[0] * s + b[2] * c;
      g.ax = ax; g.az = az; g.ah = py + a[1]; g.dx = (bx - ax) / g.len; g.dz = (bz - az) / g.len;   // giro en Y + traslación: longitud y pendiente no cambian
      x0 = Math.min(x0, ax, bx); x1 = Math.max(x1, ax, bx); z0 = Math.min(z0, az, bz); z1 = Math.max(z1, az, bz);
    }
    r.minx = x0 - 3.5; r.maxx = x1 + 3.5; r.minz = z0 - 3.5; r.maxz = z1 + 3.5;
    if (dt > 0 && !r.noVel) { r.vx = (r.segs[0].ax - ox) / dt; r.vz = (r.segs[0].az - oz) / dt; }   // al saltar de ella se conserva su velocidad
  }
  // suelos que se mueven (lomo de la ballena, techos del tren): quien está encima viaja con ellos
  const carriers = [];
  function carry(s) {
    if (!s.grounded || s.grind) return;
    for (const c of carriers) { const b = c.box; if (b.off || Math.abs(s.y - b.h) > .45 || Math.abs(s.x - b.x) > b.hw || Math.abs(s.z - b.z) > b.hd) continue; s.x += c.dx; s.z += c.dz; return; }
  }
  const near = (s, x, z, r) => Math.abs(s.x - x) < r && Math.abs(s.z - z) < r;

  // =================== PUENTE LEVADIZO (canal del puerto) ===================
  // Cada 30 s las dos hojas se levantan a 35°: quedan como trampolín (la de tu lado) y rampa de caída (la otra). Si llegas tarde, al agua.
  const CA = anchors.find(a => a.type === 'canal');
  const BRIDGE = CA && (() => {
    const cx = (CA.x0 + CA.x1) / 2, Lf = (CA.x1 - CA.x0) / 2, TH = 35 * D2R;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(CA.x1 - CA.x0, CA.z1 - CA.z0), new THREE.MeshToonMaterial({ color: 0x2f78a8, gradientMap: grad }));
    water.rotation.x = -Math.PI / 2; water.position.set(cx, .06, (CA.z0 + CA.z1) / 2); world.add(water);
    const leaves = [1, -1].map(sd => {   // sd = 1: hoja oeste (bisagra en x0, el tablero va hacia +x)
      const hx = sd > 0 ? CA.x0 : CA.x1, piv = dynGroup(hx, 0, CA.bz);
      part(piv, Lf, .4, CA.bw, 0x4a4a56, sd * Lf / 2, -.15, 0);
      for (const z of [-CA.bw / 2 + .3, CA.bw / 2 - .3]) part(piv, Lf, .12, .3, 0xf2c230, sd * Lf / 2, .08, z, false);   // bordes amarillos
      for (let k = 0; k < 3; k++) part(piv, .5, .06, 2.2, 0xe8dca0, sd * (k * 2.6 + 1.2), .08, 0, false);   // raya discontinua
      part(piv, 1.2, 1.6, CA.bw + .4, 0x3a3a46, -sd * .6, -.5, 0);   // contrapeso de la bisagra
      bake(piv, { geo: BOX });
      const surf = { k: 'k', x: hx, z: CA.bz, yaw: sd * Math.PI / 2, w: CA.bw, L: Lf, H: 0, b: 0, end: Lf, s: sd, c: 0, dyn: true }; surfs.push(surf);
      return { sd, hx, piv, surf };
    });
    // torres con luces que parpadean al moverse
    const lampM = new THREE.MeshBasicMaterial({ color: 0x5a1a1a });
    for (const x of [CA.x0 - 1.4, CA.x1 + 1.4]) for (const z of [CA.bz - CA.bw / 2 - .9, CA.bz + CA.bw / 2 + .9]) {
      boxes.push({ x, z, hw: .6, hd: .6, h: 7, floor: false });
      part(world, 1.1, 7, 1.1, 0x5a5e66, x, 3.5, z); part(world, 1.3, .5, 1.3, 0xf2c230, x, 5.5, z, false);
      part(world, .8, .8, .8, 0, x, 7.4, z, false, lampM).userData.dyn = true;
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
    const Z = -296, g = dynGroup(0, -7, Z), BL = 0x3a5a7a, BD = 0x2a4058, BE = 0xd8e0e8;
    part(g, 7, 5, 18, BL, 0, 0, 0); part(g, 6, 4.4, 4, BL, 0, -.2, 10.5); part(g, 4.6, 3.4, 2.6, BL, 0, -.5, 13.6);   // cuerpo y cabeza escalonada
    part(g, 6.2, 1.4, 21, BE, 0, -2.2, 2, false);                                                                     // vientre claro
    for (const x of [-3.05, 3.05]) part(g, .3, .7, .7, 0x0f0f1b, x, .3, 11, false);                                    // ojos
    for (const z of [-5, -1, 3]) part(g, 7.1, .25, .5, BD, 0, 1.4, z, false);                                         // pliegues
    part(g, 1.4, .3, 1.4, BD, 0, 2.55, 5, false);                                                                      // espiráculo
    for (const sd of [1, -1]) part(g, 3.2, .5, 2.4, BD, sd * 4.6, -1.6, 6);                                           // aletas
    const tail = new THREE.Group(); tail.position.set(0, 0, -9); tail.userData.dyn = true; g.add(tail);
    part(tail, 4.4, 3.2, 5, BL, 0, 0, -2.5); part(tail, 2.8, 2.2, 3, BL, 0, .2, -6); part(tail, 9, .6, 3, BD, 0, .4, -8.6);
    bake(tail, { geo: BOX });
    const box = { x: 0, z: Z, hw: 9, hd: 2.8, h: 0, floor: true, dyn: true, off: true }; boxes.push(box); carriers.push({ box, dx: 0, dz: 0 });
    const rail = moverRail(g, [[0, 3.1, -8], [0, 3.1, 8]], { label: '¡ENCIMA DE LA BALLENA!', comboName: 'BALLENA', comboPts: 400 }); rail.off = true;
    bake(g, { geo: BOX });
    const W = { g, tail, box, rail, Z, x: -60, dir: 1, ph: 'down', t: 0, y: -7, launched: false, tt: 0 };
    W.place = (dt = 0) => {
      const yaw = W.dir > 0 ? Math.PI / 2 : -Math.PI / 2, bob = W.ph === 'up' ? Math.sin(W.tt * 1.3) * .25 : 0;
      g.position.set(W.x, W.y + bob, Z); g.rotation.y = yaw; tail.rotation.x = Math.sin(W.tt * 2.2) * .28;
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

  // ---------- API para game.js ----------
  return {
    update(dt, live) {
      const s = S();
      if (BRIDGE) BRIDGE.update(dt, live, s);
      WHALE.update(dt, live, s); BLIMP.update(dt); if (TRAIN) TRAIN.update(dt, live, s); if (TOWER) TOWER.update(dt);
      pinball(dt, live, s);
      if (live) carry(s);
    },
    water: (x, z) => z < -SOUTH_LIMIT - .2 || !!(BRIDGE && BRIDGE.water(x, z)),
    canalResp: (x, z, vx) => BRIDGE && x > CA.x0 - 1 && x < CA.x1 + 1 && z > CA.z0 && z < CA.z1 ? BRIDGE.resp(vx) : null,
    markers() {   // para el minimapa
      const m = [[BLIMP.g.position.x, BLIMP.g.position.z, '#f4f4e8']];
      if (WHALE.ph !== 'down') m.push([WHALE.x, WHALE.Z, '#8ad8f0']);
      if (TRAIN) m.push([TRAIN.cars[0].g.position.x, TRAIN.cars[0].g.position.z, '#3a8ae8']);
      return m;
    },
    // repetición: estado mínimo por frame y cómo pintarlo sin simular
    snap(a) { a.push(BRIDGE ? BRIDGE.th : 0, WHALE.x, WHALE.y, WHALE.dir, WHALE.tt, BLIMP.s, BLIMP.yaw, TRAIN ? TRAIN.s : 0, TOWER ? TOWER.yaw : 0, FLIP ? FLIP.t : 0); },
    show(w, i) {
      if (BRIDGE) BRIDGE.set(w[i]);
      WHALE.x = w[i + 1]; WHALE.y = w[i + 2]; WHALE.dir = w[i + 3]; WHALE.tt = w[i + 4]; WHALE.place();
      BLIMP.s = w[i + 5]; BLIMP.yaw = w[i + 6]; BLIMP.place(0); BLIMP.yaw = w[i + 6]; BLIMP.g.rotation.y = w[i + 6];
      if (TRAIN) { TRAIN.s = w[i + 7]; TRAIN.place(); }
      if (TOWER) { TOWER.yaw = w[i + 8]; TOWER.place(); }
      if (FLIP) FLIP.pose(w[i + 9] > 0 ? 1 : 0);
      return i + 10;
    },
    BRIDGE, WHALE, BLIMP, TRAIN, TOWER, BUMPERS, FLIP,
  };
}
