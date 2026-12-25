// Drift Flip · el coche en una barra.
import { sparkColor } from '../car/car-colors.js';
import { clamp, rnd, angDiff } from '../core/math.js';
import { V } from '../core/vec.js';
import { RAIL_VMAX, G } from '../game/constants.js';
import { S, pressed, RACE } from '../game/state.js';

export function createGrind({ railAt, railNear, railBroken, CAR, fxN, spawn, AU, pop, addCombo, balStep, loseCombo, hopStart, LATE }) {
  // en una barra: avanza por ella sin perder la dirección. rx, rz: a la derecha del coche
  function grindStep(dt, thr, sIn, rx, rz) {
    const g = S.grind, r = g.r;
    let q = railAt(r, g.t);
    const boostIdx = r.boosts ? r.boosts.findIndex(b => g.t >= b.a && g.t <= b.b) : -1;
    const inBoost = boostIdx >= 0;
    const maxRailSpd = RACE.on ? 64 : RAIL_VMAX;
    const slope3D = Math.hypot(1, q.dh), sl = r.v3 ? slope3D : 1;   // v3: la velocidad es la de la barra, no la horizontal (caídas casi a plomo)
    const boostCap = r.vtop || clamp(Math.max((r.lift || 18) + 8, (RACE.on ? 40 : 37) / Math.max(1, slope3D * .82)), 24, RACE.on ? 42 : 39);
    if (inBoost) {
      if (g.boostIdx !== boostIdx) {
        g.boostIdx = boostIdx;
        if (g.spd < boostCap) g.spd = Math.min(boostCap, Math.max(g.spd + 6, r.vtop ? 0 : boostCap * .86));
        S.boost = Math.max(S.boost, .85); S.boostL = 1;
        S.trauma = Math.min(1, S.trauma + .22);
        LATE.turboKick(1, 'rail'); AU.sfx('railBoost');
        pop('¡NITRO RAÍL!', '#38e8ff'); addCombo('NITRO RAÍL', 250);
      }
      S.boost = Math.max(S.boost, .45); S.boostL = 1;
      if (g.spd < boostCap) g.spd = Math.min(boostCap, g.spd + (r.vtop ? 40 : 14) * dt);
    } else {
      g.boostIdx = -1;
      const gK = S.boost > 0 && q.dh * g.dir > 0 ? .2 : .5;   // el nitro activo amortigua la gravedad en subidas verticales
      const nPush = S.boost > 0 && g.spd < boostCap * .9 ? 6 : 0;
      g.spd = clamp(g.spd + ((thr && g.spd < 75 ? 5 : 0) + nPush - 1.2 - G * q.dh * g.dir * gK - Math.max(0, g.spd - 75) * .08) * dt, 5, maxRailSpd);   // por encima de 75 solo suben los trucos encadenados (y se pierde despacio)
    }
    if (r.lift) g.spd = Math.max(g.spd, r.lift);
    g.t += g.dir * g.spd * dt / sl;   // cuesta abajo acelera
    if (r.closed) g.t = ((g.t % r.len) + r.len) % r.len;
    q = railAt(r, g.t);
    const base = Math.atan2(q.dx * g.dir, q.dz * g.dir) + (g.slide ? g.side * Math.PI / 2 : g.back ? Math.PI : 0);
    S.yaw += angDiff(base, S.yaw) * Math.min(1, dt * 14); S.w = 0;
    S.x = q.x - Math.sin(S.yaw) * g.axle; S.z = q.z - Math.cos(S.yaw) * g.axle; S.y = q.h - .25;
    S.vx = q.dx * g.dir * g.spd / sl; S.vz = q.dz * g.dir * g.spd / sl; S.vy = q.dh * g.dir * g.spd / sl;
    if (S.combo) S.combo.pts += (120 + g.spd * 3) * dt;   // al cruzar la meta en una barra el combo ya está cobrado
    g.time += dt;
    const cp = V(q.x, q.h + .1, q.z);
    if (inBoost) {
      for (let i = 0; i < 5; i++) spawn(i % 3 === 0 ? 0xffffff : i % 2 ? 0x70f8ff : 0x00d4ff, cp, V(-S.vx * .35 + rnd(-4, 4), rnd(1.5, 6), -S.vz * .35 + rnd(-4, 4)), .32, .16, { g: 18, basic: true });
    } else {
      for (let i = 0, n = fxN('chispas', 3); i < n; i++) spawn(sparkColor(CAR.cfg, i, CAR.neonHex), cp, V(-S.vx * .25 + rnd(-3, 3), rnd(1, 5), -S.vz * .25 + rnd(-3, 3)), .35, .13, { g: 22, basic: true });
    }
    const ck = ((r.np || r.cut) && !r.metal && !r.boss && !r.moving ? .5 : 1) * (inBoost ? .45 : 1) * (r.steady || 1);   // cables y tramos nitro: equilibrio más estable
    if (balStep(g, dt, sIn, ck * (1 + g.time * .1 * ck + Math.min(g.spd, 75) / 60))) {   // perdió el equilibrio: cae hacia ese lado
      const k = Math.sign(g.bal) * 6; S.vx += r.vx || 0; S.vz += r.vz || 0; S.grind = null; S.vy = 4; S.railCd = .5; S.vx += rx * k; S.vz += rz * k;
      S.trauma = .8; loseCombo(); pop('¡TE CAÍSTE!', '#ff1f3d'); AU.sfx('grindFall');
    } else if (pressed.Space && r.sqd !== undefined && g.dir > 0 && g.t > r.len * .45 && Math.abs(sIn) < .3) {   // salto recto en la escuadrilla: al avión siguiente
      r.kick.fly();
    } else if (pressed.Space) {   // bajarse de la barra
      const sp = Math.hypot(S.vx, S.vz) || 1, k = -sIn * 7; S.lastRail = r; S.grind = null; S.vy = 7; S.railCd = .3; const ux = -S.vz / sp, uz = S.vx / sp; S.vx += ux * k + (r.vx || 0); S.vz += uz * k + (r.vz || 0); AU.sfx('grindOff');
    } else if (r.link && r.swing && g.t >= r.len) {   // liana: salto en arco hasta la siguiente
      hopStart(g, r.link);
    } else if (r.link && g.t >= r.len) {   // la barra-ascensor desemboca en la barra infinita
      const L = r.link, n = railNear(L, S.x, S.z), q2 = railAt(L, n.s); g.r = L; g.t = n.s; g.dir = Math.sign(S.vx * q2.dx + S.vz * q2.dz) || 1;
      pop(r.linkName || 'BARRA INFINITA', '#fff'); addCombo(r.linkCombo || 'CIELO', 300); AU.sfx('sky');
    } else if (r.brk && r.brk.length && railBroken(r, g.t)) { S.vx += r.vx || 0; S.vz += r.vz || 0; S.lastRail = r; S.grind = null; S.vy = 3.5 + Math.max(0, S.vy); S.railCd = .3; AU.sfx('grindOff'); pop('¡BARRA ROTA!', '#ff1f3d');   // tramo roto: te caes de la barra
    } else if (r.kick && g.dir > 0 && g.t >= r.len && g.spd >= r.kick.minSpd) {   // final con nitro (torre giratoria): salto potente, y si sales mirando a su objetivo te deja dentro
      LATE.railKick(r);
    } else if (!r.closed && (g.t <= 0 || g.t >= r.len)) { S.vx += r.vx || 0; S.vz += r.vz || 0; S.lastRail = S.skipRail = r; S.grind = null; S.vy = 3.5 + Math.max(0, S.vy); S.railCd = .05; AU.sfx('grindOff'); }   // al acabarse: otra barra justo delante (otro vagón, otro tramo) se puede coger ya
  }

  return { grindStep };
}
