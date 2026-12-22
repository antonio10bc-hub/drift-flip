// Drift Flip · LO QUE PASA EN LA PISTA (DISENO.md §12.1), en coordenadas del mundo:
//   LA CARRERA CONTRA EL AVIÓN: paras en la parrilla junto a la pista y sales a la vez que el avión de carga; gana quien cruza antes la meta.
//   EL PANEL DE SALIDAS: cuenta atrás real del avión de carga, la escuadrilla y el tren, repetido por la terminal, la cubierta y la pista.
//   LA EMERGENCIA: de vez en cuando aterriza un avión con un motor ardiendo, acuden los bomberos y la espuma deja la pista resbaladiza.
import * as THREE from 'three';
import { AIR_DZ } from './city.js';
import { bodyKit } from './air-convoys.js';

const WHITE = 0xf0f2f4, INK = 0x0f0f1b, YEL = 0xf2c230, RED = 0xd83a4a, GLASS = 0x2a3a5a, STEEL = 0x5a6070, HP = Math.PI / 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ZC = 970 + AIR_DZ;                                                     // eje de la pista
export const DUEL = { x0: -165, x1: 215, z: ZC - 25, w: 8.4 };               // carril junto a la pista: parrilla y meta
// paneles: [x, y, z, rumbo al que miran, ancho, dos caras, altura de los postes (0 = colgado)]
const BOARDS = [[56, 11.9, 685.2, Math.PI, 19, false, 0], [-56, 11.9, 685.2, Math.PI, 19, false, 0], [0, 11.6, 775, Math.PI, 17, true, 0], [0, 21.5, 774.6, Math.PI, 17, true, 15.4], [-128, 7.6, ZC - 37, -HP, 13, true, .001]];
const RATIO = 288 / 640;

// ---- lo fijo: carril, parrilla, meta y marcos de los paneles ----
export function buildEvents({ B }) {
  const L = (w, d, c, x, z, y) => B.box(w, .01, d, c, x, y - .005, z, 0, false), { x0, x1, z, w } = DUEL;
  L(x1 - x0 + 40, w + .8, WHITE, (x0 + x1) / 2, z, .046); L(x1 - x0 + 40, w, 0x3a3c48, (x0 + x1) / 2, z, .05);
  for (let x = x0 + 14; x < x1 - 8; x += 12) for (const s of [-1, 1]) B.box(.5, .01, 3, YEL, x - 1, .053, z + s * 1, s * .75, false);   // flechas hacia la meta
  for (const [x, n, d, zc] of [[x0 + 4, 2, w, z], [x1, 3, w, z], [x1, 3, 36, ZC]]) for (let i = 0; i < n; i++) for (let k = 0; k < Math.round(d / 1.2); k++) L(1.2, d / Math.round(d / 1.2), (i + k) & 1 ? WHITE : INK, x + (i - (n - 1) / 2) * 1.2, zc - d / 2 + (k + .5) * d / Math.round(d / 1.2), .058);
  for (const [a, b, t, d] of [[x0 - 1, z - 3.4, 8, .3], [x0 - 1, z + 3.4, 8, .3], [x0 - 5, z, .3, 7.1]]) L(t, d, YEL, a, b, .056);   // hueco de la parrilla
  for (const [x, c] of [[x0 + 4, YEL], [x1, 0x40e8ff]]) {   // pórticos sin colisión
    for (const s of [-1, 1]) { for (let k = 0; k < 7; k++) B.box(.6, 1, .6, k & 1 ? WHITE : INK, x, k + .5, z + s * 5.2, 0, k === 0); B.box(.7, .7, .7, c, x, 7.3, z + s * 5.2, 0, true, true); }
    B.box(.5, .4, 10.4, c, x, 6.8, z, 0, true, true);
  }
  for (const [x, y, zb, ry, W, , post] of BOARDS) {
    const H = W * RATIO, c = Math.cos(ry), s = Math.sin(ry), at = (u, v, o) => [x + u * c + o * s, y + v, zb - u * s + o * c], box = (w, h, d, col, u, v, o, hull = false, glow = false) => { const p = at(u, v, o); B.box(w, h, d, col, ...p, ry, hull, glow); };
    box(W + .8, H + .8, .5, 0x1a1c28, 0, 0, 0, true); box(W + .9, .22, .6, YEL, 0, H / 2 + .42, 0, false, true);
    const base = post > 1 ? post : 0; if (post) for (const u of [-W / 2 + .8, W / 2 - .8]) box(.5, y - H / 2 - base, .5, STEEL, u, -(y + H / 2 - base) / 2 , 0, true);
    else for (const u of [-W / 3, W / 3]) box(.2, Math.max(.3, 14.8 - y - H / 2), .2, STEEL, u, (14.8 - y + H / 2) / 2, 0);
  }
}

// ---- lo que se mueve ----
export function makeEvents(H) {
  const { world, part, glow, sfx, addCombo, showTrick, pop, spawn, V, addScore, jumbo, squad, train } = H, S = H.S, J = jumbo.J, { body, copies } = bodyKit(H);
  const P = (g, w, h, d, c, x, y, z, hull = false, m) => part(g, w, h, d, c, x, y, z, hull, m), rnd = (a, b) => a + Math.random() * (b - a);
  const FONT = "'Dela Gothic One', sans-serif", mmss = s => { s = Math.max(0, Math.ceil(s)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); }, dec = t => t.toFixed(2).replace('.', ',');
  const canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; return { x: cv.getContext('2d'), tex }; };
  const screen = (tex, list) => {   // una sola malla con todas las pantallas
    const p = [], u = [], ix = []; for (const [x, y, z, ry, w, h, o] of list) { const c = Math.cos(ry), s = Math.sin(ry), b = p.length / 3; for (const [a, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x + a * w / 2 * c + o * s, y + v * h / 2, z - a * w / 2 * s + o * c); u.push((a + 1) / 2, (v + 1) / 2); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
    const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, fog: false })); o.userData.dyn = o.userData.noMini = true; world.add(o); return o;
  };

  // ================= EMERGENCIA =================
  // reloj propio (E.t < 0: no hay). El avión de carga espera fuera del mapa mientras dura (J.hold)
  const TA = 9, V0 = 58, XT = -200, XS = 30, DEC = V0 * V0 / 2 / (XS - XT), TS = TA + V0 / DEC, GO = 50, OUT = 73, TOP = 5.6, FX = 46, EVERY = 4;
  const E = { t: -1, last: -1, foam: 0, slid: 0, paid: false, siren: 0, x: 0, y: 0 };
  const plane = copies(1, g => {
    P(g, 4.2, 4.2, 25, WHITE, 0, 3.5, 0, true); P(g, 3.6, 3.6, 2.6, WHITE, 0, 3.3, 13.6, true); P(g, 2.4, 2.4, 1.8, WHITE, 0, 3.1, 15.4, true); P(g, 2.6, .6, .3, GLASS, 0, 4.4, 14.9);
    P(g, 4.28, .7, 25, 0x8a3ab0, 0, 2.6, 0); P(g, 4.28, .45, 22, GLASS, 0, 4.1, 0); P(g, 13, .4, 2.8, WHITE, 0, 4.9, -11, true); P(g, .22, .22, 23.5, YEL, 0, TOP + .5, -.75, true);
    for (const s of [-1, 1]) { P(g, .6, 4.6, 3.4, 0x8a3ab0, s * 6.2, 7, -11.2, true); for (let k = 0; k < 3; k++) P(g, 3.1, .5, 6 - k * 1.4, k === 2 ? 0x8a3ab0 : WHITE, s * (3.6 + k * 3), 2.85, 1 - k * 1.6, true); P(g, 2, 2, 4, s > 0 ? 0x2a2a30 : 0xd8dce4, s * 5.4, 1.6, 2.4, true); P(g, .8, 1.4, 1.4, INK, s * 1.6, .7, -2); }
    P(g, 1.5, 1.5, .3, 0xff8a30, 5.4, 1.6, 4.5, false, glow(0xff8a30)); P(g, 1.2, .8, 1.6, 0xff5a20, 5.4, 2.7, 1.6, false, glow(0xff5a20)); P(g, .4, 1.4, .8, INK, 0, .7, 11); P(g, .5, .4, .5, 0xff3030, 0, TOP + .2, -12, false, glow(0xff3030));
  });
  const pb = body({ decks: [[0, -13, 0, 4.2, 26, 0, TOP], [2, 1, HP, 5, 9.3, 0, 3.1], [-2, 1, -HP, 5, 9.3, 0, 3.1]], hit: [[0, 2.5, 4.2, 25, 5.5]], bars: [[[[0, TOP + .5, -12.5], [0, TOP + .5, 11]], { label: '¡AVIÓN EN APUROS!', comboName: 'AVIÓN EN APUROS', comboPts: 500, steady: .8 }]] });
  const engine = copies(2, g => {   // camión de bomberos con cañón de espuma en el techo
    P(g, 3, 2.4, 8, RED, 0, 1.9, 0, true); P(g, 3.06, .5, 8.04, WHITE, 0, 1.5, 0); P(g, 2.7, 1, .2, GLASS, 0, 2.5, 4); P(g, 3.08, .8, 1.6, GLASS, 0, 2.5, 2.8); P(g, 2.4, .4, 4.6, STEEL, 0, 3.3, -1.2); P(g, .6, .7, .6, STEEL, 0, 3.5, 2); P(g, .35, .35, 2.4, INK, 0, 4, 3);
    for (const s of [-1, 1]) { P(g, .8, .45, .7, s > 0 ? 0x3a8aff : 0xff3030, s * .9, 3.35, 3.2, false, glow(s > 0 ? 0x3a8aff : 0xff3030)); for (const z of [-2.6, 2.6]) P(g, .5, 1.2, 1.2, INK, s * 1.4, .6, z); }
  });
  const ladder = copies(1, g => { for (let i = 0; i < 10; i++) { const h = (i + .6) / 10 * TOP; P(g, 3.6, h, 1.32, i % 2 ? 0xe85a5a : RED, 0, h / 2, .65 + i * 1.3, true); } for (const s of [-1, 1]) { P(g, .15, .15, 13.6, YEL, s * 1.9, TOP / 2 + .5, 6.5).rotation.x = -Math.atan(TOP / 13); for (const z of [5, 11]) P(g, .3, 1.1, 1.1, INK, s * 1.95, .55, z); } });
  const TR = [{ from: 330, to: 50, end: -430, z: ZC - 14, yaw: -HP, go: 11, set: (x, z, y, h) => engine.set(0, x, z, y, h), b: body({ hit: [[0, 0, 3, 8, 3]] }) }, { from: 345, to: 50, end: -430, z: ZC + 14, yaw: -HP, go: 11, set: (x, z, y, h) => engine.set(1, x, z, y, h), b: body({ hit: [[0, 0, 3, 8, 3]] }) },
    { from: -330, to: XS - 26.2, end: 430, z: ZC, yaw: HP, go: 10, set: (x, z, y, h) => ladder.set(0, x, z, y, h), b: body({ decks: [[0, 0, 0, 3.6, 13, TOP, 0, true]] }) }];
  for (const q of TR) { q.x = q.from; q.v = 0; }
  // espuma: charcos redondos y bajos que crecen
  const NF = 90, FM = [], foam = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1.12, 1, 10), H.mat(0xffffff), NF); foam.userData.dyn = foam.userData.noMini = true; foam.frustumCulled = false; world.add(foam);
  for (let i = 0; i < NF; i++) { const q = k => (i * k + .37) % 1, a = i * 2.39996, r = Math.sqrt((i + .5) / NF); FM.push([XS + 16 + Math.cos(a) * r * FX, ZC + Math.sin(a) * r * 15.5, 2 + 2.8 * q(.618), .1 + .14 * q(.414), .55 * q(.732)]); }   // reparto fijo, sin gastar azar del mapa
  const _m = new THREE.Matrix4();
  const planeAt = t => { if (t < TA) { const u = t / TA; return [XT - V0 * (TA - t), 58 * (1 - u) ** 1.35, .02 + .07 * u]; } if (t < TS) { const w = t - TA; return [XT + V0 * w - DEC * w * w / 2, 0, Math.max(0, .09 - w * .06)]; } if (t < GO) return [XS, 0, 0]; const w = t - GO; return [XS + .85 * w * w, 0, 0]; };
  const AWAY = 3000;
  function place(dt, rider) {
    const on = E.t >= 0, [x, y, p] = on ? planeAt(E.t) : [AWAY, 0, 0]; E.x = x; E.y = y;
    pb.place(x, ZC, HP, dt, rider, y); plane.set(0, x, ZC, HP, y, -p);
    TR.forEach((q, i) => { const X = on ? q.x : AWAY + 60 * (i + 1); q.b.place(X, q.z, q.yaw, dt, rider); q.set(X, q.z, q.yaw, 0); });
    const f = E.foam = on ? clamp((E.t - 21) / 7, 0, 1) * clamp((70 - E.t) / 9, 0, 1) : 0; foam.visible = f > .01;
    if (foam.visible) { FM.forEach(([a, b, r, h, k], i) => { const s = clamp((f - k * .6) / .4, .001, 1); foam.setMatrixAt(i, _m.makeScale(r * s, h, r * s).setPosition(a, h / 2 + .05, b)); }); foam.instanceMatrix.needsUpdate = true; }
  }
  const inFoam = s => E.foam > .3 && s.y < .6 && ((s.x - XS - 16) / (FX + 4)) ** 2 + ((s.z - ZC) / 18) ** 2 < 1;
  function emergency(dt, live, s) {
    if (E.t < 0) {
      if (J.t >= jumbo.end() - .1 && J.n % EVERY === 1 && E.last !== J.n) { E.last = J.n; E.t = 0; E.paid = false; E.slid = E.siren = 0; J.hold = true; for (const q of TR) { q.x = q.from; q.v = 0; }
        if (live && s.z > 534) { sfx('horn', s.x, 20, s.z); pop('EMERGENCIA EN LA PISTA', '#ff8a30'); } }
      return;
    }
    const near = s && Math.hypot(s.x - E.x, s.z - ZC) < 320; E.t += dt;
    for (const q of TR) {   // van a su puesto, esperan y se marchan; frenan si te tienen delante
      if (E.t < q.go) continue; const d = Math.sign(q.end - q.from), tgt = E.t < GO + (q.yaw > 0 ? 5 : 2) ? q.to : q.end, left = (tgt - q.x) * d;
      let v = Math.min(34, Math.sqrt(Math.max(0, 2 * 11 * left))); if (live) { const u = (s.x - q.x) * d - (q.yaw > 0 ? 0 : 4); if (u > 0 && Math.abs(s.z - q.z) < 3.2 && s.y < 2) v = Math.min(v, Math.max(0, u - 3) * 1.6); }
      q.v += clamp(v - q.v, -40 * dt, 14 * dt); q.x += d * Math.min(q.v * dt, Math.max(0, left));
    }
    if ((E.siren -= dt) <= 0 && E.t > 9 && E.t < 26) { E.siren = 2.4; if (near) sfx('siren', TR[0].x, 3, TR[0].z); }
    if (near) {
      if (E.t < 34 && Math.random() < .75) spawn(Math.random() < .3 && E.t < 28 ? 0xff7a20 : Math.random() < .5 ? 0x2a2a30 : 0x4a4a54, V(E.x + 1, E.y + 3.2, ZC - 5.4), V(E.t < TS ? -6 : rnd(-1, 1), rnd(3, 6), rnd(-1, 1)), rnd(1.2, 2.4), rnd(.7, 1.3), { drag: .6, grow: true });
      if (E.t > 20 && E.t < 33) for (const q of TR.slice(0, 2)) if (q.v < 6) for (let i = 0; i < 2; i++) spawn(0xffffff, V(q.x - 4, 4.1, q.z), V(rnd(-17, -10), rnd(5, 8), (q.z < ZC ? 1 : -1) * rnd(5, 10)), rnd(.9, 1.3), rnd(.25, .5), { g: 14, grow: true });
    }
    if (live) {
      if (inFoam(s) && s.drifting && s.grounded) { E.slid += dt; if (E.slid > 1 && !E.paid) { E.paid = true; showTrick('¡DERRAPE EN ESPUMA!', addCombo('ESPUMA', 500)); } }
      if (E.t > GO && E.x > 225 && (s.grind?.r === pb.bars[0] || (s.grounded && Math.abs(s.x - E.x) < 13 && Math.abs(s.z - ZC) < 11 && s.y > 2.5))) { s.grind = null; s.grounded = false; s.vy = 13; s.vx = -14; s.vz = -16; s.railCd = .8; showTrick('¡SALTO DEL AVIÓN!', addCombo('PARACAIDISTA', 800)); }
    }
    if (E.t > OUT) { E.t = -1; J.hold = false; }
  }

  // ================= CARRERA CONTRA EL AVIÓN =================
  const D = { st: 'libre', n: 0, t: 0, gap: 0, cd: 0, best: (() => { try { return +localStorage.getItem('driftflip.avion') || 0; } catch (e) { return 0; } })() };
  const NOSE = 22, CAR = 2.2, ROLL = jumbo.ROLL;
  const LG = canvas(320, 96); screen(LG.tex, [[DUEL.x0 + 4, 8.9, DUEL.z, -HP, 9.6, 2.9, .1], [DUEL.x0 + 4, 8.9, DUEL.z, HP, 9.6, 2.9, .1]]);
  const FG = canvas(320, 96); screen(FG.tex, [[DUEL.x1, 8.9, DUEL.z, -HP, 9.6, 2.9, .1], [DUEL.x1, 8.9, DUEL.z, HP, 9.6, 2.9, .1]]);
  let lgK = '', fgK = '';
  const sign2 = (C, a, b, col) => { const x = C.x; x.fillStyle = '#0b0c16'; x.fillRect(0, 0, 320, 96); x.fillStyle = col; x.fillRect(0, 0, 320, 5); x.fillRect(0, 91, 320, 5); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = '20px ' + FONT; x.fillText(a, 160, 25, 300); x.fillStyle = col; x.font = '36px ' + FONT; x.fillText(b, 160, 63, 300); C.tex.needsUpdate = true; };
  const untilRoll = () => J.hold ? OUT - E.t + ROLL : J.t < ROLL ? ROLL - J.t : jumbo.end() - J.t + ROLL;   // s hasta que el avión de carga arranca
  const inBox = s => s.grounded && s.y < .6 && Math.abs(s.x - DUEL.x0 + 1) < 5 && Math.abs(s.z - DUEL.z) < 4.6;
  function duel(dt, live, s) {
    D.cd = Math.max(0, D.cd - dt);
    if (!live) { if (D.st !== 'libre') { D.st = 'libre'; if (J.t < ROLL) J.race = false; } return; }
    const box = inBox(s), spd = Math.hypot(s.vx, s.vz);
    if (D.st === 'libre') {
      if (!box || D.cd > 0) return;
      if (J.y > 24 && !J.aboard && J.t < jumbo.end()) J.t = jumbo.end();   // ya se ha ido: que entre el siguiente sin hacerte esperar
      if (spd < 5 && J.t > 12.6 && J.t < ROLL - .5) { D.st = 'salida'; D.n = 4; J.race = true; J.t = Math.max(J.t, ROLL - 3.6); if (J.t > ROLL - 3) J.t = ROLL - 3.05; }
    } else if (D.st === 'salida') {
      const left = ROLL - J.t, n = Math.ceil(left);
      if (left > 0 && s.x > DUEL.x0 + 4.6) { D.st = 'libre'; D.cd = 3; J.race = false; showTrick('¡SALIDA FALSA!', null); sfx('lose'); return; }
      if (left > 0 && (!box || s.x < DUEL.x0 - 7)) { D.st = 'libre'; J.race = false; return; }
      if (n < D.n) { D.n = n; if (n > 0 && n < 4) { sfx('count', n); showTrick(String(n), null); } }
      if (left <= 0) { D.st = 'carrera'; D.t = -left; sfx('count', 0); showTrick('¡YA!', null); }
    } else if (D.st === 'carrera') {
      D.t += dt; const nose = J.x + NOSE, me = s.x + CAR; D.gap = me - nose;
      if (Math.abs(s.z - ZC) > 36 || s.x < DUEL.x0 - 12 || s.y > 25 || J.t < ROLL || D.t > 30) { D.st = 'libre'; D.cd = 2; pop('CARRERA ANULADA', '#fff'); return; }
      if (me >= DUEL.x1 || nose >= DUEL.x1) {
        const win = me >= nose, rec = win && (!D.best || D.t < D.best); D.st = 'libre'; D.cd = 2;
        if (rec) { D.best = D.t; try { localStorage.setItem('driftflip.avion', D.t.toFixed(3)); } catch (e) {} }
        if (win) { showTrick('¡GANAS AL AVIÓN!', addCombo('MÁS RÁPIDO QUE UN AVIÓN', rec ? 2500 : 1500)); pop((rec ? '¡RÉCORD! ' : '') + dec(D.t) + ' s', '#f2c230'); sfx('finish', 1); for (let i = 0; i < 40; i++) spawn([YEL, 0x40e8ff, RED, WHITE][i & 3], V(DUEL.x1 + rnd(-2, 2), rnd(2, 7), DUEL.z + rnd(-5, 5)), V(rnd(-4, 12), rnd(4, 11), rnd(-6, 6)), rnd(1, 1.8), rnd(.15, .3), { g: 12 }); }
        else { showTrick('HA GANADO EL AVIÓN', null); pop('TE SACA ' + Math.max(1, Math.round(-D.gap)) + ' M', '#fff'); sfx('finish', 9); }
      }
    }
  }

  // ================= PANEL DE SALIDAS =================
  const PN = canvas(640, 288); screen(PN.tex, BOARDS.flatMap(([x, y, z, ry, w, two]) => [[x, y, z, ry, w, w * RATIO, .27], ...(two ? [[x, y, z, ry + Math.PI, w, w * RATIO, .27]] : [])]));
  let pnK = '';
  function panel() {
    const u = untilRoll(), sq = squad.next(), tr = train.next(), G = '#6aff9a', A = '#ffc850', R = '#ff5a5a', rows = [
      ['AVIÓN DE CARGA', mmss(u), J.hold ? 'RETRASADO' : J.t < 12.5 ? 'LLEGANDO' : J.t < ROLL - 6 ? 'EMBARCANDO' : J.t < ROLL ? 'ÚLTIMA LLAMADA' : J.y < 2 ? 'DESPEGANDO' : 'EN HORA', J.hold ? R : J.t >= ROLL - 6 && J.t < ROLL ? R : J.t > 12.5 && J.t < ROLL ? G : A],
      ['ESCUADRILLA', mmss(sq.t), sq.now ? '¡SALTA YA!' : sq.t < 12 ? 'A LA TORRE' : 'EN HORA', sq.now ? G : sq.t < 12 ? R : A],
      ['TREN A LA CIUDAD', mmss(tr.t), tr.now ? 'EN EL ANDÉN' : 'EN HORA', tr.now ? G : A],
      ['CARRERA AL AVIÓN', D.best ? dec(D.best) : '--', D.st === 'carrera' ? 'EN CARRERA' : D.best ? 'TU RÉCORD' : 'PARA EN LA PARRILLA', D.st === 'carrera' ? R : '#7ae8ff']], foot = E.t >= 0 ? 'EMERGENCIA: PISTA CON ESPUMA' : 'BUEN VIAJE', blink = E.t >= 0 && (J.t + E.t) % 1 < .5;
    const k = rows.map(r => r.join()).join('|') + foot + blink; if (k === pnK) return; pnK = k;
    const x = PN.x; x.fillStyle = '#0a0b14'; x.fillRect(0, 0, 640, 288); x.fillStyle = '#f2c230'; x.fillRect(0, 0, 640, 50); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = '#0f0f1b'; x.font = '32px ' + FONT; x.fillText('SALIDAS', 20, 27); x.textAlign = 'right'; x.font = '16px ' + FONT; x.fillText('AEROPUERTO DRIFT FLIP', 620, 27);
    rows.forEach(([a, b, c, col], i) => { const y = 76 + i * 48; x.fillStyle = i & 1 ? '#10121f' : '#171a2c'; x.fillRect(0, y - 24, 640, 46); x.textAlign = 'left'; x.fillStyle = '#ffe8b0'; x.font = '21px ' + FONT; x.fillText(a, 20, y, 270); x.textAlign = 'right'; x.fillStyle = '#fff'; x.font = '26px ' + FONT; x.fillText(b, 392, y, 90); x.fillStyle = col; x.font = '19px ' + FONT; x.fillText(c, 620, y, 208); });
    x.fillStyle = E.t >= 0 ? (blink ? '#ff5a30' : '#8a2a1a') : '#1c2036'; x.fillRect(0, 248, 640, 40); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '18px ' + FONT; x.fillText(foot, 320, 269); PN.tex.needsUpdate = true;
  }
  let clock = 0;
  function signs(s) {
    if (!s || s.z < 534) return; panel();   // solo se repinta cerca, y si cambia algo
    if (s.z < 940) return; const wait = mmss(untilRoll()), st = D.st;
    const a = st === 'carrera' ? ['A FONDO', '¡YA!', '#6aff9a'] : st === 'salida' ? ['QUIETO...', String(Math.max(1, D.n)), '#ff5a5a'] : E.t >= 0 ? ['PISTA CERRADA', wait, '#ff8a30'] : J.t > 12.6 && J.t < ROLL - .5 ? ['CARRERA CONTRA EL AVIÓN', 'PARA AQUÍ', '#6aff9a'] : ['EL AVIÓN SALE EN', wait, '#ffc850'];
    if (a.join() !== lgK) { lgK = a.join(); sign2(LG, ...a); }
    const f = ['META', D.best ? dec(D.best) + ' s' : 'SIN RÉCORD', '#40e8ff']; if (f.join() !== fgK) { fgK = f.join(); sign2(FG, ...f); }
  }
  document.fonts?.ready.then(() => { pnK = lgK = fgK = ''; });
  place(0); panel(); sign2(LG, 'CARRERA CONTRA EL AVIÓN', 'PARA AQUÍ', '#6aff9a'); sign2(FG, 'META', 'SIN RÉCORD', '#40e8ff');

  return {
    D, E, untilRoll, trucks: TR, start: () => { E.t = 0; J.hold = true; J.t = jumbo.end(); E.paid = false; E.slid = 0; for (const q of TR) { q.x = q.from; q.v = 0; } },
    update(dt, live) { const s = S(); emergency(dt, live && !!s, s); place(dt, live ? s : null); duel(dt, live && !!s, s); if ((clock += dt) > .1) { clock = 0; signs(s); } },
    slip: s => E.foam > 0 && inFoam(s) ? 1 - .74 * E.foam : 1,   // agarre en la espuma
    hud: () => D.st === 'carrera' ? 'AVIÓN ' + (D.gap >= 0 ? '+' : '−') + Math.abs(Math.round(D.gap)) + ' M · ' + dec(D.t) : null,
    markers: () => [[DUEL.x0, DUEL.z, '#40e8ff'], ...(E.t >= 0 && E.t < OUT ? [[E.x, ZC, '#ff8a30']] : [])],
    jets: () => E.t >= 0 ? [{ x: E.x, z: ZC }] : [],
    snap(a) { a.push(E.t, ...TR.map(q => q.x)); }, show(w, i) { E.t = w[i]; TR.forEach((q, k) => { q.x = w[i + 1 + k]; }); place(0); return i + 1 + TR.length; },
  };
}
