// Drift Flip · rompibles de la calle: cómo se parte cada uno.
import { rnd } from '../core/math.js';
import { V } from '../core/vec.js';
import { fmt } from '../core/dom.js';
import { S, LIVE } from '../game/state.js';

export function createSmash({ CITY, CASAS, FXL, spawn, dustRing, DEB, megaOn, AU, glassT, pop, LATE }) {
  // cómo se parte cada rompible: farolas y postes en dos tramos, cajas y palés en tablas, bidones enteros, árboles por la mitad
  const MBRK = new Set();   // rompibles rotos en destrucción masiva (vuelven rebobinados a los 10 s)
  const FRAC = { lamp: { size: 3.6 }, crate: { planks: 3 }, drum: { size: 3 }, tree: { size: 1.8 }, bush: { size: 1.4 }, casa: { size: 1.5, max: 60, life: 5 }, def: { size: 1.6 } };
  const inCasa = (o, x, z) => Math.abs(o.x - x) < o.hw + 2 && Math.abs(o.z - z) < o.hd + 2;   // la casa de la meta del parque es un rectángulo, no un círculo
  // el rival también la atraviesa: se rompe a su paso, sin puntos para nadie
  function casaRival(r) {
    const BK = CITY.brk; for (const o of CASAS) if (!o.broken && r.y < o.h && inCasa(o, r.x, r.z_)) {
      BK.smash(o); o.t = LIVE.simT; o.asmT = 0; FXL.push([LIVE.simT, 'b', o]); if (megaOn()) MBRK.add(o); AU.sfx('smash', 'concrete', o.x, 1.5, o.z, 2); dustRing(o.x, 0, o.z, 12, 5, .7);
      DEB.frac(BK.parts(o), { x: r.x, z: r.z_, vx: r.vx, vz: r.vz, gy: 0 }, { ...FRAC.casa, H: o.h });
    }
  }
  const casasUp = () => { for (const o of CASAS) if (o.broken) { CITY.brk.fix(o); FXL.push([LIVE.simT, 'B', o]); o.asmT = 0; MBRK.delete(o); } };   // al empezar un duelo o el reto, en pie
  function brkSmash(BK, o, shock = false) {
    BK.smash(o); o.t = LIVE.simT; FXL.push([LIVE.simT, 'b', o]); o.asmT = 0;
    if (megaOn()) { MBRK.add(o); LATE.dxAdd(o.glass ? 3000 : 2000 + o.h * 1500, o.glass ? 10 : 25, false); }
    if (o.glass) {   // jarrones: casi no frenan (se arrasa la nave entera) y cuentan aparte; el cristal sí estalla en esquirlas
      LIVE.score += 40; if (!shock) { S.vx *= .99; S.vz *= .99; } S.trauma = Math.min(1, S.trauma + .06);
      if (LIVE.simT - glassT.s > .06) { glassT.s = LIVE.simT; AU.sfx('smash', 'glass', o.x, 1.5, o.z, 1.2); }
      if (LIVE.simT - glassT.t > 2.5) glassT.n = 0; glassT.t = LIVE.simT; glassT.n++;
      if (glassT.n % 10 === 0) { LIVE.score += glassT.n * 20; pop('¡CRISTALERÍA ×' + glassT.n + '! +' + fmt(glassT.n * 20), '#8ad8f0'); }
      const n = 10 + Math.min(14, o.h * 2 | 0);
      for (let i = 0; i < n; i++) spawn(o.cols[i % o.cols.length], V(o.x + rnd(-o.r, o.r), rnd(.3, Math.max(.5, o.h)), o.z + rnd(-o.r, o.r)), V(S.vx * rnd(.3, .9) + rnd(-4, 4), rnd(3, 9), S.vz * rnd(.3, .9) + rnd(-4, 4)), rnd(.8, 1.4), rnd(.25, .5), { g: 26 });
      return;
    }
    const kind = o.lamp ? 'lamp' : LATE.brkKind(o);
    LIVE.score += 25; if (!shock) { S.vx *= .975; S.vz *= .975; S.trauma = Math.min(1, S.trauma + .12); } AU.sfx('smash', o.casa ? 'concrete' : kind, o.x, o.h / 2, o.z, 1 + o.h / 6);
    if (o.casa && !shock) { LATE.bigHit(o.x, 1.5, o.z, 1); AU.sfx('crash', .75); LATE.showTrick('¡CASA ROTA!', LATE.addCombo('CASA', 500)); if (LATE.mine()) LATE.GCALL.house(); }   // la meta del circuito del parque
    DEB.frac(BK.parts(o), { x: S.x, z: S.z, vx: S.vx, vz: S.vz, gy: 0 }, { ...(FRAC[kind] || FRAC.def), H: o.h });
    if (o.hydrant && LIVE.CITYFX) LIVE.CITYFX.triggerGeyser(o.x, o.z);                                          // hidrante roto → géiser de agua interactivo
    if (o.vending) {                                                                                  // jihanki rota → lluvia de latas de colores
      const cans = o.cols.slice(1);
      for (let i = 0; i < 14; i++) spawn(cans[i % cans.length], V(o.x + rnd(-.5, .5), rnd(.8, 2.0), o.z + rnd(-.5, .5)), V(S.vx * rnd(.2, .6) + rnd(-5, 5), rnd(4, 10), S.vz * rnd(.2, .6) + rnd(-5, 5)), rnd(.9, 1.5), rnd(.16, .24), { g: 24 });
    }
    for (let i = 0; i < 6; i++) spawn(o.cols[i % o.cols.length], V(o.x + rnd(-o.r, o.r) * .6, rnd(.3, Math.max(.5, o.h * .6)), o.z + rnd(-o.r, o.r) * .6), V(S.vx * rnd(.2, .6) + rnd(-3, 3), rnd(2, 6), S.vz * rnd(.2, .6) + rnd(-3, 3)), rnd(.5, .9), rnd(.12, .22), { g: 26 });   // astillas pequeñas: solo detalle
    dustRing(o.x, 0, o.z, 8, 3.5, .6);
  }

  return { MBRK, inCasa, casaRival, casasUp, brkSmash };
}
