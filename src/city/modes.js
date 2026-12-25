// Drift Flip · Interfaz uniforme WorldMode (ciudad —con el nudo y el aeropuerto al norte—, circuitos y futuros mapas).
// Centraliza las diferencias por modo en un único contrato en lugar de repartir condicionales RACE.on por todo el motor.
import { LINK_Z0 as NORTH } from './city-grid.js';
import { WORLD } from '../game/constants.js';
import { smooth, clamp } from '../core/math.js';

export function createModes({ CITY, AIR, RACE, SOUTH_LIMIT, districtOf, areaOf, TRAFFIC, loco, LOC, BOSS, CRANE, BENDS, EX, railNear, RING, drawMini, drawRaceMini, RIV, RETO }) {
  let signs = null, over = null;
  const registry = {
    ciudad: {
      id: 'ciudad',
      isRace: false,
      hasDistricts: true,
      hasBreakables: true,
      hasCones: true,
      hasLetters: true,
      hasPops: true,
      get spawn() { return CITY.spawn; },
      get brk() { return CITY.brk; },
      stat(z) { return z < NORTH ? CITY.stat : AIR.A.stat; },
      get signs() { return signs ||= [...EX.signs, ...AIR.signs]; },
      zMin(S) { return S.grounded && S.y < .5 ? -SOUTH_LIMIT : -470; },
      districtAt(x, z) { return areaOf(x, z); },
      waterAt(x, z) { return LOC.water(x, z); },
      drawMini() { drawMini(); },
      snapWorld() {
        const a = [BOSS.x, BOSS.z, BOSS.yaw, BOSS.ph, CRANE ? CRANE.th : 0];
        AIR.J.snap(a); AIR.T.snap(a); AIR.Q.snap(a); AIR.V.snap(a); AIR.C.snap(a); AIR.Y.snap(a); AIR.B.snap(a); AIR.O.snap(a); AIR.H.snap(a); AIR.E.snap(a); AIR.X.snap(a);
        for (const B of BENDS) a.push(B.e);
        for (const p of EX.pops) a.push(p.k);
        for (const c of TRAFFIC.cars) a.push(c.g.position.x, c.g.position.z, c.g.rotation.y);
        LOC.snap(a); a.riv = RIV().snap(); a.ret = RETO().snap();   // rivales (src/rivals/rivals.js)
        return a;
      },
      applyWorld(w) {
        if (!w || w.race) return;
        BOSS.g.position.set(w[0], 0, w[1]); BOSS.g.rotation.y = w[2];
        for (const L of BOSS.legs) L.lg.rotation.x = Math.sin(w[3] + L.off) * .4;
        if (CRANE) CRANE.head.rotation.y = w[4];
        let i = AIR.X.show(w, AIR.E.show(w, AIR.H.show(w, AIR.O.show(w, AIR.B.show(w, AIR.Y.show(w, AIR.C.show(w, AIR.V.show(w, AIR.Q.show(w, AIR.T.show(w, AIR.J.show(w, 5)))))))))));
        for (const B of BENDS) B.set(smooth(w[i++]));
        for (const p of EX.pops) p.g.scale.y = w[i++];
        for (const c of TRAFFIC.cars) { c.g.position.set(w[i], 0, w[i + 1]); c.g.rotation.y = w[i + 2]; i += 3; }
        LOC.show(w, i); RIV().replay(w.riv); RETO().replay(w.ret);
      },
      updateWorld(dt, S, live) {
        TRAFFIC.update(dt, S);
        loco(dt, live);
        AIR.J.update(dt, live); AIR.T.update(dt, live); AIR.Q.update(dt, live); AIR.V.update(dt, live); AIR.C.update(dt, live); AIR.Y.update(dt, live); AIR.B.update(dt, live); AIR.O.update(dt); AIR.H.update(dt, live); AIR.E.update(dt); AIR.X.update(dt, live);
      },
      audioEnv(L, S, magPos) {
        let ringPos = null;
        const rn = railNear(RING, L.x, L.z);
        if (rn && rn.d < 140) ringPos = { x: rn.x, y: rn.h, z: rn.z };
        if (L.z > NORTH) {   // el nudo y el aeropuerto tienen su propio paisaje sonoro (audio.js: AMB_MAP 'air:…')
          const gv = railNear(AIR.H.ring, L.x, L.z);
          return { dist: 'centro', ambId: 'air:' + areaOf(L.x, L.z), sea: 0, ring: !!S.grind?.r.vuelta, ringPos: gv && gv.d < 140 ? { x: gv.x, y: gv.h, z: gv.z } : null, traffic: [...RIV().near(L), ...AIR.T.near(L), ...AIR.V.near(L), ...AIR.C.near(L), ...AIR.B.near(L)], jet: AIR.O.jet(L, [...AIR.C.planes.map(c => c.o), ...AIR.X.jets()]), crane: null, boss: null };
        }
        return {
          dist: districtOf(L.x, L.z),
          sea: clamp((-SOUTH_LIMIT + 60 - L.z) / 60, 0, 1),
          ring: !!(S.grind && S.grind.r.sky),
          ringPos,
          traffic: [...TRAFFIC.cars.map((t, id) => ({ id, x: t.g.position.x, z: t.g.position.z, v: t.v, tow: !!t.surf })), ...RIV().near(L)],
          crane: CRANE && (() => { const [x, y, z] = magPos(CRANE.th); return { x, y, z, ready: CRANE.cd <= 0, swing: S.mag ? 1 : 0 }; })(),
          apex: LOC.apexAudio?.() || null,
          boss: { x: BOSS.x, z: BOSS.z },
        };
      },
    },
    race: {
      id: 'race',
      isRace: true,
      hasDistricts: false,
      hasBreakables: false,
      hasCones: false,
      hasLetters: false,
      hasPops: false,
      get spawn() { return RACE.R.spawn; },
      get brk() { return CITY.brk; },
      get signs() { return []; },
      zMin() { return -WORLD; },
      districtAt() { return 'centro'; },
      waterAt(x, z) { return RACE.T.water(x, z); },
      drawMini() { drawRaceMini(); },
      snapWorld() {
        const a = [];
        for (const r of RACE.riv.list) {
          const c = r.C.car, t = r.C.tilt;
          a.push(c.position.x, c.position.y, c.position.z, c.rotation.y, t.rotation.x, t.rotation.y, t.rotation.z, r.sh.position.x, r.sh.position.y, r.sh.position.z);
        }
        a.race = true; a.lp = RACE.R?.leapCtl?.snap() || null;   // salto de fe: el personaje (src/race/leap.js)
        return a;
      },
      applyWorld(w) {
        if (!w || !w.race) return;
        RACE.riv.list.forEach((r, i) => {
          const o = i * 10;
          r.C.car.position.set(w[o], w[o + 1], w[o + 2]);
          r.C.car.rotation.y = w[o + 3];
          r.C.tilt.rotation.set(w[o + 4], w[o + 5], w[o + 6]);
          r.sh.position.set(w[o + 7], w[o + 8], w[o + 9]);
        });
        if (w.lp) RACE.R?.leapCtl?.show(w.lp);
      },
      updateWorld() {},   // los rivales y animaciones del circuito se actualizan en el bloque de carrera con rdt
      audioEnv() {
        return {
          dist: 'centro', ambId: 'race:' + RACE.id, sea: 0, ring: false, ringPos: null,   // paisaje sonoro propio de cada circuito (audio.js: AMB_MAP)
          traffic: RACE.riv.list.map((r, id) => ({ id, x: r.x, y: r.y, z: r.z, v: r.v, tow: false })),
          crane: null, boss: null,
        };
      },
    },
    // el yermo de la primera partida (src/start/inicio.js): cemento sin fin, sin bordes, sin nada del mapa
    yermo: {
      id: 'yermo', open: true, isRace: false, hasDistricts: false, hasBreakables: false, hasCones: false, hasLetters: false, hasPops: false,
      get spawn() { return CITY.spawn; }, get brk() { return CITY.brk; }, signs: [],
      zMin() { return -Infinity; }, districtAt() { return 'centro'; }, waterAt() { return false; },
      drawMini() {}, updateWorld() {}, applyWorld() {}, snapWorld() { const a = []; a.race = true; return a; },
      audioEnv() { return { dist: 'centro', ambId: 'yermo', sea: 0, ring: false, ringPos: null, traffic: [], crane: null, boss: null }; },
    },
  };

  return {
    register(id, mode) { registry[id] = mode; },
    get(id) { return registry[id]; },
    active() { return over || (RACE.on ? registry.race : registry.ciudad); },
    get over() { return over; }, set over(id) { over = id ? registry[id] : null; },   // un sitio de paso que manda sobre los demás (el yermo de la primera partida)
  };
}
