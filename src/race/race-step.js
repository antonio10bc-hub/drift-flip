// Drift Flip · carrera en marcha: rebufo, puesto, golpes con rivales, vueltas, meta y medallas.
import * as THREE from 'three';
import { sparkColor } from '../car/car-colors.js';
import { medalTimes } from './racers.js';
import { TAU, clamp, rnd, angDiff } from '../core/math.js';
import { V } from '../core/vec.js';
import { TB_MAX } from '../game/constants.js';
import { S, K, RACE, LIVE } from '../game/state.js';

export function createRaceStep({
  scene, CAR, spawn, dustRing, AU, MSLOW, pop, STATS, mine, addCombo, showTrick, bankCombo, occWarm, turboKick, endDrift, METER, LAPS, rk, saveRec,
  raceId, raceRescue, rescueStep, raceEdge, raceIdx, cutHere, cutWallEdge, LATE,
}) {
  function raceDraft(dt) {
    const sp = Math.hypot(S.vx, S.vz); let on = false;
    if (sp > 20 && S.grounded && RACE.go !== null && !RACE.resc) {
      const fx = S.vx / sp, fz = S.vz / sp;
      for (const r of RACE.riv.list) { const dx = r.x - S.x, dz = r.z - S.z, al = dx * fx + dz * fz, la = Math.abs(dx * fz - dz * fx); if (al > 3 && al < 22 && la < 2.4 && Math.abs(r.y - S.y) < 1.5) { on = true; break; } }
    }
    if (RACE.draft < 0) { RACE.draft = Math.min(0, RACE.draft + dt); return; }   // recién lanzado: un respiro
    if (!on) { RACE.draft = Math.max(0, RACE.draft - dt * 2); return; }
    RACE.draft += dt; S.vx += S.vx / sp * 5 * dt; S.vz += S.vz / sp * 5 * dt;
    // líneas de aire: de la cola del rival hacia el coche, más cuantas más cargado (y el viento silba: audio.js)
    const kq = clamp(RACE.draft / 1.3, 0, 1);
    for (let k = 0; k < 2 + kq * 3; k++) { const a = rnd(0, TAU), rr = rnd(1, 2.6) * (1.2 - kq * .4); spawn(k % 3 ? 0xffffff : 0xbfeaff, V(S.x + Math.cos(a) * rr + S.vx * .12, S.y + .7 + Math.sin(a) * rr * .6, S.z + Math.sin(a) * rr + S.vz * .12), V(-S.vx * .7, 0, -S.vz * .7), .28, .07 + kq * .06, { basic: true }); }
    if (RACE.draft > 1.3) {
      RACE.draft = -2.5; S.boostL = Math.max(S.boostL || 0, 1); S.boost = Math.max(S.boost, 1); turboKick(1, 'air'); AU.sfx('draftGo'); AU.sfx('turbo', 1);
      showTrick('¡REBUFO!', addCombo('REBUFO', 150)); if (LATE.AUTO.on) LATE.AUTO.st.draft++;
    }
  }
  function raceSlow(dt) { if (MSLOW.t > 0) { MSLOW.t -= dt; return dt * (MSLOW.t > .15 ? .3 : .65); } if (!RACE.on || RACE.slow <= 0) return dt; RACE.slow -= dt; return dt * (RACE.slow > .12 ? .25 : .6); }   // cámara lenta del choque
  const ordinal = n => n + 'º';
  const MEDAL = ['', 'ORO', 'PLATA', 'BRONCE'], MEDAL_C = ['', '#f2c230', '#c8ccd8', '#c8844a'];
  function raceProg() {   // metros de pista recorridos desde la salida (para la clasificación)
    const n = RACE.T.N, i = RACE.idx < 0 ? RACE.T.near(S.x, S.z) : RACE.idx, f = ((i - RACE.R.startS) % n + n) % n;
    return RACE.lap === null ? (f > n / 2 ? f - n : f) : RACE.lapN * RACE.R.L + f;
  }
  function racePlace() { const me = raceProg(); return 1 + RACE.riv.list.filter(r => RACE.riv.prog(r) > me).length; }
  const hexNum = c => typeof c === 'string' ? parseInt(c.slice(1), 16) : c;
  // real: paso sin cámara lenta. El cronómetro de carrera (RACE.clk) cuenta tiempo real: la cámara lenta de un choque no regala décimas
  // rampas que se leen (DISENO.md §18.11): el labio de la rampa a la que vas late con un halo que crece y se apaga
  const KP = { m: null };
  function kickPulse() {
    if (!KP.m) { KP.m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xfff6b0, transparent: true, opacity: .6, depthWrite: false, fog: false })); scene.add(KP.m); }
    const m = KP.m; let best = null, bd = 55 * 55;
    if (RACE.on && !RACE.resc && !S.grind && !S.hop) { const sp = Math.hypot(S.vx, S.vz) || 1, fx = S.vx / sp, fz = S.vz / sp, h = Math.atan2(fx, fz); for (const k of RACE.R.kicks) { const dx = k.x - S.x, dz = k.z - S.z, d = dx * dx + dz * dz; if (d < bd && dx * fx + dz * fz > 5 && Math.abs(k.y - S.y) < 6 && Math.abs(angDiff(k.yaw, h)) < .7) { bd = d; best = k; } } }
    m.visible = !!best; if (!best) return;
    const fin = RACE.lapN === LAPS - 1 && !RACE.done;
    const ph = (LIVE.simT * (fin ? 3.8 : 2.5)) % 1, d = Math.sqrt(bd);
    m.material.color.setHex(fin ? 0xffb840 : 0xfff6b0);
    m.position.set(best.x, best.y + .1, best.z); m.rotation.y = best.yaw; m.scale.set(best.w + .4 + ph * (fin ? 2.1 : 1.4), .25 + ph * (fin ? .9 : .6), .5 + ph * .5); m.material.opacity = (1 - ph) * (fin ? .9 : .75) * clamp(1.5 - d / 55, 0, 1);
  }
  function raceStep(dt, real = dt) {
    kickPulse(); if (RACE.go !== null && !RACE.occ) occWarm(1.5);
    RACE.clk = (RACE.clk || 0) + real;
    const R = RACE.R, CL = RACE.T.CL;
    if (RACE.cd > 0) {   // semáforo: 3 (3.6..2.6), 2 (2.6..1.6), 1 (1.6..0.6), ¡YA! · boost si aceleras en la 2ª mitad del segundo 2 (1.6..2.1)
      const before = Math.ceil(RACE.cd - .6); RACE.cd -= dt; const now = Math.ceil(RACE.cd - .6);
      const sp = R.spawn; S.x = sp.x; S.z = sp.z; S.vx = S.vz = 0;
      const thr = !!(K.KeyW || K.ArrowUp);
      if (thr && !RACE.thrPrev) {
        if (RACE.cd <= 2.1 && RACE.cd > 1.55) {
          RACE.launch = 1; AU.sfx('turboReady', 2);
          const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), p = V(S.x - fx * 2.1, S.y + .5, S.z - fz * 2.1);
          for (let k = 0; k < 14; k++) spawn(k % 2 ? 0xf2c230 : 0x5ad06a, p, V(-fx * rnd(6, 14) + rnd(-2, 2), rnd(1, 4), -fz * rnd(6, 14) + rnd(-2, 2)), .35, .2, { basic: true });
        } else RACE.launch = RACE.cd > 2.1 ? -1 : RACE.launch === 1 ? 1 : -2;   // pronto o tarde: el semáforo lo dice
      }
      RACE.thrPrev = thr;
      if (RACE.launch === 1 && thr && Math.random() < .35) {
        const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
        spawn(0xf2c230, V(S.x - fx * 2.2 + rnd(-.4, .4), S.y + .45, S.z - fz * 2.2 + rnd(-.4, .4)), V(-fx * rnd(5, 10), rnd(.5, 2), -fz * rnd(5, 10)), .22, .16, { basic: true });
      }
      LATE.RHUD.sweet(RACE.cd, RACE.launch);
      if (now !== before && now >= 1) { LATE.RHUD.count(now); AU.sfx('count', now); }
      if (RACE.cd <= 0) {
        RACE.go = RACE.clk; LATE.RHUD.count(0); AU.sfx('count', 0);
        if (RACE.launch === 1 && thr) {
          const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
          S.vx = fx * 18; S.vz = fz * 18; S.boost = 1.25; S.boostL = 1; turboKick(1);
          pop('¡SALIDA PERFECTA!', '#f2c230'); AU.sfx('turbo', 2);
        } else AU.sfx('turbo', 1);
      }
    }
    if (RACE.resc) rescueStep(dt); else if (!LATE.LEAP.race(dt)) { raceEdge(dt); cutWallEdge(); }   // salto de fe: ni barrera ni rescates
    {   // atajos con mecánica propia: su nombre al entrar; en el puente colgante (wind), ráfagas de lado que se anuncian con jirones de niebla
      const ch = RACE.resc ? null : cutHere(); RACE.gust = 0;
      if (ch && ch.c.name && ch.f > .02 && ch.f < .5 && RACE.cutIn !== ch.c) { RACE.cutIn = ch.c; pop('¡' + ch.c.name + '!', '#f2c230'); }
      if (!ch && LIVE.simT - (RACE.cutOut || 0) > 3) RACE.cutIn = null; if (ch) RACE.cutOut = LIVE.simT;
      if (ch && (ch.c.kind === 'deck' || ch.c.kind === 'trail') && !S.grounded && !S.grind && !S.wall && !S.hop && S.y > ch.y - 1.5) {   // en el aire sobre el atajo: en el aire no se gira, así que la línea te lleva (gira la velocidad hacia ella y te acerca al centro)
        const p = ch.c.path[ch.i], sp = Math.hypot(S.vx, S.vz) || 1, h = Math.atan2(S.vx, S.vz), dh = angDiff(Math.atan2(p.dx, p.dz), h);
        if (Math.abs(dh) < 1.2) { const a = clamp(dh, -1.6 * dt, 1.6 * dt), lx = -p.dz, lz = p.dx, pull = clamp(-ch.off * 1.5, -6, 6) * dt; S.vx = Math.sin(h + a) * sp + lx * pull; S.vz = Math.cos(h + a) * sp + lz * pull; S.yaw += a; }
      }
      if (ch && ch.c.wind && !S.grind) {
        const T = 4.2, k = Math.floor(LIVE.simT / T), fr = (LIVE.simT % T) / T, dir = k % 2 ? 1 : -1, g = fr < .45 ? Math.sin(Math.PI * fr / .45) ** 2 : 0, pre = fr > .8 ? (fr - .8) / .2 : 0;
        const p = ch.c.path[ch.i], lx = -p.dz, lz = p.dx; RACE.gust = Math.max(g, pre * .3);
        const wk = clamp((ch.f - .1) / .15, 0, 1) * clamp((.95 - ch.f) / .1, 0, 1);   // ni al entrar ni al salir: el viento sopla en mitad del puente
        S.vx += lx * dir * g * wk * ch.c.wind * dt; S.vz += lz * dir * g * wk * ch.c.wind * dt;
        const nd = (k + (fr > .8 ? 1 : 0)) % 2 ? 1 : -1;   // los jirones van del lado del que vendrá (o viene) la ráfaga
        for (let q = 0; q < RACE.gust * 4; q++) { const a = rnd(-12, 12), h = rnd(-.5, 3); spawn(q % 2 ? 0xf4f0e8 : 0xd8d0c4, V(S.x + p.dx * a - lx * nd * 9, S.y + h, S.z + p.dz * a - lz * nd * 9), V(lx * nd * rnd(14, 22) + S.vx * .8, rnd(-.5, .5), lz * nd * rnd(14, 22) + S.vz * .8), .7, rnd(.2, .4), { basic: true }); }
      }
    }
    for (const r of RACE.riv.list) if (r.warnNew) { r.warnNew = false; if (Math.hypot(r.x - S.x, r.z - S.z) < 14) pop('¡CUIDADO: ' + r.name + '!', r.def.col); }   // BRASA avisa antes de echarse encima
    RACE.hitCd = Math.max(0, RACE.hitCd - dt); RACE.padCd = Math.max(0, RACE.padCd - dt);
    const hit = RACE.riv.collide(S, !!(S.grind || S.wall || S.lip || S.mag || RACE.resc || S.leap));
    if (hit) {   // choque con un rival: más suave (poca cámara lenta, empujón corto) y con mucho más efecto
      if (RACE.clk - (RACE.slowAt ?? -9) > 4) { RACE.slow = .28; RACE.slowAt = RACE.clk; }   // con 9 rivales los golpes se encadenan: una cámara lenta cada 4 s como mucho
      S.trauma = Math.min(1, S.trauma + hit.J / 28); S.w += rnd(-1, 1) * hit.J * .03; S.compV += hit.J * .05;
      const p = V(hit.x, hit.y, hit.z), rc = hexNum(hit.r.def.col), mine = sparkColor(CAR.cfg, 0, CAR.neonHex);
      for (let i = 0; i < 36; i++) spawn([0xffffff, 0xffe070, rc, mine][i % 4], p, V(rnd(-10, 10), rnd(2, 11), rnd(-10, 10)), .6, rnd(.12, .22), { g: 25, basic: true });
      for (let i = 0; i < 10; i++) spawn(i % 2 ? rc : 0xffffff, p, V(rnd(-6, 6), rnd(4, 10), rnd(-6, 6)), rnd(.7, 1.1), rnd(.25, .4), { g: 30 });   // lascas de pintura
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; spawn(i % 2 ? rc : 0xffffff, p, V(Math.cos(a) * 14, .5, Math.sin(a) * 14), .22, .3, { basic: true }); }   // onda del golpe
      dustRing(hit.x, hit.y - .6, hit.z, 10, 7, .55); LATE.RHUD.flash(hit.r.def.col);
      AU.sfx('crash', clamp(hit.J / 16, .35, 1)); pop('¡CHOQUE CON ' + hit.r.name + '!', hit.r.def.col); LIVE.score += Math.round(hit.J * 10);
    }
    if (RACE.hitCd <= 0 && !S.leap) for (const f of R.hits) {   // animales del circuito (ñus, hipopótamos): te lanzan por los aires, nunca te frenan
      const h = f(S); if (!h) continue;
      RACE.hitCd = .5; RACE.slow = .12; S.trauma = Math.min(1, S.trauma + .3);
      if (S.grounded || S.vy < 4) { S.grounded = false; S.manual = null; if (S.drifting) endDrift(true); S.vy = h.launch || 11; S.y += .15; S.apex = null; }
      const p = V(h.x, S.y + .6, h.z); for (let i = 0; i < 18; i++) spawn(i % 2 ? 0xd8b880 : 0xffffff, p, V(rnd(-6, 6), rnd(2, 8), rnd(-6, 6)), .6, .3, { g: 20, drag: 2 });
      AU.sfx('wallJump'); showTrick(h.name, addCombo(h.combo || h.name, h.pts || 200)); break;
    }
    if (RACE.padCd <= 0 && S.grounded) for (const pd of R.pads) {   // aceleradores: al menos a su velocidad, mirando hacia la pista
      const ux = S.x - pd.x, uz = S.z - pd.z, u = ux * pd.dx + uz * pd.dz, v = -ux * pd.dz + uz * pd.dx;
      if (Math.abs(u) > pd.L / 2 || Math.abs(v) > pd.w / 2 || Math.abs(S.y - pd.y) > 1.5) continue;
      const vf = S.vx * pd.dx + S.vz * pd.dz, vl = -S.vx * pd.dz + S.vz * pd.dx, nv = Math.max(vf, pd.v);
      S.vx = pd.dx * nv - pd.dz * vl * .3; S.vz = pd.dz * nv + pd.dx * vl * .3; S.yaw += angDiff(Math.atan2(pd.dx, pd.dz), S.yaw) * .6;
      RACE.padCd = .6; if (pd.soft) { const c = V(S.x, S.y + .4, S.z); for (let k = 0; k < 10; k++) spawn(k % 2 ? 0xf2c230 : 0xffffff, c, V(-pd.dx * rnd(8, 16) + rnd(-2, 2), rnd(0, 2), -pd.dz * rnd(8, 16) + rnd(-2, 2)), .3, .15, { basic: true }); AU.sfx('turboReady', 1); break; }
      S.boost = Math.max(S.boost, .6); turboKick(1); AU.sfx('turbo', 1); break;
    }
    // aros aéreos en los saltos grandes (K.kick2 / dk): recargan media barra de turbo y suman combo
    for (const hp of R.hoops) {
      if (hp.cd > 0) continue;
      const dx = S.x - hp.x, dy = S.y + .7 - hp.y, dz = S.z - hp.z;
      if (dx * dx + dy * dy + dz * dz > hp.r * hp.r) continue;
      hp.cd = 3; hp.hitT = .45;
      S.turboCd = 0; S.turboT = Math.min(TB_MAX, (S.turboT || 0) + TB_MAX * .5);
      const sp = Math.hypot(S.vx, S.vz) || 1; S.vx += S.vx / sp * 4; S.vz += S.vz / sp * 4;
      S.boost = Math.max(S.boost, .65); S.trauma = Math.min(1, S.trauma + .22);
      const c = V(hp.x, hp.y, hp.z);
      for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; spawn(k % 2 ? 0x3ad8ff : 0xf2c230, c, V(Math.cos(a) * 11 + S.vx * .3, Math.sin(a) * 11, S.vz * .3), .45, .24, { basic: true }); }
      showTrick('¡ARO AÉREO!', addCombo('ARO', 300)); AU.sfx('sky');
    }
    // vueltas: cruzar la meta tras pasar por los 3 puntos de control + parciales por sector (S1, S2, S3)
    const n = CL.length, prev = RACE.idx, i = raceIdx(prev); RACE.idx = i;
    if (RACE.go !== null) for (const r of RACE.riv.list) if (r.fin == null && RACE.riv.prog(r) >= LAPS * R.L) r.fin = RACE.clk - RACE.go;   // tiempo de cada rival al cruzar la meta
    raceDraft(dt);
    if (prev >= 0 && RACE.go !== null) {
      const d = ((i - prev) % n + n) % n, st = R.startS, crossed = c => { const k = ((c - prev) % n + n) % n; return k > 0 && k <= d; };
      if (d > 0 && d < n * .4) {
        [.25, .5, .75].forEach((q, b) => { if (crossed((st + Math.round(n * q)) % n)) RACE.cps |= 1 << b; });
        if (RACE.lap !== null && !RACE.done) {
          const rc = RACE.rec[rk()] || {}, goldLap = medalTimes(RACE.T)[0] / LAPS;
          [.333, .667].forEach((q, si) => {
            if (!(RACE.secMask & (1 << si)) && crossed((st + Math.round(n * q)) % n)) {
              RACE.secMask |= 1 << si;
              const tSec = RACE.clk - RACE.lap; RACE.curSec[si] = tSec;
              const ref = rc.sec?.[si] ?? goldLap * ((si + 1) / 3);
              LATE.RHUD.split(si + 1, tSec - ref, rc.sec?.[si] == null);
            }
          });
        }
        if (crossed(st)) {
          if (RACE.lap !== null && RACE.cps === 7 && !RACE.done) {   // tras la meta ya no cuentan vueltas ni récords
            const t = RACE.clk - RACE.lap, rc = RACE.rec[rk()] || (RACE.rec[rk()] = {}), rec = rc.lap == null || t < rc.lap; RACE.last = t; RACE.lapN++; if (LATE.AUTO.on) LATE.AUTO.st.laps.push(+t.toFixed(1));
            RACE.curSec[2] = t;
            const ref3 = rc.sec?.[2] ?? (medalTimes(RACE.T)[0] / LAPS);
            if (RACE.lapN < LAPS) LATE.RHUD.split(3, t - ref3, rc.sec?.[2] == null);
            if (RACE.best == null || t < RACE.best) RACE.best = t;
            if (rec) { rc.lap = t; rc.sec = RACE.curSec.slice(); saveRec(); }
            if (RACE.lapN === LAPS) {   // meta: puesto y tiempo total
              const tot = RACE.clk - RACE.go, pl = racePlace(), me = raceProg(); bankCombo();   // el combo que llevabas se cobra
              for (const r of RACE.riv.list) r.fin = RACE.riv.prog(r) > me ? Math.min(r.fin ?? tot, tot) : null;   // la lista de tiempos cuadra con tu puesto
              if (mine()) { STATS.add('carreras'); if (pl === 1) STATS.add('victorias'); }
              const best = rc.total == null || tot < rc.total; RACE.done = { place: pl, total: tot, rec: best, lapRec: rec };
              const MT = medalTimes(RACE.T), md = MT.findIndex(t => tot <= t) + 1; Object.assign(RACE.done, { medal: md, mt: MT, newMedal: md > 0 && (rc.medal == null || md < rc.medal) }); 
              if (md > 0 && md <= (rc.medal ?? 9)) { const w = RACE.won; RACE.won = { id: RACE.id, cls: RACE.cls, medal: md, prev: w && w.id === RACE.id && w.cls === RACE.cls ? w.prev : rc.medal || 0 }; }   // al volver al globo vuela a su icono (también si la repites; una peor que la guardada, no)
              if (RACE.done.newMedal) rc.medal = md;
              if (md > 0) {   // medalla: confeti de su color; la fanfarria suena cuando se enseña (src/race/medal-show.js)
                const cc = [0, 0xf2c230, 0xd8dce6, 0xd08a4a][md];
                for (let k = 0; k < (RACE.done.newMedal ? 90 : 40); k++) { const a = rnd(0, TAU), v = rnd(3, 9); spawn(k % 3 ? cc : 0xffffff, V(S.x, S.y + 2, S.z), V(Math.cos(a) * v + S.vx * .6, rnd(8, 18), Math.sin(a) * v + S.vz * .6), rnd(1.2, 2.2), rnd(.18, .32), { g: 9 }); }
              }
              METER.track('race_ended', { ...raceId(), clase: CAR.cfg.clase, puesto: pl, segundos: +tot.toFixed(1), medalla: ['ninguna', 'oro', 'plata', 'bronce'][md], record: best });
              if (pl <= 3) finishCannons(pl);
              RACE.slow = .9; LATE.RHUD.flash('#fff'); LATE.RCAM.reset(); LATE.AUTO.k = -1;   // cruce a cámara lenta: desde aquí conduce AUTO.cruise y filma RCAM
              if (LATE.AUTO.on) LATE.AUTO.finish();
              if (best) rc.total = tot; if (rc.place == null || pl < rc.place) rc.place = pl; saveRec();
              LATE.RHUD.end(RACE.done); AU.sfx('finish', pl);
            } else {
              LATE.RHUD.lap(t, rec);
              if (RACE.lapN === LAPS - 1 && !RACE.done) { LATE.RHUD.finalLap(); LATE.RHUD.flash('#ff1f3d'); AU.sfx('finalLap'); } else AU.sfx('bank', 1000, rec);   // última vuelta: su propia campana (no se apila con la de vuelta)
            }
          }
          RACE.lap = RACE.clk; RACE.cps = 0; RACE.secMask = 0; RACE.curSec = [];
        }
      }
    }
    // aviso lateral/trasero de rivales cercanos (especialmente BRASA) y zona de rebufo delante
    if (RACE.go !== null && !RACE.done && !RACE.resc) {
      const sp = Math.hypot(S.vx, S.vz), fx = sp > 2 ? S.vx / sp : Math.sin(S.yaw), fz = sp > 2 ? S.vz / sp : Math.cos(S.yaw);
      const items = [];
      for (const r of RACE.riv.list) {
        const dx = r.x - S.x, dz = r.z - S.z, al = dx * fx + dz * fz, la = dx * fz - dz * fx;
        if (Math.abs(r.y - S.y) > 3.5) continue;
        if (al > 3 && al < 22 && Math.abs(la) < 3.4 && sp > 18 && S.grounded) {
          items.push({ d: al - 100, cls: 'draft', col: '#3ad8ff', txt: `▲ REBUFO · ${r.name} ${Math.round(al)} M` });
        } else if (al < 2 && al > -22 && Math.abs(la) < 9) {
          const side = la > 1.2 ? '◀ ' : la < -1.2 ? '▶ ' : '▼ ';
          const ram = r.def.aggr && (r.warn > 0 || Math.abs(al) < 10);
          items.push({ d: Math.abs(al) - (ram ? 50 : 0), cls: ram ? 'ram' : 'near', col: r.def.col, txt: `${side}${r.name} ${Math.max(1, Math.round(-al))} M${ram ? ' !' : ''}` });
        }
      }
      LATE.RHUD.radar(items.sort((a, b) => a.d - b.d).slice(0, 2));   // los dos que más importan: rebufo, BRASA y el más cercano
    } else LATE.RHUD.radar([]);
    // caer al vacío (por un hueco o una abertura): de vuelta a la pista
    const ty = CL[i].y;
    if (!RACE.resc && !S.grind && !S.hop && !cutHere() && (ty > 2.5 || CL[i].gap) && ((S.grounded && S.y < ty - 3) || S.y < ty - 5)) raceRescue('¡AL VACÍO!');
    LATE.RHUD.step(dt);
  }
  function finishCannons(pl) {   // podio: cañones de confeti a los dos lados de la meta
    const p = RACE.T.CL[RACE.R.startS], W = RACE.R.HWS, C = [0xff1f3d, 0xffffff, 0xf2c230, 0x3ad8ff];
    for (const s of [-1, 1]) for (let k = 0; k < (pl === 1 ? 70 : 35); k++) {
      const u = rnd(4, 13), f = rnd(-2, 12);
      spawn(C[k % 4], V(p.x - p.dz * s * W, p.y + 1.5, p.z + p.dx * s * W), V(p.dz * s * u + p.dx * f, rnd(9, 20), -p.dx * s * u + p.dz * f), rnd(1.6, 3), rnd(.18, .34), { g: 9, drag: .7, basic: true });
    }
  }

  return { raceSlow, ordinal, MEDAL, MEDAL_C, raceProg, racePlace, KP, raceStep };
}
