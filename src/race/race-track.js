// Drift Flip · el coche y la pista del circuito: rescates, bordes, en qué punto del trazado va y atajos.
import { sparkColor } from '../car/car-colors.js';
import { TAU, clamp, rnd, angDiff } from '../core/math.js';
import { V } from '../core/vec.js';
import { G } from '../game/constants.js';
import { S, RACE, LIVE } from '../game/state.js';

export function createRaceTrack({ BWALL, CAR, spawn, dustRing, AU, elCombo, pop, trackWallStart, placeAt, LATE }) {
  // caer al agua, a un hueco o fuera de la pista (casi imposible con la barrera): se pierde el combo y el coche vuela de vuelta a la pista
  function raceRescue(msg) {
    if (RACE.resc) return;
    if (S.combo) AU.sfx('lose'); S.combo = null; elCombo.hidden = true;
    // si te caes de un atajo, vuelves al punto de la pista que corresponde a lo que llevabas recorrido de él (ni más adelante ni más atrás)
    const CL = RACE.T.CL, n = CL.length; let i = RACE.cutI != null ? RACE.cutI : RACE.T.near(S.x, S.z, RACE.idx); RACE.cutI = null; for (let k = 0; k < n && CL[i].gap; k++) i = (i + 1) % n;
    if (LATE.AUTO.on) LATE.AUTO.log(msg); { const ch = cutHere(); LATE.AUTO.lastResc = msg + ' (' + S.x.toFixed(0) + ', ' + S.z.toFixed(0) + ', y ' + S.y.toFixed(1) + (ch ? ', atajo ' + Math.round(ch.f * 100) + '%' : '') + ')'; }
    for (let k = 0; k < 40 && CL[(i + 8) % n].gap; k++) i = (i + 1) % n;
    const q = CL[(i + 8) % n], T = 1.05;
    const c = sparkColor(CAR.cfg, 0, CAR.neonHex);
    for (let k = 0; k < 40; k++) spawn(k % 3 ? c : 0xffffff, V(S.x, S.y + .6, S.z), V(rnd(-7, 7), rnd(3, 12), rnd(-7, 7)), rnd(.5, .9), rnd(.2, .45), { g: 22, basic: k % 2 === 0 });
    S.y = Math.max(S.y, .4);
    const dx = q.x - S.x, dz = q.z - S.z, dy = q.y + .4 - S.y;
    S.grind = S.wall = S.lip = S.mag = S.manual = S.trick = S.vflip = S.chute = S.hop = null; S.drifting = false; S.driftT = S.turboT = S.driftScore = 0;
    S.grounded = false; S.cat = true; S.railCd = T + .4; S.apex = null; S.airYaw = 0; S.w = 0;
    S.vx = dx / T; S.vz = dz / T; S.vy = (dy + .5 * G * T * T) / T; S.yaw = q.h;
    RACE.resc = { t: 0, yaw: q.h, i: (i + 8) % n }; RACE.slow = .18; S.trauma = Math.min(1, S.trauma + .5);
    pop(msg, '#fff'); AU.sfx('ui', 'part'); LATE.RHUD.flash('#fff');
  }
  function rescueStep(dt) {
    const r = RACE.resc; r.t += dt; S.yaw = r.yaw; S.w = 0; S.trick = null; S.vflip = null; S.chute = null;
    for (let k = 0; k < 3; k++) spawn([0xffffff, 0xffe070, 0x8ad8f0][k], V(S.x + rnd(-.8, .8), S.y + .5 + rnd(-.4, .4), S.z + rnd(-.8, .8)), V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)), .45, rnd(.2, .35), { basic: true });
    if (S.grounded || S.grind || r.t > 2.4) {
      const q = RACE.T.CL[r.i], v = 24; RACE.resc = null; S.cat = false;
      if (!S.grounded && !S.grind) placeAt({ x: q.x, z: q.z, yaw: q.h, y: q.y + 1 });
      S.vx = q.dx * v; S.vz = q.dz * v; S.boost = Math.max(S.boost, .5);
      dustRing(S.x, S.y, S.z, 18, 9, .7);
      for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; spawn(k % 2 ? 0xffe070 : 0xffffff, V(S.x, S.y + .3, S.z), V(Math.cos(a) * 12, rnd(1, 4), Math.sin(a) * 12), .35, .35, { basic: true }); }
      pop('¡DE VUELTA!', '#fff'); AU.sfx('land');
    }
  }
  // barrera de la pista: empuja hacia dentro conservando la velocidad a lo largo (desvía, no frena); contra la pared de una curva, wallride
  function raceEdge(dt) {
    const R = RACE.R, CL = R.cl;
    if (S.grind || S.wall || S.lip || S.mag || S.hop || RACE.resc) return;
    const i = RACE.T.near(S.x, S.z, RACE.idx), p = CL[i], lx = -p.dz, lz = p.dx, off = (S.x - p.x) * lx + (S.z - p.z) * lz, a = Math.abs(off), sd = Math.sign(off) || 1;
    const e = R.edge[R.si(sd)][i];
    if (a > R.HWS + 2.2) {   // fuera de la pista (solo por una abertura o al soltarse de un atajo): si toca el suelo de fuera, de vuelta a la pista
      const ch = cutHere();
      if (ch) {   // dentro del pasillo de un atajo: solo si te caes de su tablero (al suelo de debajo)
        if (S.grounded && S.y < ch.y - 2.5) { RACE.outT += dt; if (RACE.outT > .5) { RACE.outT = 0; raceRescue('¡FUERA DEL ATAJO!'); } } else RACE.outT = 0;
        return;
      }
      const ed = R.edge[R.si(sd)], N = CL.length; let nearOpen = false; for (let d = -45; d <= 45 && !nearOpen; d += 3) nearOpen = !ed[(i + d + N) % N];   // junto a una abertura se vuelve por ella
      if (!nearOpen && S.grounded && S.y < p.y + .8) { RACE.outT += dt; if (RACE.outT > .35) { RACE.outT = 0; raceRescue('¡FUERA DE PISTA!'); } } else RACE.outT = 0;
      return;
    }
    RACE.outT = 0;
    if (!e || a <= R.lim || S.y < p.y - 1.5 || S.y > p.y + 32) return;
    const vn = (S.vx * lx + S.vz * lz) * sd, tan = S.vx * p.dx + S.vz * p.dz;
    if (e === 2 && Math.abs(tan) > 14 && vn > 1.5 && S.y < p.y + 3.2) { trackWallStart(i, sd, tan); return; }
    S.x -= lx * sd * (a - R.lim); S.z -= lz * sd * (a - R.lim);
    if (vn <= 0) return;
    S.vx -= lx * sd * vn * 1.25; S.vz -= lz * sd * vn * 1.25;   // rebote suave: lo que iba hacia fuera se pierde, lo que va a lo largo se queda
    if (S.grounded) { const dir = Math.sign(tan) || 1; S.yaw += angDiff(Math.atan2(p.dx * dir, p.dz * dir), S.yaw) * clamp(vn * .05, 0, .5); }
    if (vn > 5) {   // roce fuerte: chispas a lo largo de la barrera, la valla holográfica se enciende
      const cp = V(S.x + lx * sd * 1.1, S.y + .6, S.z + lz * sd * 1.1);
      for (let k = 0; k < 16; k++) spawn(k % 3 ? 0xffe070 : 0xffffff, cp, V(p.dx * tan * .3 + rnd(-3, 3), rnd(1, 6), p.dz * tan * .3 + rnd(-3, 3)), .4, .14, { g: 25, basic: true });
      S.trauma = Math.min(1, S.trauma + vn / 40);
      if (LATE.AUTO.on) LATE.AUTO.st.hits++;
      if (R.holo[i]) { BWALL.uHit.value = 1; AU.sfx('holoZap', S.x, S.y + 1, S.z); } else AU.sfx('crash', clamp(vn / 25, .2, .7));
    }
  }
  // índice de la pista en el que estás: en un atajo, el que corresponde a lo recorrido de él (si no, el más cercano saltaría adelante y atrás
  // y el puesto parpadearía); tras soltarte del atajo se conserva hasta que vuelves a tocar la pista; durante el rescate, el punto al que vuelas
  function raceIdx(prev) {
    const CL = RACE.T.CL, n = CL.length;
    if (RACE.resc) return RACE.resc.i;
    if (S.leap) return LATE.LEAP.idx();
    const g = S.grind, ref = g && g.r.cutRef;
    if (ref) { const c = ref.c, f = clamp((ref.off + clamp(g.t, 0, g.r.len)) / c.len, 0, 1), d = ((c.s1 - c.s0) % n + n) % n; RACE.cutI = Math.round(c.s0 + d * f) % n; RACE.cutT = LIVE.simT; return RACE.cutI; }
    const j = RACE.T.near(S.x, S.z, prev);
    {   // atajos con mecánica propia (tablero, muro, camino): fuera de la pista, lo recorrido de su línea
      const ch = cutHere(), p = CL[j];
      if (ch && Math.hypot(S.x - p.x, S.z - p.z) > RACE.R.HWS + .5) { const c = ch.c, d = ((c.s1 - c.s0) % n + n) % n; RACE.cutI = Math.round(c.s0 + d * ch.f) % n; RACE.cutT = LIVE.simT; return RACE.cutI; }
    }
    if (RACE.cutI != null) {
      const p = CL[j], off = Math.hypot(S.x - p.x, S.z - p.z);
      if (off > RACE.R.HWS + 2 && LIVE.simT - RACE.cutT < 6) return RACE.cutI;
      RACE.cutI = null;
    }
    return j;
  }
  // en qué atajo con mecánica propia estás (DISENO.md §18.5): el punto más cercano de su línea si estás dentro de su pasillo (una vez por paso)
  function cutHere() {
    if (cutHere.t === LIVE.simT && cutHere.x === S.x) return cutHere.v; cutHere.t = LIVE.simT; cutHere.x = S.x;
    let best = null;
    for (const c of RACE.R.cuts) {
      const L = c.path; if (!L) continue; let bi = -1, bd = 1e18;
      for (let i = 0; i < L.length; i += 4) { const d = (L[i].x - S.x) ** 2 + (L[i].z - S.z) ** 2; if (d < bd) { bd = d; bi = i; } }
      if (bd > (c.hw + 12) ** 2) continue;
      for (let i = Math.max(0, bi - 4); i <= Math.min(L.length - 1, bi + 4); i++) { const d = (L[i].x - S.x) ** 2 + (L[i].z - S.z) ** 2; if (d < bd) { bd = d; bi = i; } }
      const d = Math.sqrt(bd), p = L[bi]; if (d > c.hw + 2.5 || (best && d > best.d)) continue;
      best = { c, i: bi, d, f: bi / (L.length - 1), y: p.y, off: (S.x - p.x) * -p.dz + (S.z - p.z) * p.dx };
    }
    return cutHere.v = best;
  }
  // muro del atajo del puerto (kind 'wall'): pegado a él con velocidad, wallride largo; no se atraviesa
  function cutWallEdge() {
    if (S.wall || S.grind || S.hop || RACE.resc) return;
    const ch = cutHere(); if (!ch || !ch.c.wall) return;
    const src = ch.c.wall, L = src.cl, p = L[ch.i], tan = S.vx * p.dx + S.vz * p.dz;
    if (!src.ok(ch.i) || S.y > p.y + 3.5) return;
    if (ch.off < -.35 && tan > 8 && S.railCd <= 0) { trackWallStart(ch.i, -1, tan, src); return; }
    if (ch.off < -1.05) { const lx = -p.dz, lz = p.dx, vn = S.vx * lx + S.vz * lz; S.x += lx * (-1.05 - ch.off); S.z += lz * (-1.05 - ch.off); if (vn < 0) { S.vx -= lx * vn; S.vz -= lz * vn; } }
  }

  return { raceRescue, rescueStep, raceEdge, raceIdx, cutHere, cutWallEdge };
}
