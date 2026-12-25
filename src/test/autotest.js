// Drift Flip · Piloto automático (F9) y banco de pruebas sin dibujo (?autotest / ?autotest&atajos).
import { angDiff } from '../core/math.js';
export function createAutotest({ RACE, WORLD_CIRCUITS, K, getS, getSimT, clearHitstop, medalTimes, MEDAL, raceProg, raceRespawn, raceSlow, step, record, raceStep, updParts, enterRace, placeAt, cutHere }) {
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
        rescates: st.resc.length, golpes: st.hits, wallrides: st.walls, atascos: st.stuck, rebufos: st.draft, saltos: (RACE.R.leaps || []).map(l => (l.stats?.hit || 0) + ' aciertos, ' + (l.stats?.miss || 0) + ' fallos').join(' · '), donde: st.resc.join(' | '),
      };
      this.rows.push(r); console.log('[AUTO]', JSON.stringify(r)); return r;
    },
    finish() { this.row(RACE.done); this.stop(); },
    cruise(dt) { this.drive(dt, true); },   // tras la meta: sigue dando la vuelta por el jugador (src/race/race-cam.js lo filma)
    drive(dt, end = false) {
      const S = getS(), rt = RACE.riv.list[1].route, n = rt.length, sp = Math.hypot(S.vx, S.vz);
      for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space']) K[k] = false;
      if (RACE.cd > 0 || (RACE.done && !end) || RACE.resc) return;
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
      if (RACE.go !== null && sp < 4 && !S.wall) { this.stuckT += dt; if (this.stuckT > 2.5) { this.stuckT = 0; if (!end) { this.st.stuck++; this.log('ATASCO'); } raceRespawn(false); } } else this.stuckT = 0;
    },
  };

  const ATS = {
    run: false, q: [], cur: null, cuts: [], leaps: [],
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
          enterRace(id); RACE.cd = 0; RACE.go = RACE.clk || 0; c = RACE.R.cuts[ci]; if (!c) return; skip = vk > 1 && c.bob;
          let b = 12; while (b < 40 && Math.abs(RACE.T.at(c.s0 - b - 1).k) < .008) b++;
          const p = RACE.T.pt(c.s0 - b, c.path ? Math.sign(c.off0) * 6 : c.off0);
          placeAt({ x: p.x, z: p.z, yaw: p.h, y: p.y + .6 });
          const S = getS(); S.boost = 0; S.boostL = 0; RACE.draft = 0; S.vx = p.dx * 34 * vk; S.vz = p.dz * 34 * vk; t0 = getSimT();
        },
        step() {
          if (!c) return true;   // este circuito tiene salto de fe (ATS.leap)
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
    // salto de fe (src/race/leap.js): 'pista' sin saltar, 'acierta' a la velocidad del cartel, 'falla' 8 m/s más rápido.
    // s: tiempo hasta 20 m después de s1 (pista y acierto); sCae: hasta 10 m después de donde cae el que falla (pista y fallo)
    leap(id, li, mode) {
      let lp, t0, took = false, res = null, resc = false, v = 0, tL = null;
      const keys = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space'];
      return {
        init() {
          enterRace(id); RACE.cd = 0; RACE.go = RACE.clk || 0; lp = RACE.R.leaps[li]; if (!lp) return;
          const S = getS(), d = lp.lip, back = lp.rL + 14; let x, z, yaw;
          // pista: por el centro; si no, en la línea de la rampa a 14 m de su pie (aún en la pista, frente a la abertura del bastión)
          if (mode === 'pista') { const p = RACE.T.pt(lp.sR - 20, 0); x = p.x; z = p.z; yaw = p.h; } else { x = d.x - d.dx * back; z = d.z - d.dz * back; yaw = d.yaw; }
          placeAt({ x, z, yaw, y: RACE.T.CL[RACE.T.near(x, z)].y + .6 });
          v = mode === 'falla' ? lp.v + 8 : lp.v; S.boost = 0; S.boostL = 0; RACE.draft = 0; S.vx = Math.sin(yaw) * v; S.vz = Math.cos(yaw) * v; t0 = getSimT(); AUTO.start();
        },
        step() {
          if (!lp) return true;
          const S = getS(), dl0 = lp.lip;
          ATS.tick(dt => {
            if (mode === 'pista' || took || S.leap) { AUTO.drive(dt); return; }
            for (const k of keys) K[k] = false;
            const sp = Math.hypot(S.vx, S.vz); if (sp < v - .3) K.KeyW = true; else if (sp > v + .8) K.KeyS = true;
            const d = dl0, ax = d.x + d.dx * 60, az = d.z + d.dz * 60;   // mira lejos, en la línea de la rampa: de cerca daba bandazos
            if (S.grounded) { const err = angDiff(Math.atan2(ax - S.x, az - S.z), S.yaw); if (err > .01) K.KeyA = true; else if (err < -.01) K.KeyD = true; }
          });
          if (S.leap) { took = true; if (S.leap.ph === 'carry') res = 'acierto'; else if (S.leap.ph === 'miss') res = 'fallo'; }
          if (RACE.resc) resc = true;
          const N = RACE.T.N, d = ((RACE.idx - (lp.s1 + 20)) % N + N) % N, t = getSimT() - t0, dl = ((RACE.idx - (lp.sR + lp.land + 10)) % N + N) % N;
          if (tL == null && !S.leap && dl < 100) tL = t;   // 10 m después de donde cae el que falla
          if ((!S.leap && (d < 200 || (mode === 'falla' && tL != null))) || t > 30) {
            AUTO.stop();
            const r = { circuito: RACE.def.name, salto: lp.name, prueba: mode, entrada: Math.round(v * 3.6) + ' km/h', resultado: mode === 'pista' ? (took ? 'saltó sin querer' : 'pista') : res || 'no saltó', s: mode === 'falla' ? null : +t.toFixed(2), sCae: tL == null ? null : +tL.toFixed(2), rescate: resc || AUTO.st.resc.length > 0, llega: d < 200, donde: AUTO.st.resc.join(' | ') + (resc ? ' ' + (AUTO.lastResc || '') : '') };
            ATS.leaps.push(r); console.log('[AUTO-SALTO]', JSON.stringify(r)); return true;
          }
          return false;
        },
      };
    },
    begin() {
      const only = (location.search.match(/autotest=([\w,]+)/) || [])[1]?.split(',');
      const cutsOnly = /[?&]atajos/.test(location.search);
      for (const c of WORLD_CIRCUITS) { if (only && !only.includes(c.id)) continue; if (!cutsOnly) this.q.push(this.race(c.id)); this.q.push(this.cut(c.id, 0)); this.q.push(this.cut(c.id, 0, 1.3)); for (const m of ['pista', 'acierta', 'falla']) this.q.push(this.leap(c.id, 0, m)); }
      this.run = true;
    },
    frame() {
      const t0 = performance.now();
      while (performance.now() - t0 < 45) {
        if (!this.cur) { this.cur = this.q.shift(); if (!this.cur) { this.run = false; window.__autotest = { done: true, races: AUTO.rows, cuts: this.cuts, leaps: this.leaps }; console.table(AUTO.rows); console.table(this.cuts); console.table(this.leaps); return; } this.cur.init(); }
        if (this.cur.step()) this.cur = null;
      }
    },
  };

  return { AUTO, ATS };
}
