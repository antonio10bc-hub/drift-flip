// Drift Flip · Rivales con territorio (DISENO.md §20). Cada zona tiene el suyo, que patrulla su circuito. Darle de frente es la salida: cámara
// lenta, su nombre y a correr hasta la bandera, sin menú ni cuenta atrás. Ganas y el territorio es tuyo. Con todos, CERO espera en la barra infinita.
// Van por recorridos grabados con la física real (src/rivals/rival-routes.js), así que no atraviesan paredes; aquí solo se decide a qué ritmo.
import { LINES } from './boss-lines.js';
import { LIVE } from '../game/state.js';
import * as THREE from 'three';
import { rig } from '../core/rig.js';
import { ROUTES } from './rival-routes.js';
import { backPieces } from '../airport/air-arenas.js';
import { RIVAL, CERO, emblemSvg, drawEmblem } from './rivals-data.js';
import { createAura } from './rival-fx.js';
import { createUniverse } from './universe.js';
import { TAU } from '../core/math.js';
import { createBoostFx } from './boost-fx.js';

const KEY = 'driftflip.rivales', MINE = '#ff1f3d';
const SEE = 260, HIT = 3.5, GATE = 24;   // metros: a qué distancia existe el coche, a cuál os tocáis y cuánto te puedes separar del centro de cada paso
const FAR = 135, FAR_T = 2.5;            // si te alejas tanto del siguiente paso, el duelo se anula
const OUT = 'TE HAS SALIDO DEL BARRIO';
const HUNT_BACK = 55, REVENGE = 240;     // el que viene a por ti sale a esta distancia por detrás; segundos entre revanchas
const CALL = 150, CALL_SAY = ['¡EH, TÚ! ¡CHOCA CONMIGO!', '¡VEN DE FRENTE, SIN MIEDO!', '¿A QUE NO ME DAS?', '¡CHÓCAME Y ECHAMOS UNA CARRERA!'];   // mientras no hayas ganado ningún duelo, el jefe del barrio te llama desde esta distancia
const RING_GAP = 160, RING_T = 65;       // CERO: ventaja al salir y tiempo para alcanzarlo
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), dec = c => c === 126 ? 92 : c;

// D: { group, makeCar, part, pieces(), groundH, gravity, railAt, ring, spawn, V, angDiff, sfx, pop, slow(x, y, z), traffic, healRails(), score(n), meter, stats, el: { hud, card }, guide(p | null), inside(x, z) → zona }
const LAPS = { carga: 2 };   // vueltas de su duelo, si una se queda corta
const OLD = ['parque', 'centro', 'poligono', 'puerto', 'nudo', 'terminal', 'llegadas', 'hangares', 'pistas', 'carga', 'hoteles', 'mercado'];   // los 12 primeros
export function createRivals(D) {
  const won = (() => { try { const o = JSON.parse(localStorage.getItem(KEY)); return o && typeof o === 'object' ? o : {}; } catch { return {}; } })();   // { zona: 1 (vencido) | 0 (visto), cero, n: duelos }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(won)); } catch {} };
  const beaten = z => won[z] === 1, count = () => Object.keys(RIVAL).filter(beaten).length, TOTAL = Object.keys(RIVAL).length;
  // CERO, una vez ganado el derecho, no se pierde aunque la ciudad crezca. v < 2: partidas de cuando los jefes eran 12
  if (!(won.v >= 2)) { if (won.cero === 1 || OLD.every(beaten)) won.lib = 1; won.v = 2; save(); }
  const open = () => won.lib === 1 || won.cero === 1 || count() === TOTAL;

  // ---------- recorrido de cada zona: puntos cada 2 m, largo acumulado, velocidad que admite cada curva y dónde está el centro de cada pieza ----------
  function route(z) {
    const [o, ends, str] = ROUTES[z], ps = D.pieces().filter(p => p.zone === z && p.idx >= 0).sort((a, b) => a.idx - b.idx), back = backPieces(z, ps.length), closed = !!back.length || ps.at(-1).next === ps[0], P = [[...o, 0]]; ps.push(...back);   // back: la vuelta por la calle que cierra un recorrido abierto
    for (let i = 0, a = P[0]; i < str.length; i += 4) { a = [0, 1, 2].map(k => a[k] + dec(str.charCodeAt(i + k)) - 81).concat(+str[i + 3]); P.push(a); }
    for (const p of P) for (let k = 0; k < 3; k++) p[k] /= 10;
    if (closed) { const a = P.at(-1), b = P[0], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 2)); for (let k = 1; k <= n; k++) P.push([0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k / n).concat(0)); }
    const n = P.length, near = i => P[closed ? (i + n - 1) % (n - 1) : clamp(i, 0, n - 1)];
    // el coche que los grabó iba corrigiendo el volante: se quita ese temblor sin separarse más que unos centímetros de por donde sí se cabe
    const P0 = P.map(p => [...p]), LIM = [.45, .4, .12], tight = P.map(p => D.boxes.some(b => !b.dyn && !b.moving && !b.floor && Math.abs(p[0] - b.x) < b.hw + 1.500 && Math.abs(p[2] - b.z) < b.hd + 1.500 && p[1] + .5 < b.h && p[1] + 1.200 > (b.y0 || 0)));   // tight: junto a una pared, casi ni se toca
    for (let k = 0; k < 40; k++) { const Q = P.map((p, i) => { const a = near(i - 1), b = near(i + 1); return [0, 1, 2].map(c => (p[c] + (a[c] + b[c]) / 2) / 2); }); for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) { const o = P0[i], q = Q[i], m = tight[i] ? .06 : LIM[o[3]], dx = q[0] - o[0], dz = q[2] - o[2], f = Math.min(1, m / (Math.hypot(dx, dz) || 1)); P[i][0] = o[0] + dx * f; P[i][2] = o[2] + dz * f; if (k < 6) P[i][1] = o[1] + clamp(q[1] - o[1], -.1, .1); } }
    const s = new Float32Array(n), v = new Float32Array(n); for (let i = 1; i < n; i++) s[i] = s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]);
    const at = i => P[closed ? (i + n - 1) % (n - 1) : clamp(i, 0, n - 1)], W = 5;
    for (let i = 0; i < n; i++) { const a = at(i - W), b = at(i), c = at(i + W), h = Math.abs(D.angDiff(Math.atan2(c[0] - b[0], c[2] - b[2]), Math.atan2(b[0] - a[0], b[2] - a[2]))), l = Math.hypot(c[0] - a[0], c[2] - a[2]) / 2 || 1; v[i] = clamp(Math.sqrt(52 / Math.max(.004, h / l)), 13, 60); }
    for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 22 * (s[i + 1] - s[i])));
    const turn = Float32Array.from(P, (_, i) => { let q = 0; for (let j = -2; j <= 2; j++) { const a = at(i + j - 2), b = at(i + j), c = at(i + j + 2); q += D.angDiff(Math.atan2(c[0] - b[0], c[2] - b[2]), Math.atan2(b[0] - a[0], b[2] - a[2])) / Math.max(1, Math.hypot(c[0] - a[0], c[2] - a[2]) / 2); } return clamp(q / 5, -.2, .2); });   // curvatura (rad/m), ya suave
    const mid = ps.map((p, k) => { let b = 0, bd = 1e9; for (let i = k ? ends[k - 1] : 0; i <= ends[k]; i++) { const d = Math.hypot(P[i][0] - p.cx, P[i][2] - p.cz); if (d < bd) { bd = d; b = i; } } return s[b]; });
    const T = { P, s, v, turn, L: s[n - 1], closed, ps, mid }; T.n = LAPS[z] ? ps.length * LAPS[z] : lenOf(T); T.flat = i => flat(i);
    T.gate = mid.map((m, k) => { const p = P[s.findIndex(q => q >= m)]; return { ...ps[k], cx: p[0], cz: p[2] }; });   // cada paso, por donde va el recorrido y no en el centro exacto de la casilla: hay piezas que se cruzan por un lado
    // en los abiertos espera donde aún cabe un duelo entero, y siempre en el suelo: subido a una barra no se le puede dar de frente
    const flat = i => { for (let k = -4; k <= 4; k++) { const p = P[clamp(i + k, 0, n - 1)]; if (p[3] || Math.abs(p[1] - P[i][1]) > .3) return false; } return true; };
    const top = mid[Math.max(0, ps.length - 1 - T.n)]; T.hold = 0; for (let i = 0; i < n && s[i] <= top + 1; i++) if (flat(i)) T.hold = s[i];
    leaps(T); return T;
  }
  // un salto solo es creíble a la velocidad que pide su parábola: fly la guarda, land dónde acaba y run la que hay que llevar antes para llegar a ella
  // (cruise: la misma sin los saltos que quedan después de donde se para a esperar)
  function leaps(T) {
    const { P, s } = T, n = P.length; T.fly = new Float32Array(n); T.land = new Float32Array(n);
    for (let i = 0; i < n;) {
      let j = i; while (j < n && P[j][3] === P[i][3]) j++;
      if (P[i][3] === 1) {
        const a = Math.max(0, i - 1), b = Math.min(n - 1, j), L = s[b] - s[a], sum = [0, 0, 0]; let v = 16;   // cuerda contra parábola: flecha media = L²·g / 12v²
        for (let k = a + 1; k <= b; k++) { const m = (s[k] + s[k - 1]) / 2 - s[a]; sum[0] += ((P[k][1] + P[k - 1][1]) / 2 - (P[a][1] + (P[b][1] - P[a][1]) * m / (L || 1))) * (s[k] - s[k - 1]); }
        const sag = sum[0] / (L || 1); if (L > 7 && sag > .08) v = clamp(Math.sqrt(D.gravity * L * L / (12 * sag)), 14, 22 + Math.min(14, sag * 14));
        for (let k = a; k <= b; k++) { T.fly[k] = v; T.land[k] = s[b]; }
      }
      i = j;
    }
    const back = end => { const F = Float32Array.from(P, (p, i) => s[i] > end ? 0 : T.fly[i] || (p[3] === 2 ? 13 : 0)); for (let t = 0; t < (T.closed ? 2 : 1); t++) { if (t) F[n - 1] = Math.max(F[n - 1], F[0]); for (let i = n - 2; i >= 0; i--) F[i] = Math.max(F[i], Math.sqrt(Math.max(0, F[i + 1] ** 2 - 20 * (s[i + 1] - s[i])))); } return F; };
    T.run = back(1e9); T.cruise = T.closed ? T.run : back(T.hold);
  }
  // cuántos pasos tiene su duelo: los circuitos cortos se dan dos veces; los abiertos dejan sitio para llegar al final
  const lenOf = R => R.closed ? (R.ps.length < 7 ? R.ps.length * 2 : R.ps.length) : R.ps.length < 8 ? R.ps.length - 1 : Math.min(R.ps.length - 2, 12);

  const list = Object.entries(RIVAL).filter(([z]) => ROUTES[z]).map(([z, def]) => { const T = route(z); return { z, def, T, n: T.n, s: Math.min(T.mid[0] * .5, T.closed ? 1e9 : T.hold), v: 0, off: 0, offV: 0, x: 0, y: 0, z_: 0, yaw: 0, pitch: 0, roll: 0, st: 0, mode: 'ronda', cd: 0, C: null, spin: 0, boost: 0, prev: null }; });
  const byZone = Object.fromEntries(list.map(r => [r.z, r]));
  const boss = { z: 'cero', def: CERO, mode: 'fuera', C: null, x: 0, y: 0, z_: 0, yaw: 0, pitch: 0, roll: 0, st: 2, t: 0, v: 20, cd: 0, prev: null };

  function body(r) {   // su coche, la primera vez que hace falta
    if (r.C) return; const C = r.C = D.makeCar(D.part, { persist: false, cfg: r.def.cfg }); C.car.userData.dyn = C.car.userData.noMini = true; C.car.visible = false; D.group.add(C.car); r.meshes = rig([C.car]);
    r.sh = new THREE.Mesh(new THREE.PlaneGeometry(2.300, 4.700), new THREE.MeshBasicMaterial({ color: 0x0f0f1b, transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24 })); r.sh.rotation.x = -Math.PI / 2; r.sh.userData.dyn = r.sh.userData.noMini = true; r.sh.visible = false; D.group.add(r.sh); r.fx = createAura(D.group, r.def.id, { makeCar: D.makeCar, part: D.part });
  }
  const show = (r, on) => { if (r.C) { r.C.car.visible = r.sh.visible = on; r.fx.show(on); } r.on = on; };
  const wrap = (T, s) => T.closed ? ((s % T.L) + T.L) % T.L : clamp(s, 0, T.L);
  const idx = (T, s) => { let a = 0, b = T.s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (T.s[m] <= s) a = m; else b = m; } return a; };
  function place(r) {   // de la distancia recorrida a la postura
    const T = r.T, s = wrap(T, r.s), i = idx(T, s), a = T.P[i], b = T.P[Math.min(i + 1, T.P.length - 1)], t = (s - T.s[i]) / (T.s[i + 1] - T.s[i] || 1);
    const n = T.P.length, at = k => T.P[T.closed ? (k + n - 1) % (n - 1) : clamp(k, 0, n - 1)], p = at(i - 1), q = at(i + 2), dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1;
    r.dx = dx / l; r.dz = dz / l; r.st = a[3]; const x0 = r.x, z0 = r.z_;
    const c0 = at(i - 1), c3 = at(i + 2), cr = k => { const A = c0[k], B = a[k], C = b[k], E = c3[k]; return B + .5 * t * (C - A + t * (2 * A - 5 * B + 4 * C - E + t * (3 * (B - C) + E - A))); };   // curva por los puntos, no una línea quebrada
    const c1 = at(i - 2), c4 = at(i + 3), ex = (q[0] - p[0]) * (1 - t) + (c4[0] - a[0]) * t, ez = (q[2] - p[2]) * (1 - t) + (c4[2] - a[2]) * t, el = Math.hypot(ex, ez); if (el > .5 && c1) { r.dx = ex / el; r.dz = ez / el; }
    r.i = i; r.turn = T.turn[i] + (T.turn[Math.min(i + 1, n - 1)] - T.turn[i]) * t;
    r.x = cr(0) + r.dz * r.off; r.y = cr(1); r.z_ = cr(2) - r.dx * r.off; r.vx = r.dx * r.v; r.vz = r.dz * r.v; r.moved = Math.hypot(r.x - x0, r.z_ - z0);
    r.h = Math.atan2(r.dx, r.dz); r.slope = Math.atan2(q[1] - p[1], l); return T.v[i];
  }
  // el morro entra en la curva (derrape) y la carrocería se echa hacia fuera; al frenar y acelerar cabecea
  const lean = (r, dt, h, slope) => {
    const k = r.st ? 0 : r.turn || 0, g = k * r.v * r.v, slip = r.v > 9 ? clamp(g * .022, -.5, .5) : 0, acc = clamp((r.v - (r.v0 ?? r.v)) / dt, -20, 20); r.v0 = r.v;
    r.slip = (r.slip || 0) + (slip - (r.slip || 0)) * Math.min(1, dt * 5); r.yaw += k * r.v * dt; r.yaw += D.angDiff(h + r.slip, r.yaw) * Math.min(1, dt * 11);
    r.acc = (r.acc || 0) + (acc - (r.acc || 0)) * Math.min(1, dt * 6); r.pitch += (-slope * (r.st === 1 ? .6 : 1) - (r.st ? 0 : r.acc * .005) - r.pitch) * Math.min(1, dt * 10);
    r.lean = (r.lean || 0) + (clamp(g * .004, -.11, .11) + (r.st === 2 ? Math.sin(clock * 5.300) * .05 : 0) - (r.lean || 0)) * Math.min(1, dt * 8);
    r.sqV = (r.sqV || 0) + (-260 * (r.sq || 0) - 20 * (r.sqV || 0)) * dt; r.sq = clamp((r.sq || 0) + r.sqV * dt, -.16, .1);
  };
  const TURN = { roll: 0, spin: 0, flip: 0 }, trk = r => r.tr ? { ...TURN, [r.tr.k]: r.tr.d * TAU * (r.tr.t * r.tr.t * (3 - 2 * r.tr.t)) } : TURN;
  const pose = r => { const q = trk(r); return [r.x, r.y, r.z_, r.yaw + q.spin, r.pitch + q.flip, r.roll + (r.lean || 0) + q.roll]; };
  // en el aire, a la velocidad de su salto; antes, la carrerilla que necesita
  const pace = (r, want, dt, F, up = 13, down = 24) => { const i = r.i, f = r.T.fly[i]; if (r.st === 1 && f) r.v += clamp(f - r.v, -30 * dt, 30 * dt); else r.v += clamp(Math.max(want, F[i]) - r.v, -down * dt, Math.max(up, F[i] > r.v ? 16 : 0) * dt); };
  const fxNear = (r, S) => r.on && Math.hypot(r.x - S.x, r.z_ - S.z) < 110;
  function trail(r, S, dt) {   // humo en las curvas, chispas en las barras y su truco en los saltos
    if (r.st === 1 && r.st0 !== 1 && r.T && r !== hunt?.r) { const left = (r.T.land[r.i] - wrap(r.T, r.s)) / Math.max(12, r.v); if (r.def.air && left > .42) r.tr = { t: 0, d: Math.random() < .5 ? 1 : -1, k: r.def.air, dur: Math.min(1.300, left * .92) }; }   // su truco, si cabe entero antes de caer
    if (r.st !== 1 && r.st0 === 1) { r.tr = null; r.sqV = -2.600; if (fxNear(r, S)) for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; D.spawn(r.def.smoke, D.V(r.x + Math.cos(a), r.y + .2, r.z_ + Math.sin(a)), D.V(Math.cos(a) * 5, rnd(.4, 1.500), Math.sin(a) * 5), .45, .4, { drag: 3, grow: true }); } }
    r.st0 = r.st; if (r.tr && (r.tr.t += dt / r.tr.dur) >= 1) r.tr = null;
    if (!fxNear(r, S) || r.v < 9 && !r.show) return; const sn = Math.sin(r.yaw), cs = Math.cos(r.yaw), V = D.V;
    if (r.st === 2) { if (Math.random() < .8) D.spawn(Math.random() < .5 ? 0xffe070 : 0xffffff, V(r.x, r.y + .35, r.z_), V(-sn * 8 + rnd(-3, 3), rnd(1, 5), -cs * 8 + rnd(-3, 3)), .3, .13, { g: 22, basic: true }); }
    else if (!r.st && (r.show || Math.abs(r.slip || 0) > .1 || r.boost > 0) && Math.random() < .6) for (const k of [1, -1]) D.spawn(r.def.smoke, V(r.x + k * .9 * cs - 1.800 * sn, r.y + .3, r.z_ - k * .9 * sn - 1.800 * cs), V(rnd(-1, 1), rnd(.5, 1.500), rnd(-1, 1)), rnd(.5, .8), rnd(.35, .6), { drag: 1.500, grow: true });
  }

  // ---------- rótulos ----------
  const el = D.el; let cardT = 0, late = false;   // late: la tarjeta llegó mientras salía la palabra de las letras y espera a que se vaya
  function card(r, text, cls = '') { el.card.className = 'hud ' + cls; el.card.innerHTML = `<i>${emblemSvg(r.def.id)}</i><span><b>${r.def.name}</b><small>${text}</small></span>`; el.card.style.setProperty('--c', D.color(r.z)); el.card.hidden = true; void el.card.offsetWidth; el.card.hidden = false; cardT = 2.600; late = D.solo(); }
  function hud(on, r) {
    el.hud.hidden = !on; if (!on) return;
    el.hud.style.setProperty('--c', D.color(r.z)); el.hud.innerHTML = `<b>${r.def.name}</b><div><i class="me"></i><i class="ri">${emblemSvg(r.def.id)}</i></div><span></span>`; hud.me = el.hud.querySelector('.me'); hud.ri = el.hud.querySelector('.ri'); hud.tx = el.hud.querySelector('span'); hud.k = '';
  }
  function hudSet(me, ri, gap, fmt) { const a = clamp(me, 0, 1), b = clamp(ri, 0, 1), txt = fmt || (gap > 0 ? '+' : gap < 0 ? '−' : '') + Math.abs(Math.round(gap)) + ' M', k = (a * 200 | 0) + '|' + (b * 200 | 0) + txt; if (k === hud.k) return; hud.k = k; hud.me.style.left = a * 100 + '%'; hud.ri.style.left = b * 100 + '%'; hud.tx.textContent = txt; hud.tx.className = gap >= 0 ? 'up' : ''; }


  const FX = D.fx;   // muro, puertas y marcador (src/rivals/course-fx.js)

  // ---------- duelo ----------
  const seen = {};   // los circuitos que ya te han enseñado hoy: la segunda vez, solo la cuenta atrás
  let duel = null, hunt = null, last = null, clock = 0, lastDuel = 0, drove = 0, nearId = ''; const crumbs = [];   // nearId: el jefe que tienes cerca · crumbs: por dónde has pasado (el que viene a por ti sigue tu rastro: así tampoco atraviesa nada)
  const pieceOf = (T, s) => { let k = 0; const w = wrap(T, s); for (let i = 0; i < T.mid.length; i++) if (T.mid[i] <= w + 4) k = i; else break; return w < T.mid[0] - 4 && T.closed ? T.ps.length - 1 : k; };
  function begin(r, S, from) {
    const hx = (r.x + S.x) / 2, hz = (r.z_ + S.z) / 2; if (r.park) { r.park = null; r.s = Math.min(r.T.mid[0] * .5, r.T.closed ? 1e9 : r.T.hold); r.prev = null; place(r); r.yaw = r.h; }   // hx, hz: donde os habéis dado
    const T = r.T, n = T.ps.length, k0 = pieceOf(T, r.s), steps = T.closed ? r.n : Math.min(r.n, n - 1 - k0), gates = [], ss = [];
    if (steps < 3) return false;
    for (let i = 1; i <= steps; i++) { const k = (k0 + i) % n; gates.push(T.gate[k]); let s = T.mid[k]; while (T.closed && s <= (ss.at(-1) ?? r.s)) s += T.L; ss.push(s); }
    r.mode = 'duelo'; r.v = 14; r.boost = 0; duel = { r, gates, ss, s0: r.s, g: 0, t: 0, far: 0, me: r.s, spin: .75, h: r.h }; hunt = null; lastDuel = clock; r.wait = 0; r.fx?.boom();
    FX.open({ T, gates, ss, s0: r.s, color: D.color(r.z), x: S.x, z: S.z });
    won.n = (won.n || 0) + 1; if (won[r.z] === undefined) won[r.z] = 0; save(); D.meter.once('duelo-empieza'); D.meter.track('duel_started', { rival: r.def.id, barrio: r.z, revancha: beaten(r.z), numero: won.n });
    D.healRails(); D.slow(hx, S.y + .7, hz); D.sfx('crash', .8); D.sfx('claxon', r.def.cfg.claxon); D.sfx('jefe', r.def.id, 'reto');
    for (let i = 0; i < 34; i++) D.spawn([0xffffff, 0xffe070, r.def.smoke][i % 3], D.V(hx, S.y + .7, hz), D.V(rnd(-10, 10), rnd(2, 11), rnd(-10, 10)), .6, rnd(.12, .24), { g: 25, basic: true });
    const say = from === 'revancha' ? r.def.say[3] : !from && r.def.hit || r.def.say[0], len = duel.ss.at(-1) - r.s; D.result.ready(r.def.id, r.def.cfg); card(r, say, 'in'); hud(true, r);
    D.film?.({ T, ss, s0: r.s, h: r.h, color: D.color(r.z), id: r.def.id, cfg: r.def.cfg, name: r.def.name, say, top: beaten(r.z) ? 'REVANCHA' : 'DUELO', habla: !beaten(r.z) && !seen[r.z] && r.def, lines: LINES[r.def.id].reta, full: !seen[r.z], grid: () => line(r), info: ['CIRCUITO: ' + D.name(r.z), steps + ' PIEZAS', Math.round(len / 10) * 10 + ' M', 'GANA EL PRIMERO EN LLEGAR'] }); seen[r.z] = 1; return true;
  }
  // la salida: tú en el recorrido y él BACK metros por detrás y a un lado, por mucho que el choque os haya dejado al revés. Devuelve dónde vas tú, o null si por ahí no hay suelo llano
  const BACK = 4.5, SIDE = 2.2;
  function line(r) {
    const d = duel, T = r.T; if (d?.r !== r) return null; let s0 = null;
    for (const k of [0, 2, -2, 4, -4, 6, -6, 8, -8, 10, -10, 12, -12, 14, -14]) { const s = d.s0 + k, w = wrap(T, s); if ((T.closed || s >= BACK && s < T.L) && s < d.ss[0] - 8 && T.flat(idx(T, w))) { s0 = s; break; } }
    if (s0 === null) return null;
    const free = () => Math.abs(D.groundH(r.x, r.z_, r.y + .5) - r.y) < .3 && !D.boxes.some(b => !b.off && !b.floor && Math.abs(r.x - b.x) < b.hw + 1.300 && Math.abs(r.z_ - b.z) < b.hd + 1.300 && r.y + .5 < b.h && r.y + 1.200 > (b.y0 || 0));
    Object.assign(r, { s: s0, off: 0, offV: 0, tr: null, pitch: 0, roll: 0 }); place(r); const me = { x: r.x, y: r.y + .3, z: r.z_, yaw: r.h }, dx = r.dx, dz = r.dz;
    r.s = s0 - BACK; for (const o of [SIDE, -SIDE, 0]) { r.off = o; place(r); if (o && free()) break; }
    const m = r.off ? -Math.sign(r.off) : 0; me.x += dz * m; me.z -= dx * m;   // tú, un metro hacia el otro lado: caben los dos
    r.yaw = r.h; r.prev = null; d.s0 = d.me = s0; d.h = me.yaw; d.side = Math.sign(r.off); return me;
  }
  const novato = () => !won.n || D.rookie();   // aún no ha salido del parque: CHISPA insiste hasta que le ganes
  const secs = t => t.toFixed(1).replace('.', ',') + ' S';
  function end(how, why) {   // how: gana, pierde o null (anulado) · why: el motivo, si se anula (OUT: por cruzar el muro)
    const { r, t: sec, me, ss } = duel, rs = r.s, out = why === OUT, rm = beaten(r.z) ? 'REVANCHA' : 'DUELO', fin = ss.at(-1), base = { id: r.def.id, cfg: r.def.cfg, name: r.def.name, color: D.color(r.z), top: rm }; duel = null; drove = 0; el.card.hidden = true; cardT = 0; last = how || 'anulado'; hud(false); FX.close(); D.guide(null); r.mode = 'ronda'; r.cd = 5; r.s = wrap(r.T, r.s); lastDuel = clock; r.offV = 0;
    D.meter.track('duel_ended', { rival: r.def.id, barrio: r.z, resultado: how || (out ? 'se sale' : 'anulado'), segundos: Math.round(sec), primera_victoria: how === 'gana' && !beaten(r.z), vencidos: count() + (how === 'gana' && !beaten(r.z) ? 1 : 0) });
    const again = beaten(r.z) ? [] : [D.rookie() ? 'GÁNALE PARA SALIR DEL PARQUE' : 'CHOCA OTRA VEZ PARA REPETIR'];
    if (!how) { D.result.show({ ...base, kind: 'off', title: 'CARRERA ANULADA', say: why || 'HAS DEJADO EL DUELO A MEDIAS', info: again }); D.sfx('lose'); return; }
    const first = how === 'gana' && !beaten(r.z);
    if (how === 'gana') {
      won[r.z] = 1; save(); D.score(first ? 5000 : 2000); D.stats.add('duelos'); D.sfx('bank', 5000, true); setTimeout(() => D.sfx('jefe', r.def.id, 'pierde'), 900); D.meter.once('duelo-gana'); D.slow(r.x, r.y, r.z_, true);
      D.result.show({ ...base, kind: 'win', title: '¡VICTORIA!', say: r.def.say[2], info: [secs(sec), 'LE SACAS ' + Math.max(1, Math.round(fin - rs)) + ' M', ...(first ? ['¡TERRITORIO TUYO! ' + count() + '/' + TOTAL] : ['¡REVANCHA GANADA!'])] }); D.changed(r.z); const cae = first && LINES[r.def.id].cae; if (cae) D.says?.({ def: r.def, color: D.color(r.z), lines: count() === TOTAL ? [...cae, 'ERA EL ÚLTIMO JEFE QUE TE QUEDABA. ALGUIEN TE ESPERA EN LA *BARRA INFINITA*.'] : cae, delay: 1.1 });
      if (first && count() === TOTAL && won.lib !== 1) { won.lib = 1; save(); setTimeout(() => { D.pop('ALGUIEN TE ESPERA EN LA BARRA INFINITA', '#f2c230'); D.sfx('sky'); D.meter.once('ciudad-completa'); }, 3200); }
    } else { D.sfx('lose'); D.meter.once('duelo-pierde'); D.result.show({ ...base, kind: 'lose', title: 'DERROTA', say: r.def.say[1], info: [secs(sec), 'TE HAN FALTADO ' + Math.max(1, Math.round(fin - me)) + ' M', ...again] }); D.sfx('claxon', r.def.cfg.claxon); setTimeout(() => D.sfx('jefe', r.def.id, 'gana'), 700); }
  }
  // tu avance en metros de su recorrido: el último paso hecho más lo que llevas hacia el siguiente
  function myWay(S) { const d = duel, a = d.g ? d.ss[d.g - 1] : d.s0, b = d.ss[d.g], p = d.gates[d.g]; return clamp(b - Math.hypot(S.x - p.cx, S.z - p.cz), a, b); }

  function duelStep(dt, S) {
    const d = duel, r = d.r, p = d.gates[d.g]; d.t += dt;
    if (d.spin > 0) {   // tras el golpe, medio trompo: quedas mirando al recorrido y ya rodando
      d.spin -= dt; if (S.grounded && !S.grind && !S.wall) { const k = Math.min(1, dt * 7), sp = 15; S.yaw += D.angDiff(d.h, S.yaw) * k; S.vx += (Math.sin(d.h) * sp - S.vx) * k; S.vz += (Math.cos(d.h) * sp - S.vz) * k; S.w = 0; }
    }
    const dist = Math.hypot(S.x - p.cx, S.z - p.cz);
    if (dist < GATE) { FX.hit(S); D.sfx('pieza', d.g); d.g++; if (d.g === d.gates.length) return end('gana'); }
    if (!FX.step(dt, S, d.g)) return end(null, OUT);
    d.me = myWay(S); const gap = r.s - d.me; d.far = dist > (p.bare ? Math.max(FAR, d.ss[d.g] - (d.ss[d.g - 1] ?? d.s0) + 40) : FAR) ? d.far + dt : 0; if (d.far > FAR_T) return end(null, 'TE HAS ALEJADO DEMASIADO');
    if (r.s >= d.ss.at(-1)) return end('pierde');
    // ritmo: el suyo, algo más si va detrás y algo menos si se escapa, para que siempre haya carrera
    const lim = place(r), burst = r.def.burst && d.t % 7 < 1.600 && d.t > 3; r.boost = burst ? .2 : Math.max(0, r.boost - dt);
    const want = Math.min(lim, (r.def.v + (burst ? 6 : 0)) * (1 + clamp(-gap / 160, -.32, .28))) * (d.t < 1.200 ? .6 : 1);
    r.ex = clamp((r.ex || 0) + (r.v - want) * dt, 0, 40); pace(r, want - Math.min(8, r.ex * .8), dt, r.T.run); r.s += r.v * dt;   // lo que un salto le hace correr de más lo devuelve en llano: el duelo cuesta lo mismo
    if (d.side && d.t < 4 && !r.st) r.offV += d.side * 20 * dt;   // al arrancar sigue por su lado: si te pasa, no es por encima
    if (r.def.push && !r.st && Math.hypot(S.x - r.x, S.z - r.z_) < 9) { const la = (S.x - r.x) * r.dz - (S.z - r.z_) * r.dx; r.offV += Math.sign(la) * 9 * dt; }   // se te echa encima
    const tot = d.ss.at(-1) - d.s0; D.guide(d, FX.aim, d.gates[d.g]); hudSet((d.me - d.s0) / tot, (r.s - d.s0) / tot, d.me - r.s);
  }

  // ---------- el que viene a por ti: CHISPA la primera vez y, de vez en cuando, uno ya vencido que quiere la revancha ----------
  function crumb(S) {
    const a = crumbs.at(-1), d = a ? Math.hypot(S.x - a[0], S.y - a[1], S.z - a[2]) : 9; if (d > 12) { crumbs.length = 0; if (hunt) giveUp(); }
    if (d > 1.500) { crumbs.push([S.x, S.y, S.z]); if (crumbs.length > 160) { crumbs.shift(); if (hunt) hunt.i--; } }
  }
  const giveUp = () => { const r = hunt.r; hunt = null; r.turn = 0; r.mode = 'ronda'; r.cd = 4; if (novato()) lastDuel = clock - REVENGE + 20; };
  function maybeHunt(S, z) {
    const r = byZone[z]; if (safe || !r || r.cd > 0 || !S.grounded || S.grind || S.wall || Math.hypot(S.vx, S.vz) < 8) return;
    const first = novato(); if (first ? drove < (called ? 45 : 12) || (z !== 'parque' && drove < 60) : !beaten(z) || clock - lastDuel < REVENGE) return;
    if (call === r && Math.hypot(r.x - S.x, r.z_ - S.z) < 60) return;   // te está esperando a la vista: no desaparece para salir por detrás
    const T = r.T, near = nearS(T, S); if (near.d > 26 || (!T.closed && T.ps.length - 1 - pieceOf(T, near.s) < (T.ps.length < 8 ? 3 : 4))) return;
    let i = crumbs.length - 1, l = 0; while (i > 0 && l < HUNT_BACK) { l += Math.hypot(crumbs[i][0] - crumbs[i - 1][0], crumbs[i][2] - crumbs[i - 1][2]); i--; }
    if (l < HUNT_BACK) return; body(r); hunt = { r, i, f: 0, t: 0, first }; r.mode = 'caza'; r.v = Math.hypot(S.vx, S.vz) + 6; r.off = 0; r.prev = null;
    [r.x, r.y, r.z_] = crumbs[i]; const b = crumbs[i + 1]; r.yaw = r.h = Math.atan2(b[0] - r.x, b[2] - r.z_); r.pitch = r.roll = 0; r.tr = null; show(r, true); D.sfx('claxon', r.def.cfg.claxon); D.sfx('jefe', r.def.id); D.pop(r.def.name + ' VIENE A POR TI', D.color(z));
  }
  const nearS = (T, S) => { let b = 0, bd = 1e9; for (let i = 0; i < T.P.length; i++) { const p = T.P[i], d = Math.hypot(p[0] - S.x, p[2] - S.z) + Math.abs(p[1] - S.y); if (d < bd) { bd = d; b = i; } } return { s: T.s[b], d: bd }; };
  function huntStep(dt, S) {
    const h = hunt, r = h.r; h.t += dt; if (h.t > 22) return giveUp();
    const d = Math.hypot(S.x - r.x, S.z - r.z_), sp = Math.hypot(S.vx, S.vz); r.v += clamp(clamp(sp + 5 + d * .15, 14, 46) - r.v, -30 * dt, 22 * dt); let m = r.v * dt;
    while (m > 0 && h.i < crumbs.length - 1) { const a = crumbs[h.i], b = crumbs[h.i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || .01, left = l * (1 - h.f); if (m < left) { h.f += m / l; m = 0; } else { m -= left; h.i++; h.f = 0; } }
    const soft = i => { const p = crumbs[clamp(i, 0, crumbs.length - 1)], q = crumbs[clamp(i - 1, 0, crumbs.length - 1)], w = crumbs[clamp(i + 1, 0, crumbs.length - 1)]; return p && [0, 1, 2].map(k => (q[k] + 2 * p[k] + w[k]) / 4); }, a = soft(h.i), b = soft(h.i + 1), c = crumbs[Math.min(h.i + 3, crumbs.length - 1)]; if (!a) return giveUp();
    r.x = a[0] + (b[0] - a[0]) * h.f; r.y = a[1] + (b[1] - a[1]) * h.f; r.z_ = a[2] + (b[2] - a[2]) * h.f; r.st = r.y > D.groundH(r.x, r.z_, r.y + .5) + .5 ? 1 : 0;
    const dx = c[0] - r.x, dz = c[2] - r.z_, l = Math.hypot(dx, dz); if (l > .5) { const nh = Math.atan2(dx, dz), k = Math.min(1, dt * 10), dh = D.angDiff(nh, r.h) * k; r.turn = (r.turn || 0) + (clamp(dh / Math.max(.05, r.v * dt), -.12, .12) - (r.turn || 0)) * k; r.h += dh; r.dx = dx / l; r.dz = dz / l; } r.vx = Math.sin(r.h) * r.v; r.vz = Math.cos(r.h) * r.v; r.slope = l > .5 ? Math.atan2(c[1] - r.y, l) : 0; r.boost = .2;
    if (d < 4.300 && Math.abs(S.y - r.y) < 1.800 && S.grounded && !S.grind && !S.wall) {   // te da por detrás: empieza el duelo en el punto del circuito donde estés
      const q = nearS(r.T, S), was = h.first ? 'primera' : 'revancha'; if (q.d > 30) return giveUp();
      r.s = q.s; place(r); r.x = S.x - Math.sin(S.yaw) * 4; r.z_ = S.z - Math.cos(S.yaw) * 4; if (!begin(r, S, was)) giveUp();
    }
  }

  // ---------- la llamada: hasta que ganas el primer duelo, el jefe del barrio te espera haciendo trompos y te pide que choques con él ----------
  let call = null, called = false, callT = 0, callN = 0;
  function callStep(dt, S, quiet) {
    const r = !quiet && novato() && !duel && !hunt && !ringRun && seek && seek.on && seek.cd <= 0 ? seek : null, d = r ? Math.hypot(r.x - S.x, r.z_ - S.z) : 1e9;
    if (r && d < (call === r ? CALL + 30 : CALL)) {
      if (call !== r) { call = r; callT = 0; callN = 0; called = true; }
      const flat = !r.st && Math.abs(r.slope || 0) < .05; if (flat && d < 90) r.wait = 1;
      if ((callT -= dt) <= 0) { callT = 3.600; callN++; if (d < 100) D.sfx('claxon', r.def.cfg.claxon); r.sqV = -2.200; }
    } else if (call) { call.wait = 0; call = null; }
  }

  // ---------- CERO: el último, en la barra infinita. No se le gana una carrera: se le alcanza ----------
  // dos fases: la barra infinita de la ciudad y, cuando le alcanzas, La Gran Vuelta del aeropuerto. top: a cuánto acaba corriendo
  const PHASE = [{ ring: () => D.ring, z: 0, far: 420, gap: RING_GAP, T: RING_T, top: 76, esc: 1 }, { ring: () => D.ring2(), z: 650, far: 620, gap: 150, T: 75, top: 78, esc: 2 }];   // esc: cuántas veces se te escapa de un acelerón cuando ya le tienes
  const NEAR = 17, LOAD = .45, KICK = 260, FADE = .75, AWAY = 150; let BF = null, seenB = false, inFilm = false;   // a cuántos metros salta · cuánto carga · cuánto corre de más y en cuánto se le pasa (KICK × FADE = metros que gana). Si ibas más rápido que él, sale además con tu velocidad: la ventaja es la misma para todos. AWAY: a cuánto queda tras la película del primero
  let ringRun = null, ringCd = 0, tipT = 0, UNI = null; const seenF = [];
  const phase = () => won.f2 === 1 ? 1 : 0;   // f2: ya le alcanzaste en la ciudad. Si pierdes en el aeropuerto, se repite desde ahí
  // en la segunda, su agujero negro se traga el indicador de equilibrio (#bal): queda un rastro y hay que mirar cuánto se inclina el coche, que se inclina más (LIVE.blind, src/drive/drive.js)
  function blind() {
    const on = ringRun?.i === 1; if (on !== LIVE.blind) { LIVE.blind = on; document.body.classList.toggle('hoyo', on); if (!on) document.body.classList.remove('hoyo-in'); }
    if (on && ringRun.t > 2.400) document.body.classList.remove('hoyo-in');
  }
  function chase(i, G) { boss.fx?.world(false);   // empieza a correr: los dos en la barra y él por delante
    const p = PHASE[i]; G.spd = Math.max(26, Math.min(G.spd, 34)); ringRun = { i, t: 0, off: 0, dir: G.dir, v: G.spd, g: G, idle: 0, tricks: 0, esc: 0, load: 0, b: 9 }; BF ??= createBoostFx(D); UNI ??= createUniverse({ scene: D.scene, camera: D.camera, railAt: D.railAt, car: D.body, keep: () => [boss.C.car, boss.sh, ...boss.fx.parts, ...BF.parts, FX.mark] }); Object.assign(boss, { t: G.t + G.dir * p.gap, prev: null, tr: null, lean: 0, pitch: 0, roll: 0, on: false }); show(boss, true);
    if (i) { document.body.classList.add('hoyo-in'); D.sfx('ceroCarga', 1); D.pop('SIN INDICADOR: MIRA CÓMO SE INCLINA TU COCHE', '#8a5cff'); } blind();
    hud(true, boss); el.hud.querySelector('b').textContent = 'CERO · ' + (i + 1) + '/2'; D.sfx('claxon', CERO.cfg.claxon); D.sfx('jefe', 'cero');
  }
  // con él a tiro: carga, estallido y ventaja nueva. Mientras tanto no se le puede tocar
  const load = k => BF.charge(k);
  const boom = (q, p, t, b) => { BF.fire(p.ring(), q.dir, t, b); D.sfx('smash', 'boom', b.x, b.y, b.z_); D.sfx('huye'); };
  function firstEscape(q, p, S) {   // el primero de la partida se ve en una película corta (final-film.js): al volver, él ya va lejos
    const r = p.ring(); seenB = inFilm = true; UNI?.stop(); if (S.grind?.r !== r || S.grind.dir !== q.dir) D.mount(r, boss.t - q.dir * NEAR, q.dir, Math.max(30, Math.hypot(S.vx, S.vz))); D.tip?.('');
    D.finale({ kind: 'turbo', away: AWAY, t0: boss.t, charge: load, fire: (t, b) => boom(q, p, t, { x: b.x, y: b.y, z_: b.z }), done: () => {
      inFilm = false; const g = D.car().grind, n = r.len; if (!g) return; const gap = ((((boss.t - g.t) * q.dir) % n) + n) % n; if (gap < 60 || gap > 300) boss.t = g.t + q.dir * AWAY; Object.assign(q, { load: 0, b: 1.250, over: 0, off: 0, idle: 0, g, gap: AWAY }); q.esc++; boss.prev = null; } });
  }
  function escape(q, p, G, gap, S, dt) {
    q.b += dt; if (!q.load && q.esc < p.esc && q.b > 3 && q.t > 1 && (G && gap < NEAR || Math.hypot(S.x - boss.x, S.y - boss.y, S.z - boss.z_) < 13)) { if (!seenB) { firstEscape(q, p, S); return false; } q.load = .001; D.sfx('ceroCarga', LOAD); }
    if (q.load) {
      q.load += dt; const mine = Math.hypot(S.vx, S.vz); boss.v = Math.max(q.v, mine + 3); load(Math.min(1, q.load / LOAD));
      if (q.load >= LOAD) { q.load = 0; q.b = 0; q.esc++; q.over = Math.max(0, mine - q.v); boom(q, p, boss.t, boss); boss.tr = { t: 0, d: q.esc % 2 ? 1 : -1, k: 'roll', dur: .7 }; S.trauma = Math.min(1, S.trauma + .75); D.slow(0, 0, 0, true); D.pop(q.esc > 1 ? '¡OTRA VEZ!' : '¡SE ESCAPA!', '#ff1f3d'); }
    }
    if (q.b < 9) { boss.v = Math.max(boss.v, q.v + (q.over || 0) * Math.exp(-q.b / 1.600) + KICK * Math.exp(-q.b / FADE)); if (q.b > 2.200 && q.b - dt <= 2.200 && q.esc === p.esc) { D.pop('YA NO LE QUEDA TURBO: ¡A POR ÉL!', '#ffd21f'); D.sfx('ceroVacio'); } }
    return !q.load && q.b > 1.200 && q.esc >= p.esc;   // ¿se le puede tocar?
  }
  function film(kind, i, o = {}) { BF?.stop(); UNI?.stop(); const p = PHASE[i]; hud(false); D.tip?.(''); FX.boss(null); el.card.hidden = true; cardT = 0; body(boss); if (o.full || kind === 'huye' || kind === 'gana') boss.fx.world(true); D.finale({ kind, fase: i, ring: p.ring(), gap: p.gap, T: p.T, ...o }); }
  const ZERO = () => ({ id: 'cero', cfg: CERO.cfg, name: CERO.name, color: '#fff', top: 'DUELO FINAL' });
  function caught(S) {
    const q = ringRun, p = PHASE[q.i], spd = S.grind?.spd || 30; ringRun = null; D.mount(p.ring(), boss.t - q.dir * 4.600, q.dir, spd);
    if (!q.i) {
      won.f2 = 1; save(); D.score(8000); D.meter.track('zero_phase', { fase: 1, segundos: Math.round(q.t) }); const r2 = PHASE[1].ring(), g = r2.segs.reduce((m, e) => { const d = Math.hypot(e.ax - 100, e.az - 300); return d < m[0] ? [d, e] : m; }, [1e9])[1];
      seenF[1] = true; film('huye', 1, { mount: () => D.mount(r2, g.s0, 1, 30), done: () => chase(1, D.car().grind) }); return;
    }
    const first = won.cero !== 1; won.cero = 1; won.f2 = 0; save(); ringCd = 40;
    film('gana', 1, { done: () => { D.meter.track('zero_phase', { fase: 2, segundos: Math.round(q.t) }); fin(first, q.t); } });
  }
  function fin(first, t) {   // CERO ha caído: el cartel. Los regalos los da él mismo poco después (src/start/cero-gift.js), mientras won.regalo no sea 1
    show(boss, false); D.score(first ? 25000 : 8000); D.stats.add('duelos'); D.result.show({ ...ZERO(), kind: 'win', title: first ? '¡LA CIUDAD ES TUYA!' : '¡VICTORIA!', say: CERO.say[2], info: ['¡CERO, ALCANZADO!', ...(t ? [secs(t)] : [])] }); D.changed('cero');
  }
  function winCero() {   // solo para probar (src/test/cero-key.js): ya le has ganado, como la primera vez
    D.unfilm?.(); ringRun = null; inFilm = false; BF?.stop(); UNI?.stop(); hud(false); D.tip?.(''); FX.boss(null); body(boss); Object.assign(won, { lib: 1, cero: 1, f2: 0, regalo: 0 }); save(); ringCd = 40; fin(true);
  }
  function bossStep(dt, S) {
    ringCd = Math.max(0, ringCd - dt); const i = ringRun ? ringRun.i : phase(), p = PHASE[i], ring = p.ring(), on = open() && (won.cero !== 1 || ringCd <= 0) && Math.hypot(S.x, S.z - p.z) < p.far; if (!on && !ringRun) { if (boss.on) show(boss, false); return; }
    body(boss); if (!boss.on) { boss.prev = null; show(boss, true); D.sfx('ceroListo'); }
    const G = S.grind?.r === ring ? S.grind : null;
    if (!ringRun && G && ringCd <= 0 && !duel) { const full = !seenF[i]; seenF[i] = true; G.spd = Math.max(26, Math.min(G.spd, 34)); G.bal = G.balV = 0; boss.t = G.t + G.dir * p.gap; ringCd = 1; film('sale', i, { full, done: () => { if (S.grind?.r === ring) chase(i, S.grind); } }); return; }
    let dir = 1; boss.v = 20;
    if (ringRun) {
      const q = ringRun; dir = q.dir; q.t += dt; q.v = Math.min(p.top, q.v + 3.900 * dt); boss.v = q.v; q.off = G && G.dir === q.dir ? 0 : q.off + dt;
      const gap = G ? ((((boss.t - G.t) * dir) % ring.len) + ring.len) % ring.len : q.gap ?? p.gap; q.gap = gap;
      hudSet(1 - Math.min(1, gap / (p.gap * 1.500)), 1, -gap, Math.ceil(p.T - q.t) + ' S · ' + Math.round(gap) + ' M');
      if (G && G !== q.g) { q.g = G; q.idle = 0; q.tricks++; D.sfx('universo', UNI.next(ring, i ? 0x38e8ff : 0xffc81e, S.vx, S.vz) ?? q.tricks); } else if (G) q.idle += dt;   // acaba de caer en la barra: otro universo
      if (G) q.y = S.y; else if (UNI.on && (S.grounded || S.wall || S.y < q.y - 5)) { UNI.stop(); D.sfx('ceroRompe'); }   // se ha caído: vuelve la ciudad, para ver dónde
      D.tip?.(q.load || q.b < 1.500 ? '' : q.off > 1.300 ? 'vuelve' : q.idle > (q.tricks < 2 ? 1 : 4.500) && !q.off ? 'salta' : '');
      const near = 1 - gap / 70, sec = Math.ceil(p.T - q.t); if (G && near > 0 && !q.load && (q.hb = (q.hb || 0) - dt) <= 0) { q.hb = .95 - .5 * near; D.sfx('ceroLatido', near); }   // el corazón se acelera según le alcanzas
      if (sec !== q.sec) { q.sec = sec; if (sec > 0 && sec <= 10) D.sfx('ceroReloj', sec); }
      const open = escape(q, p, G, gap, S, dt), touch = open && Math.hypot(S.x - boss.x, S.z - boss.z_) < 5 && Math.abs(S.y - boss.y) < 4 && q.t > 1;
      if (touch) { caught(S); return; }
      if (q.off > 3.500 || q.t > p.T) { ringRun = null; ringCd = 4; BF.stop(); UNI.stop(); hud(false); D.tip?.(''); D.result.show({ ...ZERO(), kind: 'lose', title: 'DERROTA', say: CERO.say[1], info: [q.t > p.T ? 'SE ACABÓ EL TIEMPO' : 'TE HAS CAÍDO DE LA BARRA', 'TE HAN FALTADO ' + Math.max(1, Math.round(gap)) + ' M', ...(i ? ['CERO TE ESPERA EN LA GRAN VUELTA'] : [])] }); D.sfx('ceroGana'); }
    }
    boss.t += dir * boss.v * dt; const at = D.railAt(ring, boss.t); boss.x = at.x; boss.y = at.h - .25; boss.z_ = at.z; boss.h = Math.atan2(at.dx * dir, at.dz * dir); lean(boss, dt, boss.h, Math.atan(at.dh * dir)); if (ringRun?.load) boss.pitch -= dt * 6 * (1 - boss.pitch / -.5); trail(boss, S, dt);
  }
  // en las películas (src/rivals/final-film.js) lo coloca la cámara de cine
  function cast(o, dt) { clock += dt; body(boss); if (boss.on !== !o.hide) show(boss, !o.hide); Object.assign(boss, { x: o.x, y: o.y, z_: o.z, h: o.h, yaw: o.yaw, pitch: o.pitch, roll: o.roll, v: o.v, t: o.t, lean: 0, slip: 0, sq: 0, st: 2, st0: 2, tr: null, prev: null }); }

  // ---------- cada paso de la simulación (60 por segundo) ----------
  function step(dt, S, quiet) {   // quiet: hay un reto del día en marcha (src/rivals/reto.js): nadie te busca ni te corta el paso. Si es una zona, su jefe espera justo tras la salida del reto y se quita
    blind(); clock += dt; if (safe && Math.hypot(S.x - safe.x, S.z - safe.z) > SAFE) safe = null; crumb(S); const sp = Math.hypot(S.vx, S.vz); if (sp > 5) { drove += dt; D.meter.drive(dt); }
    for (const r of list) { r.prev = r.on || r === duel?.r ? pose(r) : null; r.cd = Math.max(0, r.cd - dt); } boss.prev = boss.on ? pose(boss) : null;
    if (!quiet && !duel && !hunt && !ringRun) maybeHunt(S, D.inside(S.x, S.z));
    if (hunt) huntStep(dt, S);
    for (const r of list) {
      if (r === hunt?.r) { r.moved = 1; }
      else if (r === duel?.r) duelStep(dt, S);
      else if (r.park) parked(r);
      else {   // de ronda por su circuito, tranquilo. En los abiertos vuelve al principio cuando no lo ves
        const lim = place(r), dS = Math.hypot(S.x - r.x, S.z - r.z_), left = r.T.closed ? 1e9 : r.T.hold - 1 - r.s, stop = r.wait || left < 1.500; if (dS > 220) r.wait = 0;
        if (r.wait) r.v = Math.max(0, r.v - 14 * dt); else pace(r, Math.min(lim, dS < 70 && !beaten(r.z) ? 9 : 15, Math.sqrt(16 * Math.max(0, left))), dt, r.T.cruise, 9, 16);
        r.s += r.v * dt; if (r.T.closed) r.s = wrap(r.T, r.s); r.show = stop && (!r.wait || r === call) && r.v < 2;   // en los abiertos, al llegar no se queda aparcado: hace trompos hasta que le retas
        if (stop && !r.wait && dS > 120) { r.s = Math.min(r.T.mid[0] * .5, r.T.hold); r.prev = null; place(r); r.yaw = r.h; }
      }
      const near = quiet !== r.z && Math.hypot(r.x - S.x, r.z_ - S.z) < SEE; if (near !== !!r.on) { if (near) { body(r); r.yaw = r.h; r.prev = null; } show(r, near); }
      if (!near) continue;
      r.off = clamp(r.off + r.offV * dt, -2.400, 2.400); r.offV += (-9 * r.off - 5 * r.offV) * dt; if (r.st) r.off *= Math.exp(-6 * dt);
      if (r === duel?.r || r === hunt?.r) r.show = false;
      if (r.show) { r.yaw += 5.200 * dt; r.lean = (r.lean || 0) + (.09 - (r.lean || 0)) * dt * 5; r.slip = 0; } else lean(r, dt, r.h, r.slope); trail(r, S, dt);
      for (const c of D.traffic.cars) if (!c.fly && r.v > 6 && r.y < 2.500 && Math.hypot(c.box.x - r.x, c.box.z - r.z_) < 3.600 && D.traffic.smash(c, r) && fxNear(r, S)) D.sfx('smash', 'metal', r.x, .8, r.z_, 1.200);   // el tráfico no le frena: lo aparta
      if (r.z === 'parque' && r.v > 6) D.casa(r);
      if (!quiet) touch(r, S);
    }
    callStep(dt, S, quiet); seek = quiet ? null : duel ? duel.r : hunt ? hunt.r : ringRun ? boss : seekOf(S) || (open() && won.cero !== 1 && boss.on ? boss : null); nearId = seek && seek !== boss && Math.hypot(seek.x - S.x, seek.z_ - S.z) < 160 ? seek.def.id : ''; FX.boss(D.solo() || inFilm ? null : seek, S, seek && D.color(seek.z), !!duel || !!ringRun, D.hush() ? '' : call && call === seek ? CALL_SAY[(callN - 1 + CALL_SAY.length) % CALL_SAY.length] : seek && !duel && !hunt && seek.cd <= 0 && clock % 9 < 3 && Math.hypot(seek.x - S.x, seek.z_ - S.z) < 90 ? seek.def.call : '', !call, D.hush());
    if (!quiet) bossStep(dt, S); if (cardT > 0 && !(late && D.solo()) && (cardT -= dt) <= 0) el.card.hidden = true;
  }
  let seek = null, zone = null;   // el jefe del barrio en el que estás, si aún no lo has vencido: se marca aunque haya edificios por medio
  const seekOf = S => { zone = D.inside(S.x, S.z) || zone; const r = byZone[zone]; return r && !beaten(r.z) && Math.hypot(r.x - S.x, r.z_ - S.z) < 700 ? r : null; };
  // ir a retarle: tú en el pórtico de su circuito (e) y él parado a la vista, a unos 35 m por delante. avoid: el fantasma del reto, que no quede en medio
  function meet(z, e, avoid) {
    const r = byZone[z], T = r.T, cs = [];
    for (let i = 0; i < T.P.length; i++) {
      if (!T.flat(i) || (!T.closed && T.s[i] > T.hold)) continue; const dx = T.P[i][0] - e.x, dz = T.P[i][2] - e.z, d = Math.hypot(dx, dz); if (d < 18) { cs.push([1e3 + d, i]); continue; }   // pegado al pórtico: solo si a ti se te pone en otro lado
      const c = Math.abs(d - 35) + 45 * Math.abs(D.angDiff(Math.atan2(dx, dz), e.yaw)) + (avoid && Math.hypot(T.P[i][0] - avoid.x, T.P[i][2] - avoid.z) < 12 ? 80 : 0); cs.push([c, i]);
    }
    if (!cs.length) cs.push([1e9, 0]); cs.sort((p, q) => p[0] - q[0]);
    const stand = b => { Object.assign(r, { park: null, s: T.s[b], v: 0, off: 0, offV: 0, wait: 1, cd: 0, prev: null, tr: null, show: false, pitch: 0, roll: 0, mode: 'ronda' }); place(r); r.yaw = r.h; };
    if (hunt?.r === r) giveUp(); zone = z; safe = null; const [c0, b0] = cs[0]; stand(b0);   // safe: vienes a retarle, así que el choque vale desde ya
    const near = Math.hypot(r.x - e.x, r.z_ - e.z) < 60; if (c0 < 75 && near) return e;   // si no cabe delante del pórtico, o queda tan lejos que no se le ve: el primer sitio del recorrido que valga, tú a 24 m de él, en terreno despejado (y con sitio detrás para la cámara), mirándole y sin pegarte al límite de la ciudad (272)
    const open = (x, z1) => { for (let k = 0; k <= 1.45; k += .05) { const X = r.x + (x - r.x) * k, Z = r.z_ + (z1 - r.z_) * k; if (Math.abs(D.groundH(X, Z, r.y + 40) - r.y) > .4 || k <= 1 && D.inside(X, Z) !== z) return false; } return true; };
    const bars = []; if (!near) for (const q of D.rails) for (let k = 0; k <= q.len; k += 2) { const p = D.railAt(q, k); if (Math.hypot(p.x - e.x, p.z - e.z) < 160) bars.push(p); }
    const hooks = (x, z1) => bars.some(p => { const dx = x - r.x, dz = z1 - r.z_, u = clamp(((p.x - r.x) * dx + (p.z - r.z_) * dz) / (dx * dx + dz * dz), HIT / Math.hypot(dx, dz), 1); return Math.abs(p.h - r.y) < 3 && Math.hypot(r.x + dx * u - p.x, r.z_ + dz * u - p.z) < 3; });   // una barra en medio te engancha y pasas por encima de él: ninguna a menos de 3 m de tu camino hasta tocarle
    for (const [c, i] of cs) { if (near && c0 < 1e3 && c >= 1e3) break; stand(i); for (const R of [24, 18, 13]) for (let k = 0; k < 24; k++) { const a = r.h + Math.PI + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 12, x = r.x + Math.sin(a) * R, zz = r.z_ + Math.cos(a) * R; if (Math.abs(x) < 262 && open(x, zz) && !hooks(x, zz)) return { x, y: r.y + .3, z: zz, yaw: a + Math.PI }; } }
    stand(b0); return { ...e, yaw: Math.atan2(r.x - e.x, r.z_ - e.z) };
  }
  // entras en la ciudad en e, la puerta de su barrio, que es también de donde sale su duelo: te espera en un claro a un lado (park), a la vista si aún no le has ganado. Al chocar, la salida os pone a los dos en la línea
  let safe = null; const SAFE = 40;   // hasta que te alejas esto de donde has entrado, ningún jefe puede empezar una carrera
  function aside(z, e, avoid) {
    safe = { x: e.x, z: e.z };
    const r = byZone[z], done = beaten(z), far = done ? 75 : 48, ang = done ? 1.1 : .6, y0 = D.groundH(e.x, e.z, 3); if (duel?.r === r) return; if (hunt?.r === r) giveUp(); let best = null, bc = 1e9;
    const bars = []; for (const q of D.rails) for (let k = 0; k <= q.len; k += 2) { const p = D.railAt(q, k); if (Math.hypot(p.x - e.x, p.z - e.z) < 130) bars.push(p); }
    const free = (x, zz, R) => { for (let a = -R; a <= R; a += 2) for (let b = -R; b <= R; b += 2) if (D.inside(x + a, zz + b) !== z || Math.abs(D.groundH(x + a, zz + b, y0 + 40) - y0) > .3) return false; return !D.boxes.some(b => !b.floor && !b.moving && b.h > y0 + .3 && (b.y0 || 0) < y0 + 3 && Math.abs(b.x - x) < b.hw + R && Math.abs(b.z - zz) < b.hd + R) && !bars.some(p => Math.hypot(p.x - x, p.z - zz) < R + 1); };
    for (let d = 46; d <= 110; d += 4) for (let k = 3; k <= 20; k++) for (const m of [1, -1]) {
      const a = k * .1; let c = Math.abs(d - far) + 45 * Math.abs(a - ang); if (c >= bc) continue; const x = e.x + Math.sin(e.yaw + a * m) * d, zz = e.z + Math.cos(e.yaw + a * m) * d;
      if (avoid && Math.hypot(avoid.x - x, avoid.z - zz) < 20 || !free(x, zz, 5)) continue; for (const b of [8, 13, 18, 23]) if (!free(x - Math.sin(e.yaw + a * m) * b, zz - Math.cos(e.yaw + a * m) * b, 2.5)) { c += 60; break; } if (c >= bc) continue; bc = c;   // y con el camino despejado para darle
      best = { x, y: y0, z: zz, h: e.yaw + a * m + Math.PI };
    }
    if (best) { r.park = best; Object.assign(r, { v: 0, off: 0, offV: 0, wait: 0, cd: 0, prev: null, tr: null, pitch: 0, roll: 0, mode: 'ronda', yaw: best.h }); parked(r); }
  }
  function parked(r) { const p = r.park; r.x = p.x; r.y = p.y; r.z_ = p.z; r.h = p.h; r.dx = Math.sin(p.h); r.dz = Math.cos(p.h); r.v = r.vx = r.vz = r.st = r.slope = r.turn = r.moved = 0; r.show = true; }
  function touch(r, S) {
    const dx = r.x - S.x, dz = r.z_ - S.z, d = Math.hypot(dx, dz); if (d > HIT || Math.abs(r.y - S.y) > 1.700 || S.grind || S.wall || S.mag || r === hunt?.r) return;
    const sp = Math.hypot(S.vx, S.vz), nx = d > .01 ? dx / d : 1, nz = d > .01 ? dz / d : 0, ahead = sp > 7 && (S.vx * nx + S.vz * nz) / sp > .6;
    if (!safe && !duel && !hunt && !ringRun && ahead && r.cd <= 0 && begin(r, S)) return;   // de frente: ese es el reto
    const vn = (S.vx - r.vx) * nx + (S.vz - r.vz) * nz; S.x -= nx * (HIT - d) * .8; S.z -= nz * (HIT - d) * .8; if (vn < 1) return;
    const J = Math.min(vn, 14) * (r.def.shove || 1); S.vx -= nx * J * .7; S.vz -= nz * J * .7; if (!r.st) r.offV += (nx * r.dz - nz * r.dx) * vn * .8 / (r.def.shove || 1);
    if (vn > 4 && !(r.hitT > clock)) { r.hitT = clock + .4; D.sfx('crash', clamp(vn / 16, .3, .9)); S.trauma = Math.min(1, S.trauma + vn / 30); }
  }
  function draw(a) {   UNI?.draw(clock + a / 60);   // entre dos pasos: igual de suave que tu coche, a cualquier refresco de pantalla
    for (const r of [...list, boss]) {
      if (!r.C) continue; r.C.car.visible = r.sh.visible = !!r.on; r.fx.show(!!r.on); if (!r.on) continue; const p = r.prev || pose(r), m = (u, v) => u + (v - u) * a, C = r.C, x = m(p[0], r.x), y = m(p[1], r.y), z = m(p[2], r.z_);
      const q = pose(r), w3 = k => p[k] + D.angDiff(q[k], p[k]) * a; put(r, x, y, z, w3(3), w3(4), w3(5), clock + a / 60); if (r === boss) BF?.move(clock + a / 60, r.t, x, y, z); C.tilt.position.y = (r.ty ??= C.tilt.position.y) + (r.sq || 0);
      for (const w of C.wheels) { w.sp.rotation.x += (r.show ? 16 : r.v) / 60 / .36; if (w.front) w.piv.rotation.y = clamp(D.angDiff(r.h, r.yaw) * 2, -.5, .5); }
    }
  }
  function put(r, x, y, z, yaw, pitch, roll, now = performance.now() / 1000) {
    const C = r.C; C.car.position.set(x, y, z); C.car.rotation.y = yaw; C.tilt.rotation.set(pitch, 0, roll);
    const g = D.groundH(x, z, y + 1), k = clamp(1 - (y - g) / 12, .3, 1); r.sh.position.set(x, g + .06, z); r.sh.rotation.z = yaw; r.sh.material.opacity = .3 * k; if (r.tr !== r.tr0) { r.tr0 = r.tr; if (r.tr) r.fx.boom(); } r.fx.move(x, y, z, yaw, g, now);   // cada truco, su momento cumbre
  }
  // repetición: dónde estaba cada uno (src/city/modes.js)
  const snap = () => [...list, boss].filter(r => r.on && r.C).map(r => [r.z, ...pose(r)]);
  const replay = A => { UNI?.stop(); for (const r of [...list, boss]) { if (!r.C) continue; const q = A?.find(e => e[0] === r.z); r.C.car.visible = r.sh.visible = !!q; r.fx.show(!!q); if (q) put(r, ...q.slice(1)); } };
  return {
    kit: { place, lean, hud, hudSet, card }, step, draw, snap, replay, drawEmblem, emblemSvg, list, boss, mine: MINE,
    cancel() { D.unfilm?.(); if (duel) end(null); if (hunt) giveUp(); if (ringRun) { ringRun = null; hud(false); D.result.show({ ...ZERO(), kind: 'off', title: 'CARRERA ANULADA', say: 'HAS DEJADO EL DUELO A MEDIAS' }); } BF?.stop(); UNI?.stop(); inFilm = false; D.tip?.(''); crumbs.length = 0; el.card.hidden = true; cardT = 0; },
    get bad() { return FX.bad; }, get duel() { return duel; }, get hunt() { return hunt; }, get ring() { return ringRun; }, get last() { return last; }, get rival() { return nearId; }, get busy() { return !!(duel || ringRun || hunt); },
    get call() { return call; }, meet, aside, where: z => byZone[z], get seek() { return seek; },
    prueba: { reta(z, S) { const r = byZone[z]; safe = null; body(r); return begin(r, S); }, gana() { D.unfilm?.(); if (duel) end('gana'); } },   // solo para probar (src/test/story-menu.js)
    cast, winCero, gifted() { won.regalo = 1; save(); }, beaten, count, total: TOTAL, get open() { return open(); }, def: z => RIVAL[z], cero: CERO, get ceroDone() { return won.cero === 1; }, get won() { return won; },
    near: L => list.filter(r => r.on && Math.hypot(r.x - L.x, r.z_ - L.z) < 140).map(r => ({ id: 'riv:' + r.z, x: r.x, y: r.y, z: r.z_, v: r.v, tow: false })),
    marks: () => [...list, boss].filter(r => r.on || r === seek).map(r => ({ x: r.x, z: r.z_, id: r.def.id, zone: r.z, edge: r === seek, won: beaten(r.z) || (r === boss && won.cero === 1), hot: r === duel?.r || r === hunt?.r })),
  };
}
