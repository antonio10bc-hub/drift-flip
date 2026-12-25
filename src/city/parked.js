// Drift Flip · aparcamientos de clase: coches del taller aparcados; encima se aterriza y a más de 13 m/s salen volando.
import { makeCar } from '../car/car.js';
import { rnd } from '../core/math.js';
import { V } from '../core/vec.js';
import { seedAt } from '../core/seed.js';
import { S, LIVE } from '../game/state.js';

export function createParked({ part, boxes, CITY, pop, LATE }) {
  // ---- aparcamientos de clase (anchors 'parking' de la ciudad): coches del taller aparcados; encima se aterriza y a más de 13 m/s salen volando ----
  function parkHit(x, z) {
    if (LATE.MODES.over) return;
    for (const P of PARKED) {
      if (P.fly || Math.abs(x - P.x) > P.box.hw + 2.6 || Math.abs(z - P.z) > P.box.hd + 2.6 || Math.hypot(x - P.x, z - P.z) > Math.max(P.box.hw, P.box.hd) + 2.4) continue;   // margen: el morro del coche
      P.fly = { vx: S.vx * .7 + rnd(-3, 3), vy: rnd(7, 11), vz: S.vz * .7 + rnd(-3, 3), rx: rnd(-6, 6), rz: rnd(-6, 6) }; P.t = LIVE.simT; P.box.h = 0;
      LIVE.score += 150; S.vx *= .91; S.vz *= .91; S.trauma = Math.min(1, S.trauma + .35); pop('¡APARCADO! +150', '#f2c230');
      LATE.AU.sfx('smash', 'metal', P.x, .8, P.z, 1.4); LATE.AU.sfx('crash', .7);
      for (let i = 0; i < 16; i++) LATE.spawn(i % 3 ? 0x3a3a46 : 0xf4f4ec, V(P.x + rnd(-1.5, 1.5), rnd(.4, 1.4), P.z + rnd(-1.5, 1.5)), V(S.vx * rnd(.2, .6) + rnd(-4, 4), rnd(3, 8), S.vz * rnd(.2, .6) + rnd(-4, 4)), rnd(.7, 1.2), rnd(.2, .4), { g: 26 });
    }
  }
  const PARKED = (() => {
    const keep = Math.random, out = [];
    for (const a of CITY.anchors.filter(a => a.type === 'parking')) {
      seedAt('g:aparc:' + a.seed);
      a.spots.forEach(([x, z], k) => {
        const C = makeCar(part, { persist: false }); C.setClase(a.cls); if (k) C.random();   // la primera plaza: el coche de serie de la clase
        const g = C.car, yaw = a.rho + (k % 2 ? -1 : 1) * Math.PI / 2; g.position.set(x, 0, z); g.rotation.y = yaw; g.userData.dyn = true; LIVE.world.add(g);
        const along = Math.abs(Math.sin(yaw)) > .7071, box = { x, z, hw: along ? 2.3 : 1.05, hd: along ? 1.05 : 2.3, h: 1.45, floor: true };
        boxes.push(box); out.push({ C, cls: a.cls, g, x, z, yaw, box, fly: null, t: 0 });
      });
    }
    Math.random = keep; return out;
  })();

  return { parkHit, PARKED };
}
