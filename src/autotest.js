// Drift Flip · Piloto automático (F9) y banco de pruebas sin dibujo (?autotest / ?autotest&atajos).
export function createAutotest({ RACE, WORLD_CIRCUITS, K, getS, getSimT, clearHitstop, angDiff, medalTimes, MEDAL, raceProg, raceRespawn, raceSlow, step, record, raceStep, updParts, enterRace, placeAt, cutHere }) {
  const AUTO = {
    on: false, k: -1, stuckT: 0, st: null, rows: [],
    start() { this.on = true; this.k = -1; this.stuckT = 0; this.st = { laps: [], resc: [], hits: 0, walls: 0, wallJ: 0, draft: 0, stuck: 0, t0: getSimT() }; },
    stop() { this.on = false; for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space']) K[k] = false; },
    log(msg) {
      if (!this.st) return;
      const S = getS(), i = RACE.idx >= 0 ? RACE.idx : RACE.T.near(S.x, S.z), p = RACE.T.CL[i], off = (S.x - p.x) * -p.dz + (S.z - p.z) * p.dx;
      this.st.resc.push(msg + ' ' + Math.round(p.s) + 'm' + (/[?&]autotest/.test(location.search) ? ` (lado ${off.toFixed(1)}, y ${S.y.toFixed(1)}/${p.y.toFixed(1)}${S.wall ? ' pared' : ''}${S.grounded ? '' : ' aire'})` : ''));
    },
    row(d) {
      const st = this.st, r = {
        circuito: RACE.def.name, puesto: d ? d.place : '—', total: d ? +d.total.toFixed(1) : 'SIN TERMINAR',
        oro: medalTimes(RACE.T)[0], medalla: d ? MEDAL[d.medal] || '—' : '—', vuelta: RACE.best ? +RACE.best.toFixed(1) : '—',
        vueltas: st.laps.join(' / '), margen: Math.round(raceProg() - Math.max(...RACE.riv.list.map(q => RACE.riv.prog(q)))),
        rescates: st.resc.length, golpes: st.hits, wallrides: st.walls, atascos: st.stuck, rebufos: st.draft, donde: st.resc.join(' | '),
      };
      this.rows.push(r); console.log('[AUTO]', JSON.stringify(r)); return r;
    },
    finish() { this.row(RACE.done); this.stop(); },
    drive(dt) {
      const S = getS(), rt = RACE.riv.list[1].route, n = rt.length, sp = Math.hypot(S.vx, S.vz);
      for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space']) K[k] = false;
      if (RACE.cd > 0 || RACE.done || RACE.resc) return;
      if (S.grind) { const b = S.grind.bal; K.KeyW = true; if (b > .08) K.KeyA = true; else if (b < -.08) K.KeyD = true; return; }
      let best = -1, bd = 1e18;
      const scan = (a, b) => { for (let j = a; j <= b; j++) { const i = ((j % n) + n) % n, p = rt[i], d = (p.x - S.x) ** 2 + (p.z - S.z) ** 2; if (d < bd) { bd = d; best = i; } } };
      if (this.k >= 0) scan(this.k - 10, this.k + 60);
      if (this.k < 0 || bd > 400) scan(0, n - 1);
      this.k = best;
      let t = rt[(best + Math.round(6 + sp * .35)) % n];
      const vt = rt.v[(best + Math.round(sp * .6)) % n];
      { const N = RACE.T.N, i = RACE.idx >= 0 ? RACE.idx : RACE.T.near(S.x, S.z); for (const c of RACE.R.cuts) { const d = ((c.s0 - i) % N + N) % N; if (d < 45 || d > N - 30) { t = RACE.T.pt(i + Math.round(6 + sp * .35), -Math.sign(c.off0) * 5); break; } } }
      if (S.grounded) { const err = angDiff(Math.atan2(t.x - S.x, t.z - S.z), S.yaw); if (err > .03) K.KeyA = true; else if (err < -.03) K.KeyD = true; }
      if (sp > vt + 4) K.KeyS = true; else K.KeyW = true;
      if (RACE.go !== null && sp < 4 && !S.wall) { this.stuckT += dt; if (this.stuckT > 2.5) { this.stuckT = 0; this.st.stuck++; this.log('ATASCO'); raceRespawn(false); } } else this.stuckT = 0;
    },
  };

  const ATS = {
    run: false, q: [], cur: null, cuts: [],
    tick(drive) {
      const dt = 1 / 60; clearHitstop(); if (drive) drive(dt);
      const sd = raceSlow(dt); step(sd); record(sd); raceStep(sd, dt);
      const S = getS(), rdt = RACE.slow > 0 ? dt * .3 : dt; RACE.t += rdt;
      if (RACE.cd <= 0) RACE.riv.update(rdt, { x: S.x, z: S.z, p: raceProg(), on: RACE.go !== null && !RACE.done });
      for (const f of RACE.R.anim) f(RACE.t, rdt, RACE.riv.list);
      updParts(dt);
    },
    race(id) {
      return {
        init() { enterRace(id); AUTO.start(); },
        step() {
          ATS.tick(dt => AUTO.drive(dt)); if (!AUTO.on) return true;
          const simT = getSimT(), pr = raceProg();
          if (pr > (this.best ?? -1e9) + 5) { this.best = pr; this.bt = simT; } else if (simT - (this.bt ?? simT) > 15) { AUTO.log('SIN AVANZAR'); this.bt = simT; raceRespawn(false); }
          if (simT - AUTO.st.t0 > 420) { AUTO.row(null); AUTO.stop(); return true; }
          return false;
        },
      };
    },
    cut(id, ci, vk = 1) {
      let c, t0, got = false, end = false, resc = false, fMax = 0, skip = false;
      return {
        init() {
          enterRace(id); RACE.cd = 0; RACE.go = RACE.clk || 0; c = RACE.R.cuts[ci]; skip = vk > 1 && c.bob;
          let b = 12; while (b < 40 && Math.abs(RACE.T.at(c.s0 - b - 1).k) < .008) b++;
          const p = RACE.T.pt(c.s0 - b, c.path ? Math.sign(c.off0) * 6 : c.off0);
          placeAt({ x: p.x, z: p.z, yaw: p.h, y: p.y + .6 });
          const S = getS(); S.boost = 0; S.boostL = 0; RACE.draft = 0; S.vx = p.dx * 34 * vk; S.vz = p.dz * 34 * vk; t0 = getSimT();
        },
        step() {
          if (skip) { const r = { circuito: RACE.def.name, atajo: c.name || c.id, tipo: c.kind, entrada: Math.round(34 * vk), omitido: 'cestas que se mueven: a turbo se vuela por encima (a propósito)' }; ATS.cuts.push(r); console.log('[AUTO-ATAJO]', JSON.stringify(r)); return true; }
          ATS.tick(() => {
            const S = getS();
            for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD']) K[k] = false; K.KeyW = true;
            if (S.grind) { const b = S.grind.bal; if (b > .08) K.KeyA = true; else if (b < -.08) K.KeyD = true; return; }
            if (!S.grounded || S.wall || S.hop) return;
            let q;
            if (c.path) {
              const L = c.path, ch = cutHere(), sp = Math.hypot(S.vx, S.vz), i = ch && ch.c === c ? ch.i : 0, p = L[Math.min(L.length - 1, i + Math.round(5 + sp * .3))];
              q = { x: p.x + p.dz * c.aim, z: p.z - p.dx * c.aim };
            } else if (!got) q = RACE.T.pt(c.s0 + 6, c.off0);
            if (q) { const err = angDiff(Math.atan2(q.x - S.x, q.z - S.z), S.yaw); if (err > .02) K.KeyA = true; else if (err < -.02) K.KeyD = true; }
          });
          const S = getS();
          if (c.path) {
            const ch = cutHere(); if (ch && ch.c === c && ch.f > .04) { got = true; fMax = Math.max(fMax, ch.f); }
            const tp = RACE.T.CL[RACE.T.near(S.x, S.z)]; if (got && fMax > .9 && Math.hypot(S.x - tp.x, S.z - tp.z) < RACE.R.HWS && S.grounded) end = true;
          } else {
            const ref = S.grind && S.grind.r.cutRef;
            if (ref && ref.c === c) { got = true; fMax = Math.max(fMax, (ref.off + S.grind.t) / c.len); const last = c.rails.at(-1).r; if (S.grind.r === last && S.grind.t > last.len - 4) end = true; }
          }
          if (RACE.resc) resc = true;
          if (end || resc || getSimT() - t0 > 40) {
            const r = { circuito: RACE.def.name, atajo: c.name || c.id, tipo: c.kind, entrada: Math.round(34 * vk), largo: Math.round(c.len), engancha: got, llega: end, recorrido: Math.round(fMax * 100) + '%', rescate: resc, s: +(getSimT() - t0).toFixed(1), donde: resc ? AUTO.lastResc || '' : '' };
            ATS.cuts.push(r); console.log('[AUTO-ATAJO]', JSON.stringify(r)); return true;
          }
          return false;
        },
      };
    },
    begin() {
      const only = (location.search.match(/autotest=([\w,]+)/) || [])[1]?.split(',');
      const cutsOnly = /[?&]atajos/.test(location.search);
      for (const c of WORLD_CIRCUITS) { if (only && !only.includes(c.id)) continue; if (!cutsOnly) this.q.push(this.race(c.id)); this.q.push(this.cut(c.id, 0)); this.q.push(this.cut(c.id, 0, 1.3)); }
      this.run = true;
    },
    frame() {
      const t0 = performance.now();
      while (performance.now() - t0 < 45) {
        if (!this.cur) { this.cur = this.q.shift(); if (!this.cur) { this.run = false; window.__autotest = { done: true, races: AUTO.rows, cuts: this.cuts }; console.table(AUTO.rows); console.table(this.cuts); return; } this.cur.init(); }
        if (this.cur.step()) this.cur = null;
      }
    },
  };

  return { AUTO, ATS };
}
