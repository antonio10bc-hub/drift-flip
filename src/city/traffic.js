// Drift Flip · tráfico ligero de la ciudad.
import * as THREE from 'three';
import { rnd } from '../core/math.js';
import { Batch } from './map-kit.js';
import { rig } from '../core/rig.js';
import { seedAt } from '../core/seed.js';
import { LANES } from './city-grid.js';
import { pick, shade } from './city-util.js';

// ---------- tráfico ligero: coches lentos que rodean la ciudad, se paran ante el jugador y la grúa sirve de rampa ----------
export function ringPath(h, dir, R = 9) {   // cuadrado de lado 2h con esquinas redondeadas, en sentido dir
  const pts = [];
  for (const [cx, cz, a0] of [[h - R, h - R, 0], [-(h - R), h - R, Math.PI / 2], [-(h - R), -(h - R), Math.PI], [h - R, -(h - R), Math.PI * 1.5]])
    for (let k = 0; k <= 6; k++) { const a = a0 + k / 6 * Math.PI / 2; pts.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); }
  if (dir < 0) pts.reverse(); pts.push(pts[0]);
  const segs = []; let s0 = 0;
  for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az); segs.push({ ax, az, dx: (bx - ax) / len, dz: (bz - az) / len, len, s0 }); s0 += len; }
  return { segs, len: s0 };
}
export function pathAt(p, s) { s = ((s % p.len) + p.len) % p.len; let g = p.segs[0]; for (const q of p.segs) { if (s >= q.s0) g = q; else break; } const t = s - g.s0; return { x: g.ax + g.dx * t, z: g.az + g.dz * t, yaw: Math.atan2(g.dx, g.dz) }; }

function carModel(type, c) {   // modelos de coche a lo largo de +z, con el suelo en y=0
  const B = new Batch(), W = 0x1a1a24, GL = 0x263a58;
  const wheels = (L, w) => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      B.box(.52, .84, .84, W, a * w / 2, .42, b * (L / 2 - .9));
      B.box(.56, .42, .42, 0xc8ccd6, a * w / 2, .42, b * (L / 2 - .9), 0, false);   // llanta
    }
  };
  if (type === 'rail') {   // góndola larga con una barra de grind amarilla encima: grind en marcha
    const L = 15, RH = 2.6;
    B.box(2.4, 2.2, 2.6, c, 0, 1.4, L / 2 - 1.4);
    B.box(2.5, .28, 2.75, 0x2a2c38, 0, .42, L / 2 - 1.4, 0, false);                // paragolpes
    B.box(2.44, .75, 1.05, GL, 0, 1.92, L / 2 - .5, 0, false);
    B.box(.55, .6, 1.08, 0x7ac4e4, -.5, 1.95, L / 2 - .5, 0, false);               // reflejo parabrisas
    B.box(2.5, .14, .45, shade(c, .75), 0, 2.42, L / 2 - .15, 0, false);           // visera
    B.box(1.5, .52, .12, 0x3a3e4c, 0, 1.0, L / 2 - .07, 0, false);                 // parrilla
    B.box(.5, .25, .1, 0xfff2c0, -.8, .8, L / 2 - .06, 0, false, true); B.box(.5, .25, .1, 0xfff2c0, .8, .8, L / 2 - .06, 0, false, true);
    B.box(.48, .22, .1, 0xff3040, -.9, .9, -L / 2 + .06, 0, false, true); B.box(.48, .22, .1, 0xff3040, .9, .9, -L / 2 + .06, 0, false, true);
    B.box(2.5, .5, L - 3, 0x3a3a46, 0, .9, -1.4); B.box(2.6, .2, L - 3, c, 0, 1.25, -1.4, 0, false);
    for (let z = -L / 2 + .6; z < L / 2 - 2.6; z += 2.4) B.box(.22, RH - 1.3, .22, 0x2a2a36, 0, (RH + 1.3) / 2, z);
    // la barra sube en cuña y acaba ENCIMA de la cabina (antes moría delante de ella y te estampabas contra el parabrisas)
    const z0 = -L / 2 + .2, z1 = 2.8, z2 = 4.6, z3 = L / 2 - .4, RT = 3.4;
    B.box(.26, .26, z1 - z0 + .3, 0xf2c230, 0, RH, (z0 + z1) / 2 - .15); for (let z = -L / 2 + 1.5; z < z1; z += 4) B.box(.31, .31, .5, 0x2a2a36, 0, RH, z, 0, false);
    B.box(.26, .26, z3 - z2 + .3, 0xf2c230, 0, RT, (z2 + z3) / 2 + .15); B.box(.31, .31, .5, 0x2a2a36, 0, RT, z3 - .6, 0, false);
    B.box(.22, RH - 1.3 + .2, .22, 0x2a2a36, 0, (RH + 1.3) / 2 + .1, 3.7);                                              // puntal bajo la cuña
    for (const z of [5.3, 6.7]) B.box(.22, RT - 2.5, .22, 0x2a2a36, 0, (RT + 2.5) / 2, z);                         // puntales sobre el techo de la cabina
    const W2 = new Batch(); W2.box(.26, .26, Math.hypot(z2 - z1, RT - RH) + .2, 0xf2c230, 0, 0, 0);
    wheels(L, 2.5); return { B, L, w: 2.5, h: 1.4, rail: { a: z0, pts: [[z0, RH], [z1, RH], [z2, RT], [z3, RT]] },
      slope: { B: W2, ang: Math.atan2(RT - RH, z2 - z1), y: (RH + RT) / 2, z: (z1 + z2) / 2 } };
  }
  // grúa portacoches: plataforma inclinada desde el suelo (detrás) hasta 2.6 m (delante): rampa en marcha
  B.box(2.4, 1.9, 2.4, c, 0, 1.25, 3.3);
  B.box(2.5, .28, 2.55, 0x2a2c38, 0, .42, 3.3, 0, false);
  B.box(2.44, .72, .95, GL, 0, 1.72, 4.1, 0, false);
  B.box(.5, .55, .98, 0x7ac4e4, -.5, 1.75, 4.1, 0, false);
  B.box(1.4, .45, .12, 0x3a3e4c, 0, .92, 4.5, 0, false);
  B.box(.5, .25, .1, 0xfff2c0, -.8, .8, 4.53, 0, false, true); B.box(.5, .25, .1, 0xfff2c0, .8, .8, 4.53, 0, false, true);
  B.box(.8, .3, 2.2, 0xffa020, 0, 2.35, 3.3, 0, false, true);   // rotativo
  B.box(1.6, .7, 6, 0x3a3a46, 0, .6, -.6);
  const RL = 6.5, RH = 3.2, len = Math.hypot(RH, RL);
  for (let k = 0; k < 7; k++) { const t = (k + .5) / 7; B.box(2.6, .25, len / 7 + .02, k % 2 ? 0xe8c870 : 0x2a2a36, 0, t * RH, -4.5 + t * RL, 0, true); }
  for (const a of [-1, 1]) B.box(.3, RH * .5, .3, 0x3a3a46, a * 1, RH * .25, 1.2);   // puntales
  B.box(2.8, .3, .4, 0xf2c230, 0, RH, -4.5 + RL, 0, false);
  wheels(9, 2.6); return { B, L: 9, w: 2.6, h: 1.2, ramp: { L: RL, H: RH, back: 4.5 } };
}

export function makeTraffic({ world, boxes, surfs, rails, M, blip, mkCar, beamTex }) {
  const cars = [], lanes = LANES.map(l => ({ ...l, p: ringPath(l.h, l.dir), cars: [] }));
  const cache = {};
  const BOX1 = new THREE.BoxGeometry(1, 1, 1);
  const brkOffM = new THREE.MeshBasicMaterial({ color: 0x7c1420 });
  const brkOnM = new THREE.MeshBasicMaterial({ color: 0xff2838, fog: false });
  const sigOnM = new THREE.MeshBasicMaterial({ color: 0xffb820, fog: false });
  const sigOffM = new THREE.MeshBasicMaterial({ color: 0x5a4218 });
  const tBeamM = beamTex ? new THREE.MeshBasicMaterial({ map: beamTex, color: 0xffe6b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }) : null;
  const tBeamGeo = tBeamM ? new THREE.PlaneGeometry(5.6, 11).rotateX(-Math.PI / 2).rotateY(Math.PI) : null;
  const tBeams = [];
  let nightK = 0, sigClock = 0;
  const addHeadBeam = (g, zFront) => {
    if (!tBeamM) return;
    const bm = new THREE.Mesh(tBeamGeo, tBeamM);
    bm.position.set(0, .09, zFront + 5.6);
    bm.visible = false; bm.userData.noMini = true;
    g.add(bm); tBeams.push(bm);
  };
  for (const ln of lanes) for (let k = 0; k < ln.n; k++) {
    const type = k % 2 ? 'tow' : 'rail', col = type === 'tow' ? 0xe8803a : pick([0x2e6ac8, 0xd83a4a, 0x3a8a4a, 0x8a3ab0]);   // solo vehículos con rampa o con barra
    const key = type + col; const md = cache[key] || (cache[key] = carModel(type, col));
    if (!md.meshes) { md.meshes = md.B.meshes(M); if (md.slope) for (const m of md.slope.B.meshes(M)) { m.geometry.rotateX(-md.slope.ang).translate(0, md.slope.y, md.slope.z); md.meshes.push(m); } }   // tramo inclinado de la barra (Batch solo gira en Y)
    const g = new THREE.Group(); for (const m of md.meshes) g.add(new THREE.Mesh(m.geometry, m.material));
    // pilotos de freno traseros reactivos (se encienden al frenar ante el jugador o el tráfico)
    const brkLights = [];
    for (const sx of [-.9, .9]) {
      const lm = new THREE.Mesh(BOX1, brkOffM);
      lm.scale.set(.54, .26, .16);
      lm.position.set(sx, type === 'rail' ? .9 : .62, -md.L / 2 + .02);
      g.add(lm); brkLights.push(lm);
    }
    addHeadBeam(g, md.L / 2);
    g.userData.dyn = true; world.add(g);
    const box = { x: 0, z: 0, hw: 1, hd: 1, h: md.h, floor: false, dyn: true }; boxes.push(box);
    let surf = null; if (md.ramp) { surf = { k: 'k', x: 0, z: 0, yaw: 0, w: md.w, L: md.ramp.L, H: md.ramp.H, b: 0, end: md.ramp.L, s: 0, c: 1, dyn: true }; surfs.push(surf); }
    const c0 = {}; let rail = null; if (md.rail) { const P = md.rail.pts, segs = []; let ln0 = 0; for (let i = 0; i + 1 < P.length; i++) { const len = P[i + 1][0] - P[i][0]; segs.push({ ax: 0, az: 0, ah: P[i][1], dx: 0, dz: 1, dh: (P[i + 1][1] - P[i][1]) / len, len, s0: ln0, lz: P[i][0] }); ln0 += len; } rail = { segs, len: ln0, closed: false, minx: 0, maxx: 0, minz: 0, maxz: 0, moving: true, dyn: true }; rails.push(rail); c0.cab = { x: 0, z: 0, hw: 1.3, hd: 1.3, h: 2.5, floor: false, dyn: true }; boxes.push(c0.cab); }
    const c = { ...c0, g, md, box, surf, rail, ln, brkLights, s: k / ln.n * ln.p.len + rnd(-8, 8), v: rnd(8, 10), vmax: rnd(8, 10.5), honk: 0 };
    cars.push(c); ln.cars.push(c);
  }
  if (mkCar) {   // coches de calle de las cinco clases entre los camiones (semilla propia; luego se sigue con la de antes, para no mover nada)
    const keep = Math.random; seedAt && seedAt('g:trafico-clases'); const md = { L: 4.8, w: 2.2, h: 1.5 };
    for (const ln of lanes) for (let k = 0; k < 2; k++) {
      const C = mkCar(), g = C.car; g.userData.dyn = true; world.add(g);
      // intermitentes laterales (parpadean al apartarse del jugador) y haz de faros nocturno
      const sigL = new THREE.Mesh(BOX1, sigOffM), sigR = new THREE.Mesh(BOX1, sigOffM);
      sigL.scale.set(.18, .18, .26); sigR.scale.set(.18, .18, .26);
      sigL.position.set(1.06, .68, 2.05); sigR.position.set(-1.06, .68, 2.05);
      sigL.visible = sigR.visible = false; g.add(sigL, sigR);
      addHeadBeam(g, 2.2);
      const box = { x: 0, z: 0, hw: 1, hd: 1, h: md.h, floor: false, dyn: true }; boxes.push(box);
      const c = { g, C, md, box, surf: null, rail: null, ln, sigL, sigR, s: (k + .5) / 2 * ln.p.len + rnd(-6, 6), v: rnd(9, 11), vmax: rnd(9, 12), honk: 0 };
      cars.push(c); ln.cars.push(c);
    }
    Math.random = keep;
  }
  for (const ln of lanes) ln.cars.sort((a, b) => a.s - b.s);
  // al terminar el mapa: todo el tráfico en unas pocas mallas (rig.js). Los faros se encienden todos a la vez, así que comparten material
  function fuse(parent) {
    const lead = cars.find(c => c.C)?.C;
    for (const c of cars) {
      if (c.C) { const own = c.C.headM; c.g.traverse(o => { if (o.material === own) o.material = lead.headM; }); c.C.headM = lead.headM; c.sigL.userData.noRig = c.sigR.userData.noRig = true; }
      for (const lm of c.brkLights || []) lm.userData.noRig = true;   // cambian de material al frenar
    }
    for (const bm of tBeams) bm.visible = true;
    const ms = rig(cars.map(c => c.g), { parent, margin: Infinity }), beam = ms.find(m => m.material === tBeamM);
    for (const m of ms) m.userData.car = true;   // sin la textura de la ciudad (skinAll)
    tBeams.length = 0; if (beam) { beam.visible = nightK > .05; beam.userData.noMini = true; tBeams.push(beam); }
  }
  function setNight(k) {
    nightK = k;
    if (tBeamM) { tBeamM.opacity = .22 * k; for (const bm of tBeams) bm.visible = k > .05; }
    for (const c of cars) if (c.C) {
      c.C.headM.color.setHex(k > .4 ? 0xfff0b8 : 0xd4d0c2);
      c.C.tailM.color.setHex(k > .2 ? 0xc81e30 : 0x9a1a28);
    }
  }
  function update(dt, S) {
    sigClock += dt;
    const blinkOn = Math.sin(sigClock * 13) > 0;
    for (const ln of lanes) for (let k = 0; k < ln.cars.length; k++) {
      const c = ln.cars[k], lead = ln.cars[(k + 1) % ln.cars.length], L = ln.p.len;
      if (c.fly) { flyStep(c, dt, S); continue; }
      const q = pathAt(ln.p, c.s), fx = Math.sin(q.yaw), fz = Math.cos(q.yaw);
      let tgt = c.vmax;
      // frena si el jugador está delante en su carril (o encima/al lado, para no atravesarlo)
      if (S && !S.grind) { const dx = S.x - q.x, dz = S.z - q.z, fwd = dx * fx + dz * fz, lat = Math.abs(dx * fz - dz * fx);
        if (S.y < c.md.h + 1.5 && lat < c.md.w / 2 + 1.6 && fwd > -c.md.L / 2 - 1 && fwd < c.md.L / 2 + 9) {
          if (c.C && fwd > 0) {   // coche de calle: se aparta hacia el lado contrario al tuyo y te pita con el claxon de su clase
            c.dodge = (dx * fz - dz * fx) > 0 ? -2.6 : 2.6; tgt = Math.min(tgt, 4);
            if (c.honk <= 0) { c.honk = 3; blip && blip(q.x, q.z, c.C.cfg.clase); }
          } else { tgt = 0; if (fwd > 0 && c.honk <= 0 && Math.hypot(S.vx, S.vz) < 3) { c.honk = 4; blip && blip(q.x, q.z); } } } }
      if (c.C) { c.dodgeT = (c.dodgeT || 0) + dt; if (S && Math.hypot(S.x - q.x, S.z - q.z) < 14) c.dodgeT = 0; if (c.dodgeT > 1.5) c.dodge = 0; c.off = (c.off || 0) + ((c.dodge || 0) - (c.off || 0)) * Math.min(1, dt * 3); }
      c.honk -= dt;
      const gap = ((lead.s - c.s) % L + L) % L - (lead.md.L + c.md.L) / 2;
      if (lead !== c) tgt = Math.min(tgt, Math.max(0, (gap - 4) * .8));
      const braking = tgt < c.v - .6 || c.v < 2.2;
      if (c.brkLights) { const bm = braking ? brkOnM : brkOffM; if (c.brkLights[0].material !== bm) for (const lm of c.brkLights) lm.material = bm; }
      if (c.C) {
        c.C.tailM.color.setHex(braking ? 0xff2838 : nightK > .2 ? 0xc81e30 : 0x9a1a28);
        const dg = c.dodge || 0;
        c.sigL.visible = dg > .2; c.sigR.visible = dg < -.2;
        if (c.sigL.visible) c.sigL.material = blinkOn ? sigOnM : sigOffM;
        if (c.sigR.visible) c.sigR.material = blinkOn ? sigOnM : sigOffM;
      }
      c.v += Math.max(-14 * dt, Math.min(4 * dt, tgt - c.v)); c.s = (c.s + c.v * dt) % L;
      const p = pathAt(ln.p, c.s + c.md.L * .2), yaw = Math.atan2(p.x - q.x, p.z - q.z) || q.yaw;   // suaviza el giro en las esquinas
      const ox = c.off ? Math.cos(yaw) * c.off : 0, oz = c.off ? -Math.sin(yaw) * c.off : 0;   // desvío lateral (solo los coches de calle)
      c.g.position.set(q.x + ox, 0, q.z + oz); c.g.rotation.y = yaw + (c.dodge ? -(c.dodge - c.off) * .12 : 0);
      if (c.C) for (const w of c.C.wheels) { w.sp.rotation.x += c.v * dt / .4; if (w.front) w.piv.rotation.y = 0; }
      const sx = Math.abs(Math.sin(yaw)) > .7071; c.box.x = q.x + ox; c.box.z = q.z + oz; c.box.hw = (sx ? c.md.L : c.md.w) / 2; c.box.hd = (sx ? c.md.w : c.md.L) / 2;
      if (c.surf) {   // la rampa empieza en la trasera y sube hacia delante
        const s = c.surf, sy = Math.sin(yaw), cy = Math.cos(yaw); s.yaw = yaw; s.s = sy; s.c = cy; s.x = q.x - sy * c.md.ramp.back; s.z = q.z - cy * c.md.ramp.back;
        c.box.x = q.x + sy * 3.7; c.box.z = q.z + cy * 3.7; c.box.hw = c.box.hd = 1.1; c.box.h = 2.1;   // solo la cabina ocupa sitio: el chasis queda bajo la rampa
      }
      if (c.rail) {   // la barra viaja con el camión (quien grinda se mueve con ella)
        const r = c.rail, sy = Math.sin(yaw), cy = Math.cos(yaw);
        for (const g of r.segs) { g.ax = q.x + sy * g.lz; g.az = q.z + cy * g.lz; g.dx = sy; g.dz = cy; }
        const g = r.segs[0], bx = g.ax + sy * r.len, bz = g.az + cy * r.len;
        c.cab.x = q.x + sy * (c.md.L / 2 - 1.4); c.cab.z = q.z + cy * (c.md.L / 2 - 1.4);   // cabina alta; la caja baja cubre la góndola
        c.box.x = q.x - sy * 1.4; c.box.z = q.z - cy * 1.4; const sx2 = Math.abs(sy) > .7071; c.box.hw = (sx2 ? c.md.L - 3 : c.md.w) / 2; c.box.hd = (sx2 ? c.md.w : c.md.L - 3) / 2;
        r.minx = Math.min(g.ax, bx) - 3.5; r.maxx = Math.max(g.ax, bx) + 3.5; r.minz = Math.min(g.az, bz) - 3.5; r.maxz = Math.max(g.az, bz) + 3.5;
      }
    }
  }
  // destrucción masiva: el vehículo sale volando dando vueltas, sin colisión, y a los 10 s vuelve a su carril (si no estás cerca)
  const parts = c => [c.box, c.cab, c.surf, c.rail].filter(Boolean);
  function smash(c, S) {
    if (c.fly) return false;
    c.fly = { vx: S.vx * .75 + rnd(-3, 3), vy: rnd(8, 12), vz: S.vz * .75 + rnd(-3, 3), rx: rnd(-6, 6), rz: rnd(-6, 6), t: 0 };
    for (const o of parts(c)) o.off = true; c.v = 0; return true;
  }
  function flyStep(c, dt, S) {
    const f = c.fly, g = c.g; f.t += dt;
    if (dt > 0) {
      f.vy -= 26 * dt; g.position.x += f.vx * dt; g.position.y = Math.max(0, g.position.y + f.vy * dt); g.position.z += f.vz * dt;
      if (g.position.y > 0) { g.rotation.x += f.rx * dt; g.rotation.z += f.rz * dt; } else { f.vx *= .9; f.vz *= .9; f.vy = Math.abs(f.vy) > 4 ? -f.vy * .3 : 0; f.rx *= .8; f.rz *= .8; }
    }
    if (f.t > 10 && (!S || Math.hypot(S.x - c.box.x, S.z - c.box.z) > 14)) { c.fly = null; g.position.y = 0; g.rotation.set(0, g.rotation.y, 0); for (const o of parts(c)) o.off = false; }
  }
  return { fuse, update, cars, smash, setNight };
}
