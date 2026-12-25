// Drift Flip · Reto del día (DISENO.md §21): un recorrido de los de los rivales, el mismo para todos, que cambia a medianoche. El fantasma espera
// en la salida; al atravesarlo empieza, sin menú ni cuenta atrás. Si le ganas, check y racha, y a partir de ahí corres contra tu mejor vuelta.
import * as THREE from 'three';
import { icon, drawIcon } from '../hud/icons.js';
import { rig } from '../core/rig.js';
import { TAU } from '../core/math.js';
import { t as tr } from '../i18n.js';
import { label } from './course-fx.js';

const KEY = 'driftflip.reto', KEYF = 'driftflip.amigo', GATE = 24, FAR = 135, FAR_T = 2.5, HZ = 10, NEAR = 260;
// [zona, pieza de salida, pasos, segundos del fantasma]. Los segundos salen de ?autotest=duelos&zona=reto: lo que tarda el piloto automático a 24 m/s, algo más holgado.
// El orden es el del calendario: dos días seguidos nunca caen en la misma zona. En el centro se esquivan los tramos con rampa a la barra infinita: te sacan del recorrido. La salida nunca va donde espera un rival (T.hold: en el parque, que es corto, se sale 14 m antes) ni pegada a una pared. Cambiarlo cambia el reto de hoy a todo el mundo.
export const COURSES = [
  ['parque', 0, 5, 17.5], ['terminal', 0, 8, 32.5], ['centro', 3, 8, 33.5], ['mercado', 0, 9, 28], ['puerto', 0, 9, 38], ['carga', 0, 8, 24], ['nudo', 1, 5, 19],
  ['centro', 10, 8, 32], ['hoteles', 0, 9, 28], ['poligono', 0, 8, 33], ['hangares', 0, 8, 28.5], ['centro', 22, 6, 24], ['llegadas', 1, 4, 12.5], ['pistas', 0, 9, 39],
];
export const dayNow = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
export const dayDate = d => new Date(d * 864e5).getUTCDate();   // número del día en el mes, para el icono

// el icono: un fantasma con el número del día dentro, o un visto si ya está hecho
export const ghostSvg = (n, done, cls = 'gh') => done ? icon('ghost-done', cls + ' ok') : icon('ghost', cls, n);
export function drawGhost(x, cx, cy, s, n, done) {   // lo mismo en un canvas; s: ancho en píxeles
  drawIcon(x, done ? 'ghost-done' : 'ghost', cx, cy, s * 1.3); if (done || s <= 14) return;
  x.save(); x.fillStyle = '#111'; x.font = `${s * .4}px 'Dela Gothic One', sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, cx, cy + s * .02); x.restore();
}

// D: { group, makeCar, part, riv, spawn, V, angDiff, placeAt, sfx, pop, healRails, score(n), meter, stats, guide(p | null), groundH, cfg(), tilt(), name(z), btn, ready(on): hay (o no) una vuelta recién hecha para compartir }
export function createReto(D) {
  const { place, lean, hud, hudSet, card } = D.riv.kit, clamp = THREE.MathUtils.clamp;
  const M = (() => { try { const o = JSON.parse(localStorage.getItem(KEY)); return o && typeof o === 'object' ? o : {}; } catch { return {}; } })();   // { d, best, sp, g, cfg: lo de hoy · last, racha, max, n, hist: la racha · visto }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(M)); } catch { delete M.g; try { localStorage.setItem(KEY, JSON.stringify(M)); } catch {} } };   // sin sitio: al menos la marca y la racha
  const ID = { z: 'reto', def: { id: 'reto', name: 'RETO DEL DÍA' } }, SHORT = { z: 'reto', def: { id: 'reto', name: 'RETO' } };
  let seen = null, shift = 0, day = -1, C = null, run = null, tick = 0, again = 0, armed = true, told = false, drove = 0;
  let DC = null, X = null;   // DC: el recorrido de hoy · X: reto de un amigo que se está corriendo (C es el suyo mientras dure)
  let F = (() => { try { const o = JSON.parse(localStorage.getItem(KEYF)); return o && COURSES[o.i] && Array.isArray(o.g) && o.sp?.length === COURSES[o.i][2] ? o : null; } catch { return null; } })();   // el último que te han mandado: { i, t, sp, g, name, cfg, won, my: { t, sp, g, cfg } }
  const FX = D.fx;   // muro, puertas y flecha (src/rivals/course-fx.js)
  const saveF = () => { try { if (F) localStorage.setItem(KEYF, JSON.stringify(F)); else localStorage.removeItem(KEYF); } catch {} };
  let FC = null; const use = f => { if (f && FC?.i !== f.i) FC = course(f.i); X = f; C = f ? FC : DC; armed = false; drop(); };

  // ---------- recorrido de hoy ----------
  function course(i) {
    const [z, k0, n, goal] = COURSES[i], T = D.riv.list.find(r => r.z === z).T, m = T.ps.length, gates = [], ss = [];
    let a = T.s.findIndex(s => s > T.mid[k0]) - 1; const back = T.s.findIndex(s => s > T.mid[k0] - 14); while (a > 0 && !T.flat(a) && a > back) a--;
    if (!T.flat(a)) { a = 0; for (let k = 0; k < T.P.length && T.s[k] <= T.mid[k0]; k++) if (T.flat(k)) a = k; }   // la salida, siempre en el suelo
    const pegado = !T.closed && Math.abs(T.hold - T.s[a]) < 12; if (pegado) a = 0;   // ahí espera el jefe del barrio: se sale desde el principio del recorrido, y él se aparta mientras dura (src/rivals/rivals.js)
    const s0 = T.s[a]; for (let j = 1; j <= n; j++) { const k = (k0 + j) % m; let s = T.mid[k]; while (T.closed && s <= (ss.at(-1) ?? s0 + 5)) s += T.L; gates.push(T.gate[k]); ss.push(s); }
    const c = { i, z, T, n, gates, ss, s0, goal, pegado, len: ss.at(-1) - s0 };
    // ritmo del fantasma: se busca el tope de velocidad con el que clava su tiempo, frenando en las curvas como un rival
    const sim = cap => { const g = { T, s: s0, off: 0, v: 14 }, out = [s0]; for (let f = 1; f < 60 * 200; f++) { const lim = place(g); g.v += clamp(Math.min(lim, cap) - g.v, -24 / 60, 13 / 60); g.s += g.v / 60; if (f % 6 === 0) out.push(g.s); if (g.s >= ss.at(-1)) { out.push(g.s); return { out, t: f / 60 }; } } return { out, t: 200 }; };
    let lo = 8, hi = 60; for (let k = 0; k < 12; k++) { const mid = (lo + hi) / 2; if (sim(mid).t > goal) lo = mid; else hi = mid; }
    const S = sim(hi); c.path = S.out; c.sp = ss.map(s => { const k = S.out.findIndex(q => q >= s); return k < 1 ? S.t : Math.min(S.t, (k - 1 + (s - S.out[k - 1]) / (S.out[k] - S.out[k - 1] || 1)) / HZ); }); c.sp[n - 1] = c.t = S.t;
    const o = { T, s: s0, off: 0, v: 0 }; place(o); c.x = o.x; c.y = o.y; c.zz = o.z_; c.h = o.h; return c;
  }
  function sync() {   // cambio de día: recorrido nuevo (nunca a mitad de una carrera)
    const d = dayNow() + shift; if (d === day) return; day = d; DC = course(((d % COURSES.length) + COURSES.length) % COURSES.length); if (!X) C = DC;
    if (M.d !== d) { M.d = d; delete M.best; delete M.g; delete M.sp; delete M.cfg; } drop();
  }
  const done = () => M.last === day, streak = () => M.last >= day - 1 ? M.racha || 0 : 0;
  const own = () => M.g && M.best < DC.t ? { t: M.best, sp: M.sp, g: M.g, cfg: M.cfg } : null, rival = () => X || own();   // contra quién se corre: el amigo, tu mejor vuelta o (null) el fantasma del día
  const mine = () => !!rival(), goal = () => rival()?.t ?? C.t, splits = () => rival()?.sp ?? C.sp;

  // ---------- el fantasma: contorno blanco y cuerpo translúcido ----------
  let G = null;   // { C, meshes, own, pose }
  const fill = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, vertexColors: true, transparent: true, opacity: .42, depthWrite: false }), flat = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: .42, depthWrite: false }), line = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide, transparent: true, opacity: .8, depthWrite: false });
  function body() {
    const r = rival(), of = r ? (X ? 'x' : '') + r.t : ''; if (G && G.of === of) return; drop();
    const c = D.makeCar(D.part, { persist: false, cfg: r?.cfg || {} }); c.car.userData.dyn = c.car.userData.noMini = true; D.group.add(c.car); const ms = rig([c.car]);
    for (const m of ms) { m.material = m.material.side === THREE.BackSide ? line : m.geometry.attributes.color ? fill : flat; m.renderOrder = 4; m.castShadow = false; }
    c.car.traverse(o => { if (o.isSprite) o.visible = false; }); c.car.visible = false; G = { c, ms, of, p: null, q: null };
  }
  function drop() { if (!G) return; G.c.car.removeFromParent(); for (const m of G.ms) m.geometry.dispose(); G = null; }
  const beamM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .25, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.200, 2.200, 90, 10, 1, true), beamM); beam.visible = false; beam.userData.dyn = beam.userData.noMini = true; D.group.add(beam);
  // la primera vez que se pasa cerca (y hasta que se corre un reto), el haz es un holograma azul que late, con anillos y un cartel que dice qué hacer. Nunca con otra llamada puesta
  const ringM = beamM.clone(), hoops = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, .3, 28, 1, true), ringM); m.visible = false; m.renderOrder = 12; m.userData.dyn = m.userData.noMini = true; D.group.add(m); return m; }), lab = label(D.group, 560, 150, .062); ringM.color.setHex(0x35d8ff); ringM.opacity = .8;
  function call(on, d) {
    lab.s.visible = on; for (const m of hoops) m.visible = on; if (!on) return; const q = performance.now() / 1000;
    beamM.color.setHex(0x35d8ff); beamM.opacity = .42 + .16 * Math.sin(q * 5.7);
    hoops.forEach((m, i) => { const k = (q * .6 + i / 3) % 1; m.position.set(C.x, C.y + k * 6, C.zz); m.scale.set(1 - k * .55, 1 - k * .7, 1 - k * .55); });
    lab.s.position.set(C.x, C.y + 3 + d * .02, C.zz);
    lab.draw('c', (x, w, h) => { const s = tr('ATRAVIÉSAME'); x.font = "56px 'Dela Gothic One', sans-serif"; const tw = Math.min(w - 40, x.measureText(s).width + 56), a = (w - tw) / 2, c = w / 2; x.lineJoin = 'round'; x.beginPath(); x.moveTo(a + 12, 10); x.lineTo(a + tw, 10); x.lineTo(a + tw - 12, 104); x.lineTo(c + 24, 104); x.lineTo(c, 138); x.lineTo(c - 24, 104); x.lineTo(a, 104); x.closePath(); x.lineWidth = 12; x.strokeStyle = '#35d8ff'; x.stroke(); x.fillStyle = '#111'; x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, c, 60, tw - 30); });
  }
  const free = () => { const c = document.body.classList; return !M.n && !X && D.riv.won.n && !D.riv.busy && !c.contains('gcall') && !c.contains('mcall'); };
  const w = { T: null, s: 0, off: 0, v: 0, yaw: 0, pitch: 0, roll: 0, st: 0 };   // el fantasma del día, sobre su recorrido
  function ghostAt(t) {   // [x, y, z, giro, inclinaciones…] en el segundo t
    const r = rival(); if (r) {
      const g = r.g, n = g.length / 7 - 1, u = clamp(t * HZ, 0, n), i = Math.min(n - 1, Math.floor(u)), f = u - i, at = k => g[i * 7 + k], nx = k => g[(i + 1) * 7 + k], L = k => (at(k) + (nx(k) - at(k)) * f) / 100, A = k => at(k) / 1000 + D.angDiff(nx(k) / 1000, at(k) / 1000) * f;
      return [L(0), L(1), L(2), A(3), A(4), A(5), A(6)];
    }
    const u = clamp(t * HZ, 0, C.path.length - 1), i = Math.min(C.path.length - 2, Math.floor(u)); w.T = C.T; w.s = C.path[i] + (C.path[i + 1] - C.path[i]) * (u - i); place(w);
    if (!w.ok) { w.ok = true; w.yaw = w.h; w.pitch = 0; } lean(w, 1 / 60, w.h, w.slope); return [w.x, w.y, w.z_, w.yaw, w.pitch, 0, 0];
  }

  // ---------- carrera ----------
  function begin(S, line) {   // line: desde la salida exacta (REPETIR); si no, atravesando al fantasma
    if (line) { D.placeAt({ x: C.x, y: C.y + .1, z: C.zz, yaw: C.h }); S.vx = Math.sin(C.h) * 15; S.vz = Math.cos(C.h) * 15; } D.riv.cancel(); body();
    run = { t: 0, n: 0, g: 0, far: 0, me: 0, spin: line ? 0 : .75, sp: [], rec: [], dl: '', dlT: 0 }; w.ok = false; again = 0; D.ready(false); M.n = (M.n || 0) + 1; save(); D.healRails(); FX.open({ T: C.T, gates: C.gates, ss: C.ss, s0: C.s0, color: D.color(C.z), x: S.x, z: S.z }); D.meter.once(X ? 'amigo-empieza' : 'reto-empieza'); D.meter.track('challenge_started', kind());
    D.sfx('turboReady', 1); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; D.spawn(i % 3 ? 0xffffff : 0xbfe6ff, D.V(C.x, C.y + .8, C.zz), D.V(Math.cos(a) * 9, 3 + Math.random() * 5, Math.sin(a) * 9), .6, .18, { g: 14, basic: true }); }
    card(tag(), X ? 'GANA A ' + who() + ' HASTA LA BANDERA' : mine() ? 'CORRES CONTRA TU MEJOR VUELTA' : 'GANA AL FANTASMA HASTA LA BANDERA', 'in'); hud(true, X ? { z: 'reto', def: { id: 'reto', name: who() } } : SHORT); D.btn.hidden = false;
    if (!line) { D.film?.({ T: C.T, ss: C.ss, s0: C.s0, h: C.h, color: '#ffffff', id: 'reto', name: X ? who() : 'EL FANTASMA', say: 'GÁNALE HASTA LA BANDERA', top: X ? 'RETO DE UN AMIGO' : 'RETO DEL DÍA', full: seen !== C, info: ['CIRCUITO: ' + D.name(C.z), C.gates.length + ' PIEZAS', Math.round(C.len / 10) * 10 + ' M', 'GANA EL PRIMERO EN LLEGAR'] }); seen = C; }
  }
  const kind = () => ({ de: X ? 'amigo' : 'dia', barrio: C.z });
  function stop(why) { if (why) D.meter.track('challenge_ended', { ...kind(), resultado: 'anulado', segundos: Math.round(run?.t || 0) }); run = null; hud(false); beam.visible = false; FX.close(); D.guide(null); again = 14; if (why) D.pop(why, '#fff'); }
  const who = () => X.name || 'UN AMIGO', tag = () => X ? { z: 'reto', def: { id: 'reto', name: 'RETO DE ' + who() } } : ID;   // el nombre llega ya limpio de src/share/share.js
  function finish() {
    const t = +run.t.toFixed(3), g = goal(), had = !!own(), today = !X || X.i === DC.i, rec = today && (M.best === undefined || t < M.best), win = t < g, first = today && t < DC.t && !done(), r = run; stop(); D.meter.track('challenge_ended', { ...kind(), resultado: win ? 'gana' : 'pierde', segundos: Math.round(t), diferencia_s: +(t - g).toFixed(1) });   // el de un amigo, si cae en el recorrido de hoy, vale también para el día
    const lap = { t, sp: r.sp.map(v => +v.toFixed(2)), g: r.rec, cfg: { ...D.cfg() } }; lap.sp[C.n - 1] = t;
    if (rec) { M.best = t; if (t < DC.t) { M.g = lap.g; M.sp = lap.sp; M.cfg = lap.cfg; } }
    if (X) { if (!X.my || t < X.my.t) X.my = lap; if (win && !X.won) { X.won = 1; D.meter.once('amigo-gana'); } saveF(); }
    if (first) { M.racha = M.last === day - 1 ? (M.racha || 0) + 1 : 1; M.last = day; M.max = Math.max(M.max || 0, M.racha); M.hist = [...(M.hist || []), day].slice(-14); D.score(4000); D.stats.add('retos'); D.meter.once('reto-gana'); }
    else if (win) D.score(1000); save();
    const df = (Math.abs(t - g)).toFixed(1).replace('.', ',') + ' S';
    if (X) {
      D.sfx(...(win ? ['bank', 6000, true] : ['lose'])); card(tag(), (win ? 'LE HAS SACADO ' : 'TE HAN FALTADO ') + df, win ? 'win ok' : 'lose');
      D.pop(first ? '¡RETO HECHO! RACHA DE ' + M.racha : win ? '¡HAS GANADO A ' + who() + '!' : 'HA GANADO ' + who(), win || first ? '#5ad06a' : '#fff');
    } else if (win) { D.sfx('bank', 6000, true); card(tag(), first ? 'LE HAS SACADO ' + df : 'MEJORAS TU MARCA EN ' + df, 'win ok'); D.pop(first ? '¡RETO HECHO! RACHA DE ' + M.racha : '¡RÉCORD DEL DÍA!', '#5ad06a'); }
    else { D.sfx('lose'); card(tag(), 'TE HAN FALTADO ' + df, 'lose'); D.pop(had ? 'TU MEJOR VUELTA AGUANTA' : 'HA GANADO EL FANTASMA', '#fff'); }
    if (G) G.q = null; if (X || rec && own()) D.ready(true);
  }
  const pack = S => { const q = D.tilt(); return [S.x * 100, (S.y + S.manK * .42) * 100, S.z * 100, S.yaw * 1000, q.x * 1000, q.y * 1000, q.z * 1000].map(Math.round); };
  function runStep(dt, S) {
    const r = run, p = C.gates[r.g];
    if (r.spin > 0) { r.spin -= dt; if (S.grounded && !S.grind && !S.wall) { const k = Math.min(1, dt * 7); S.yaw += D.angDiff(C.h, S.yaw) * k; S.vx += (Math.sin(C.h) * 15 - S.vx) * k; S.vz += (Math.cos(C.h) * 15 - S.vz) * k; S.w = 0; } }
    if (r.n++ % 6 === 0) r.rec.push(...pack(S)); r.t += dt;
    const dist = Math.hypot(S.x - p.cx, S.z - p.cz), G0 = splits();
    if (dist < GATE) {
      FX.hit(S); D.sfx('pieza', r.g); const d = r.t - G0[r.g]; r.sp.push(r.t); r.g++; r.dl = (d < 0 ? '−' : '+') + Math.abs(d).toFixed(1).replace('.', ','); r.up = d < 0; r.dlT = 1.600;
      if (r.g === C.n) { r.rec.push(...pack(S)); return finish(); }
    }
    if (!FX.step(dt, S, r.g)) { D.sfx('lose'); return stop('TE HAS SALIDO DEL BARRIO'); }
    r.far = dist > FAR ? r.far + dt : 0; if (r.far > FAR_T || r.t > C.t * 3 + 20) return stop('RETO ANULADO');
    const a = r.g ? C.ss[r.g - 1] : C.s0, b = C.ss[r.g], ng = C.gates[r.g]; r.me = clamp(b - Math.hypot(S.x - ng.cx, S.z - ng.cz), a, b);
    let k = 0; while (k < C.n - 1 && G0[k] < r.t) k++; const ta = k ? G0[k - 1] : 0, sa = k ? C.ss[k - 1] : C.s0, gs = sa + (C.ss[k] - sa) * clamp((r.t - ta) / (G0[k] - ta || 1), 0, 1);
    beam.visible = false; D.guide(r, FX.aim, ng); r.dlT -= dt;
    hudSet((r.me - C.s0) / C.len, (gs - C.s0) / C.len, r.dlT > 0 ? (r.up ? 1 : -1) : r.me - gs, r.dlT > 0 ? r.dl : r.t.toFixed(1).replace('.', ',') + ' S');
  }

  // con un rival al lado, o yendo derecho a por él, manda el rival: atravesar al fantasma de camino no empieza el reto. Al que te espera parado se le ve venir de más lejos
  const facing = S => D.riv.list.some(r => { if (!r.on) return false; const dx = r.x - S.x, dz = r.z_ - S.z, d = Math.hypot(dx, dz); return d < 9 || d < (r.wait ? 45 : 20) && Math.abs(r.y - S.y) < 4 && (dx * S.vx + dz * S.vz > .9 * d * Math.hypot(S.vx, S.vz) || dx * Math.sin(S.yaw) + dz * Math.cos(S.yaw) > .9 * d); });   // el morro también cuenta: puedes venir rebotado
  function step(dt, S) {
    if (!run && (tick -= dt) <= 0) { tick = 1; sync(); } if (!C) return;
    if (again > 0 && (again -= dt) <= 0 && !run) { D.btn.hidden = true; D.ready(false); if (X) use(null); }
    if (run) runStep(dt, S);
    const d = Math.hypot(S.x - C.x, S.z - C.zz);
    if (!run && !told && Math.hypot(S.vx, S.vz) > 5 && (drove += dt) > 20 && !D.riv.busy) { told = true; if (D.riv.won.n) hello(); }   // un aviso al día, y no en la primera partida
    if (run || d < NEAR) body(); if (G) G.p = G.q;
    if (run) { G.q = ghostAt(run.t); G.on = true; call(false); }
    else if (G) { G.on = d < NEAR; G.q = [C.x, C.y + .15 + Math.sin(performance.now() / 500) * .12, C.zz, C.h, 0, 0, 0]; G.p = G.q; }
    if (!run) {
      beam.visible = d < 520 && d > 5; beam.position.set(C.x, C.y + 40, C.zz); beamM.color.setHex(!X && done() ? 0x5ad06a : 0xffffff); beamM.opacity = .22; call(d < 130 && !!free(), d);
      if (d > 14) armed = true;
      if (armed && d < 4.500 && Math.abs(S.y - C.y) < 2.500 && S.grounded && !S.grind && !S.wall && Math.hypot(S.vx, S.vz) > 4 && !D.riv.busy && !facing(S)) { armed = false; begin(S); }
    }
  }
  const put = q => { const { car, tilt } = G.c; car.position.set(q[0], q[1], q[2]); car.rotation.y = q[3]; tilt.rotation.set(q[4], q[5], q[6]); };
  function draw(a) {
    if (!G) return; G.c.car.visible = !!G.on; if (!G.on || !G.q) return; const p = G.p || G.q, q = G.q;
    put(q.map((v, i) => i < 3 ? p[i] + (v - p[i]) * a : p[i] + D.angDiff(v, p[i]) * a)); if (run) for (const h of G.c.wheels) h.sp.rotation.x += Math.hypot(q[0] - p[0], q[2] - p[2]) / .36;
  }
  function hello() { if (M.visto === day || done()) return; M.visto = day; save(); D.pop('RETO DEL DÍA · ' + D.name(C.z), '#fff'); }
  return {
    step, draw, sync, cancel() { D.unfilm?.(); if (run) stop('RETO ANULADO'); again = 0; D.btn.hidden = true; D.ready(false); if (X) use(null); },
    again(S) { if (!run && again <= 0) return false; begin(S, true); return true; },   // P o el botón: otra vez desde la salida
    arrive(S) { sync(); if (C && Math.hypot(S.x - C.x, S.z - C.zz) < 14) armed = false; },   // te han traído aquí desde el mapa: si caes encima del fantasma, no cuenta hasta que te alejes y vuelvas
    go(S, amigo) { sync(); if (amigo ? F : X) use(amigo ? F : null); begin(S, true); },
    get friend() { return F && { ...F, zone: COURSES[F.i][0] }; }, setFriend(f) { if (X) this.cancel(); F = f; FC = null; saveF(); },
    share(amigo) { const r = amigo ? F?.my && F.my.t < F.t && F.my : own(); return r && { ...r, i: amigo ? F.i : DC.i }; }, get last() { return !!X; },   // la vuelta que se puede mandar
    get on() { return !!run; }, get quiet() { return run ? C.pegado ? C.z : true : false; }, get run() { return run; }, get course() { sync(); return C; }, get data() { return M; },
    info() { sync(); return { day, n: dayDate(day), zone: DC.z, len: DC.len, steps: DC.n, goal: DC.t, best: M.best ?? null, done: done(), racha: streak(), max: M.max || 0, tries: M.n || 0, hist: M.hist || [], x: DC.x, z: DC.zz, h: DC.h, path: DC.T.P, ss: DC.ss, s0: DC.s0, T: DC.T, gates: DC.gates }; },
    snap: () => G?.on && G.q ? G.q : null, replay(q) { if (!G) return; G.c.car.visible = !!q; if (q) put(q); beam.visible = false; call(false); },
    mark: () => DC && { x: DC.x, z: DC.zz, n: dayDate(day), done: done() },
    test(n) { shift = n - dayNow(); if (run) stop(); if (X) use(null); sync(); },   // solo pruebas: salta a otro día
  };
}
