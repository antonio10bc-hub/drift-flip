// Drift Flip · edificio que se dobla: dos torres que, al acercarte, curvan su base en un half pipe gigante.
import * as THREE from 'three';
import { RAIL } from '../render/looks.js';
import { clamp, smooth } from '../core/math.js';
import { S, LIVE } from '../game/state.js';

export function createBends({ glow, part, boxes, surfs, qpH, CITY, pop, LATE }) {
  const BENDS = CITY.anchors.filter(a => a.type === 'bend').map(a => {
    const R = 12, dm = R * .96, Hc = qpH(R, dm), Wl = 42, Hb = 58, back = 25, N = 12, g = new THREE.Group(); g.position.set(a.cx, 0, a.cz); g.rotation.y = a.rho; g.userData.dyn = true; LIVE.world.add(g);
    const sides = [1, -1].map((sd, si) => {
      const Y = a.rho + sd * Math.PI / 2, col = si ? 0xa8a49c : 0x9aa0ac;
      const surf = { k: 'q', x: a.cx, z: a.cz, yaw: Y, w: Wl, R, dm, Hc, end: dm + 3, s: Math.sin(Y), c: Math.cos(Y) };
      const box = { h: Hb, floor: false, dyn: true }; boxes.push(box);
      const face = f => { const lx = sd * (f + back) / 2; box.x = a.cx + lx * a.c; box.z = a.cz - lx * a.s; box.hw = (a.odd ? Wl : back - f) / 2; box.hd = (a.odd ? back - f : Wl) / 2; };
      face(dm);   // doblado, la pared retrocede 3 m: el coche llega al labio del tubo sin chocar
      const up = new THREE.Group(); up.position.set(sd * dm, Hc, 0); g.add(up);
      const uw = back - dm, uh = Hb - Hc;
      part(up, uw, uh, Wl, col, sd * uw / 2, uh / 2, 0);
      for (let y = 4; y < uh - 3; y += 4.5) {
        part(up, uw + .12, 1.5, Wl + .12, 0x2c4866, sd * uw / 2, y, 0, false);
        part(up, uw + .18, 1.0, 4.2, 0x86cae6, sd * uw / 2, y + .06, ((y * 3) % 28) - 14, false);   // reflejo en cristal
      }
      for (const sz of [-Wl / 2 + .4, -12, 0, 12, Wl / 2 - .4]) part(up, uw + .24, uh, .55, si ? 0x8c8880 : 0x7e8492, sd * uw / 2, uh / 2, sz, false);   // pilastras y parteluces
      part(up, uw + .4, .45, Wl + .4, 0x747886, sd * uw / 2, uh - .2, 0, false);                    // cornisa
      part(up, uw * .5, 2.8, Wl * .4, 0x7e828e, sd * uw * .5, uh + 1.4, 0);
      part(up, 2, 1.2, 2.4, 0xc4c8d0, sd * uw * .5, uh + .6, Wl * .28);                             // climatizador
      part(up, .35, 8, .35, 0x6a7080, sd * uw * .5, uh + 6.8, 0, false);
      part(up, .5, .5, .5, 0, sd * uw * .5, uh + 11, 0, false, glow(0xff3040));                     // baliza roja
      part(up, .5, .4, Wl + .1, RAIL, sd * .25, .2, 0, false);
      const slabs = [];
      for (let k = 0; k < N; k++) {
        const y0 = k * Hc / N, y1 = (k + 1) * Hc / N, ym = (y0 + y1) / 2;
        const m = part(g, 1, y1 - y0, Wl, k % 3 === 1 ? 0x3a4a6a : col, 0, (y0 + y1) / 2, 0), hl = g.children.at(-1);
        slabs.push({ m, hl, uB: Math.sqrt(Math.max(0, R * R - (R - ym) ** 2)) });
      }
      surf.off = true; surfs.push(surf);   // el tubo solo existe con el edificio doblado (se enciende/apaga con .off)
      return { sd, surf, up, slabs, face };
    });
    const B = { a, sides, dm, back, e: 0, tgt: 0, on: false };
    B.set = e => { for (const S of sides) { for (const sl of S.slabs) { const f = dm + (sl.uB - dm) * e, d = back - f, x = S.sd * (f + back) / 2; sl.m.scale.x = d; sl.m.position.x = x; sl.hl.scale.x = d + .09; sl.hl.position.x = x; } S.up.rotation.z = S.sd * .09 * e; } };
    B.set(0); return B;
  });
  function bendStep(dt, live) {
    for (const B of BENDS) {
      const tgt = live && Math.hypot(S.x - B.a.cx, S.z - B.a.cz) < 72 ? 1 : 0;
      if (tgt && !B.tgt) { pop('¡EL EDIFICIO SE DOBLA!', '#ff1f3d'); LATE.AU.sfx('bend', B.a.cx, 12, B.a.cz); S.trauma = Math.min(1, S.trauma + .35); }
      B.tgt = tgt; const e0 = B.e; B.e = clamp(B.e + (tgt ? 1 : -1) * dt / 1.3, 0, 1);
      if (B.e !== e0) { B.set(smooth(B.e)); if (tgt && Math.random() < .5) S.trauma = Math.min(1, S.trauma + dt * .6); }
      const on = B.e > .97;
      if (on !== B.on) { B.on = on; for (const sd of B.sides) { sd.surf.off = !on; sd.face(on ? B.dm + 3 : B.dm); } }
    }
  }

  return { BENDS, bendStep };
}
