// Drift Flip · el jefe: EL GRAN BICHO, un estegosaurio gigante que da vueltas por las calles del parque; no se le derrota, se le grinda.
import * as THREE from 'three';
import { makeStego } from './beasts.js';
import { ringPath, pathAt } from './traffic.js';
import { RAIL } from '../render/looks.js';
import { clamp, rnd, angDiff } from '../core/math.js';
import { V } from '../core/vec.js';
import { seedAt } from '../core/seed.js';
import { S, LIVE } from '../game/state.js';

export function createBoss({ grad, HULL, mat, glow, part, boxes, rails, railPath, cones, drawPoly, pop, LATE }) {
  // ---- el jefe: EL GRAN BICHO, un estegosaurio gigante que da vueltas por las calles del parque; no se le derrota, se le grinda ----
  // Barras: suben por la cola a cada flanco del lomo y bajan al cuello. Plataforma: el lomo plano sobre las caderas (entre las placas).
  seedAt('g:boss'); const BOSS = (() => {
    const P = ringPath(40, 1, 14), g = new THREE.Group(); g.userData.dyn = true; LIVE.world.add(g);
    // perfil del lomo: altura de arriba según z (caderas arriba, hombros más bajos)
    const TOP = [[-15, 12.6], [-9, 16], [1, 16], [6, 14.6], [10, 12.6], [13, 11]], top = z => { for (let i = 1; i < TOP.length; i++) if (z <= TOP[i][0]) { const [a, ha] = TOP[i - 1], [b, hb] = TOP[i], t = (z - a) / (b - a); return ha + (hb - ha) * t; } return TOP.at(-1)[1]; };
    const { legs, head, jaw, lids, heart } = makeStego({ part, glow, grad, g, top });   // el dibujo, en src/city/beasts.js
    // barras: suben por la cola, recorren el flanco del lomo (arriba, en el borde) y bajan por el cuello
    const Mt = { r: mat(RAIL), i: HULL, s: mat(0x2a2a36) };
    const side = sx => [[sx * 1.2, -36.5, 1.5], [sx * 1.8, -30, 4.6], [sx * 2.8, -23.5, 9.4], [sx * 3.9, -18.5, 12.3], [sx * 5.2, -12, 14.6], [sx * 5.2, -8, 16.3], [sx * 5.2, 1, 16.3], [sx * 5.2, 6, 14.9], [sx * 5, 10, 12.9], [sx * 3, 15, 11.4], [sx * 2.4, 19, 9.6]];
    const rl = [side(-1), side(1)].map(pts => { railPath(pts, false, true); const r = rails.at(-1); r.own = r.boss = r.moving = r.dyn = true; r.lift = 22; drawPoly(g, pts, Mt); return { r, pts }; });
    const box = { x: 0, z: 0, hw: 1, hd: 1, h: 16, floor: true, dyn: true, off: true }; boxes.push(box);   // lomo plano de las caderas: solo existe cuando estás por encima
    for (const L of legs) { L.box = { x: 0, z: 0, hw: 1.9, hd: 1.9, h: L.h, floor: false, dyn: true }; boxes.push(L.box); }
    return { P, g, legs, rl, box, jaw, head, lids, heart, look: 0, blink: 3, s: 30, yaw: 0, ph: 0, seen: false, x: 0, z: 0, roar: 0, puff: 1 };
  })();
  function bossStep(dt, live) {
    const B = BOSS; B.s = (B.s + 4 * dt) % B.P.len;
    const q = pathAt(B.P, B.s), p2 = pathAt(B.P, B.s + 8), ty = Math.atan2(p2.x - q.x, p2.z - q.z);
    B.yaw += angDiff(ty, B.yaw) * Math.min(1, dt * 1.5);
    const dx = q.x - B.x, dz = q.z - B.z; B.x = q.x; B.z = q.z; B.g.position.set(q.x, 0, q.z); B.g.rotation.y = B.yaw;
    const c = Math.cos(B.yaw), s = Math.sin(B.yaw), toW = (x, z) => [q.x + x * c + z * s, q.z - x * s + z * c];
    for (const { r, pts } of B.rl) {
      let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9;
      r.segs.forEach((g, i) => { const [ax, az] = toW(pts[i][0], pts[i][1]), [bx, bz] = toW(pts[i + 1][0], pts[i + 1][1]); g.ax = ax; g.az = az; g.dx = (bx - ax) / g.len; g.dz = (bz - az) / g.len;
        mnx = Math.min(mnx, ax, bx); mxx = Math.max(mxx, ax, bx); mnz = Math.min(mnz, az, bz); mxz = Math.max(mxz, az, bz); });
      r.minx = mnx - 3.5; r.maxx = mxx + 3.5; r.minz = mnz - 3.5; r.maxz = mxz + 3.5;
    }
    [B.box.x, B.box.z] = toW(0, -4); B.box.hw = Math.abs(c) * 4.8 + Math.abs(s) * 5; B.box.hd = Math.abs(s) * 4.8 + Math.abs(c) * 5;
    B.box.off = !(live && S.y > 13);
    for (const L of B.legs) [L.box.x, L.box.z] = toW(L.x, L.z);
    // patas: paso pesado que hace temblar el suelo y patea los conos
    const ph0 = B.ph; B.ph += dt * 2.4;
    for (const L of B.legs) {
      L.lg.rotation.x = Math.sin(B.ph + L.off) * .22;
      if (Math.sin(ph0 + L.off) > 0 && Math.sin(B.ph + L.off) <= 0) {
        const [fx, fz] = toW(L.x, L.z + 1); LATE.dustRing(fx, 0, fz, 10, 6, .8);
        for (const cn of cones) if (!cn.fly && Math.hypot(cn.g.position.x - fx, cn.g.position.z - fz) < 5) { cn.fly = true; cn.v.set(rnd(-8, 8), 14, rnd(-8, 8)); cn.w.set(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)); }
        if (live) { const d = Math.hypot(S.x - fx, S.z - fz); if (d < 90) S.trauma = Math.min(1, S.trauma + .22 * (1 - d / 90)); if (d < 220) LATE.AU.sfx('bossStep', fx, 0, fz); }
      }
    }
    // respira: la mandíbula se entreabre, y al rugir se abre del todo
    B.roar = Math.max(0, B.roar - dt); B.jaw.rotation.x = .04 + .1 * Math.max(0, Math.sin(B.ph * .35)) + (B.roar > 0 ? .45 * Math.sin(Math.min(1, (1.6 - B.roar) / .25) * Math.PI / 2) * Math.min(1, B.roar / .3) : 0);
    // mira al coche si lo tiene cerca y delante, parpadea, y las placas se encienden de noche y al rugir
    { const wx = S.x - q.x, wz = S.z - q.z, a = angDiff(Math.atan2(wx, wz), B.yaw), near = live && Math.hypot(wx, wz) < 70 && Math.abs(a) < 1.6;
      B.look += ((near ? clamp(a, -.5, .5) : Math.sin(B.ph * .13) * .22) - B.look) * Math.min(1, dt * 2.5);
      B.head.rotation.set(Math.sin(B.ph * .5) * .05 - (B.roar > 0 ? .22 * Math.min(1, B.roar / .4) : 0), B.look, 0);
      if ((B.blink -= dt) < -.16) B.blink = 2 + Math.random() * 3.5; for (const l of B.lids) l.visible = B.blink < 0;
      B.heart.emissiveIntensity = clamp(LIVE.LIGHT_C?.night || 0, 0, 1) * (.75 + .25 * Math.sin(B.ph * .8)) + (B.roar > 0 ? .7 * Math.min(1, B.roar) : 0); }
    if (!live) return;
    if ((B.puff -= dt) <= 0) { B.puff = 2 + Math.random() * 2;   // resoplido por la nariz
      if (Math.hypot(S.x - q.x, S.z - q.z) < 160) for (const x of [-1.2, 1.2]) { const [px, pz] = toW(x * .5 + Math.sin(B.look) * 8, 18.6 + Math.cos(B.look) * 8); for (let i = 0; i < 4; i++) LATE.spawn(0xd8d0e0, V(px, 6.9, pz), V(s * rnd(4, 8) + rnd(-1, 1), rnd(.5, 2), c * rnd(4, 8) + rnd(-1, 1)), rnd(1, 1.6), rnd(.6, 1), { drag: 1.5, grow: true }); } }
    const wx = S.x - q.x, wz = S.z - q.z, lx = wx * c - wz * s, lz = wx * s + wz * c, inside = Math.abs(lx) < 5 && lz > -9 && lz < 1;
    const d = Math.hypot(wx, wz); if (d < 75 && !B.seen) { B.seen = true; pop('¡EL GRAN BICHO!', '#ff1f3d'); LATE.AU.sfx('roar', q.x, 8, q.z); B.roar = 1.6; } else if (d > 130) B.seen = false;
    if (S.grind || S.mag || LATE.LOC.ridingApex()) return;
    if (inside && S.grounded && Math.abs(S.y - 16) < .5) { S.x += dx; S.z += dz; }   // de pie en su lomo: te lleva
    else if (S.y < 8.5) for (const L of B.legs) {   // por debajo se pasa entre las patas; si una pata te pisa, te aparta de un manotazo
      const ox = lx - L.x, oz = lz - L.z, dd = Math.hypot(ox, oz); if (dd > 2.6) continue;
      const ux = dd > .01 ? ox / dd : Math.sign(L.x) || 1, uz = dd > .01 ? oz / dd : 0, [nx, nz] = toW(L.x + ux * 3.4, L.z + uz * 3.4);
      S.x = nx; S.z = nz; const wx2 = ux * c + uz * s, wz2 = -ux * s + uz * c; S.vx += wx2 * 14; S.vz += wz2 * 14; S.vy = 9; S.grounded = false;
      S.trauma = Math.min(1, S.trauma + .7); pop('¡EL JEFE TE APARTA!', '#ff1f3d'); LATE.AU.sfx('shove', q.x, 14, q.z); if (S.drifting) LATE.endDrift(true); break;
    }
  }

  return { BOSS, bossStep };
}
