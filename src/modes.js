// Drift Flip · Interfaz uniforme WorldMode (ciudad, aeropuerto, circuitos y futuros mapas).
// Centraliza las diferencias por modo en un único contrato en lugar de repartir condicionales RACE.on / AIR.on por todo el motor.
export function createModes({ CITY, AIR, RACE, WORLD, SOUTH_LIMIT, districtOf, TRAFFIC, loco, LOC, BOSS, CRANE, BENDS, EX, smooth, railNear, RING, clamp, drawMini, drawRaceMini }) {
  const registry = {
    ciudad: {
      id: 'ciudad',
      isRace: false,
      isAirport: false,
      hasDistricts: true,
      hasBreakables: true,
      hasCones: true,
      hasLetters: true,
      hasPops: true,
      get spawn() { return CITY.spawn; },
      get brk() { return CITY.brk; },
      get stat() { return CITY.stat; },
      get signs() { return EX.signs; },
      zMin(S) { return S.grounded && S.y < .5 ? -SOUTH_LIMIT : -470; },
      districtAt(x, z) { return districtOf(x, z); },
      waterAt(x, z) { return LOC.water(x, z); },
      drawMini() { drawMini(); },
      snapWorld() {
        const a = [BOSS.x, BOSS.z, BOSS.yaw, BOSS.ph, CRANE ? CRANE.th : 0];
        for (const B of BENDS) a.push(B.e);
        for (const p of EX.pops) a.push(p.k);
        for (const c of TRAFFIC.cars) a.push(c.g.position.x, c.g.position.z, c.g.rotation.y);
        LOC.snap(a);
        return a;
      },
      applyWorld(w) {
        if (!w || w.race || w.air) return;
        BOSS.g.position.set(w[0], 0, w[1]); BOSS.g.rotation.y = w[2];
        for (const L of BOSS.legs) L.lg.rotation.x = Math.sin(w[3] + L.off) * .4;
        if (CRANE) CRANE.head.rotation.y = w[4];
        let i = 5;
        for (const B of BENDS) B.set(smooth(w[i++]));
        for (const p of EX.pops) p.g.scale.y = w[i++];
        for (const c of TRAFFIC.cars) { c.g.position.set(w[i], 0, w[i + 1]); c.g.rotation.y = w[i + 2]; i += 3; }
        LOC.show(w, i);
      },
      updateWorld(dt, S, live) {
        TRAFFIC.update(dt, S);
        loco(dt, live);
      },
      audioEnv(L, S, magPos) {
        let ringPos = null;
        const rn = railNear(RING, L.x, L.z);
        if (rn && rn.d < 140) ringPos = { x: rn.x, y: rn.h, z: rn.z };
        return {
          dist: districtOf(L.x, L.z),
          sea: clamp((-SOUTH_LIMIT + 60 - L.z) / 60, 0, 1),
          ring: !!(S.grind && S.grind.r.sky),
          ringPos,
          traffic: TRAFFIC.cars.map((t, id) => ({ id, x: t.g.position.x, z: t.g.position.z, v: t.v, tow: !!t.surf })),
          crane: CRANE && (() => { const [x, y, z] = magPos(CRANE.th); return { x, y, z, ready: CRANE.cd <= 0, swing: S.mag ? 1 : 0 }; })(),
          apex: LOC.apexAudio?.() || null,
          boss: { x: BOSS.x, z: BOSS.z },
        };
      },
    },
    aeropuerto: {
      id: 'aeropuerto',
      isRace: false,
      isAirport: true,
      hasDistricts: true,
      hasBreakables: true,
      hasCones: true,
      hasLetters: false,
      hasPops: false,
      get spawn() { return AIR.A.spawn; },
      get brk() { return AIR.A.brk; },
      get stat() { return AIR.A && AIR.A.stat; },
      get signs() { return AIR.signs; },
      zMin() { return -466; },
      districtAt(x, z) { return AIR.mod.airDistrictOf(x, z); },
      waterAt() { return false; },
      drawMini() { drawMini(); },
      snapWorld() { const a = []; AIR.J.snap(a); a.air = true; return a; },
      applyWorld(w) { if (w && w.air && AIR.J) AIR.J.show(w, 0); },
      updateWorld(dt, _S, live) { AIR.J.update(dt, live); },
      audioEnv(L) {   // paisaje sonoro por zona del aeropuerto (audio.js: AMB_MAP 'air:…')
        return { dist: 'centro', ambId: 'air:' + AIR.mod.airDistrictOf(L.x, L.z), sea: 0, ring: false, ringPos: null, traffic: [], crane: null, boss: null };
      },
    },
    race: {
      id: 'race',
      isRace: true,
      isAirport: false,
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
        a.race = true; a.lp = RACE.R?.leapCtl?.snap() || null;   // salto de fe: el personaje (src/leap.js)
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
  };

  return {
    register(id, mode) { registry[id] = mode; },
    get(id) { return registry[id]; },
    active() { return RACE.on ? registry.race : AIR.on ? registry.aeropuerto : registry.ciudad; },
  };
}
