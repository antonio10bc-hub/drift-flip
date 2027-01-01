// Drift Flip · los drones de CERO: vienen por oleadas mientras vuelas, pocos si paseas y más cuanto más rompas, se ponen delante y disparan misiles que te siguen. Un tonel a tiempo los devuelve; con la R los derribas (DISENO.md §30.9).
import * as THREE from 'three';
import { V } from '../core/vec.js';
import { clamp, rnd, TAU } from '../core/math.js';
import { S, LIVE } from '../game/state.js';
import { buildDrone } from './builder.js';

const HEAT = [0, 400, 1400, 3000, 5200, 8000], GAP = [90, 35, 26, 19, 14, 10], MAX = HEAT.length, COOL = 40, FIRST = 30, SLOT = [0, 1, -1, .5, -.5, 1.5], VMAX = 62, SLOW = 28, DAZE = 3.5, LOST = 75, AIM = .75, SHOT = 50, TURN = 1.5, LIFE = 6, NEAR = 9, HIT = 2.8, SIZE = 1.5, INK = 0x23232f, RED = 0xff1f3d, FIRE = [0xffffff, 0xffe070, 0xff9a2a, 0xff4a20];
// puntos de destrozos para que vengan 1, 2, 3… y s entre oleadas con cada enfado · s que tarda en pasársele si dejas de romper · s hasta la primera · a qué lado se pone cada uno · m/s, como mucho; m/s y s cuando metes el turbo, que los descoloca: en línea recta te escapas · m a los que los has despistado · s que avisa antes de disparar · su misil: m/s, rad/s que gira y s que dura · m a los que lo devuelve un tonel y a los que te da

function cero({ THREE: T, TAU: A, PI, box, two, four, hub, spin, jet, beam, plate, duct, blades, ring, glow, cyl, lite }) {   // negro y rojo, con un ojo delante
  const P = [[0, 2.3], [1.05, .7], [.85, -1.7], [0, -1.1], [-.85, -1.7], [-1.05, .7]];
  plate(P, .5, INK, .5); plate(P.map(([x, z]) => [x * .62, z * .62 - .1]), .34, 0x3d3d50, .9); box(.24, .16, 1.5, RED, 0, 1.12, -.2); two(q => { lite(.1, .14, 1.1, RED, q * 1.02, .5, -.5); cyl(.13, .13, 1, 0xe8e8f0, q * .6, .18, 1, PI / 2); });
  cyl(.56, .56, .3, 0xf4f4ec, 0, .55, 1.72, PI / 2, 0, 20); glow(new T.SphereGeometry(.44, 14, 10).translate(0, .55, 1.84), RED);
  four((x, z) => { beam([x * .7, .5, z * .8], [x * 1.95, .66, z * 1.6], .34, .22, INK); hub(x * 2.1, .7, z * 1.75, 0, 0, 0, () => { duct(.95, .8, .34, RED); spin(() => { blades(3, .76, .2, 0xf4f4fa, RED, 0, .2, .1); cyl(.16, .16, .3, INK); }); jet(() => ring(.8, .1, 0xff5a3a, .35, -.16)); }); });
}

export function createFoes({ scene, grad, HULL, SOLID, GB, groundH, TOP, spawn, dustRing, AU, pop, score, rolling, hurt, DX }) {
  const red = new THREE.MeshToonMaterial({ color: RED, gradientMap: grad }), dark = new THREE.MeshToonMaterial({ color: INK, gradientMap: grad });
  const all = new THREE.Group(); all.visible = false; all.userData.noMini = true; scene.add(all);
  const ships = [], shots = Array.from({ length: 8 }, () => {
    const g = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(.5, .5, 1.5), dark), b = new THREE.Mesh(new THREE.ConeGeometry(.38, .7, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2), red), c = new THREE.Mesh(new THREE.BoxGeometry(1.3, .1, .4), red), h = new THREE.Mesh(new THREE.BoxGeometry(.64, .64, 1.66), HULL);
    b.position.z = 1.1; c.position.z = -.6; g.add(a, b, c, h); g.visible = false; all.add(g); return { g, p: g.position, v: V(), on: false, t: 0, back: null, past: false };
  });
  const near = [], q = V(), to = V();
  let n = 0, size = 0, heat = 0, had = DX.all, still = 0, more = 0, wait = FIRST, fireT = 2, beep = 0, lost = 0, daze = 0, met = false;
  const box = (x, y, z, m = 0) => { for (const b of GB.near(x, z, near)) if (y < b.h + m && y > (b.y0 || 0) - m && Math.abs(x - b.x) <= b.hw + m && Math.abs(z - b.z) <= b.hd + m) return b; return null; };
  const live = () => ships.filter(s => s.on);
  function make() {
    while (ships.length < MAX) {
      const M = buildDrone(cero, { X: 1.386, hl: 2.395, h: 1.3 }, SOLID, HULL), g = new THREE.Group(), eye = new THREE.Mesh(new THREE.SphereGeometry(.5, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85, depthWrite: false, fog: false }));
      for (const a of M.arms) a.position.copy(a.userData.at); eye.position.set(0, .55, 1.9); eye.visible = false; g.add(M.frame, ...M.arms, eye); g.scale.setScalar(SIZE); g.visible = false; all.add(g);
      ships.push({ g, eye, spins: M.arms.flatMap(a => a.userData.spins), p: V(), v: V(), on: false, aim: 0, ph: ships.length * 1.9, i: 0 });
    }
  }
  function boom(p, k = 1) {
    AU.sfx('explo', p.x, p.y, p.z); for (let i = 0; i < 26 * k; i++) spawn(FIRE[i % 4], p, V(rnd(-1, 1), rnd(-.5, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(6, 20) * k), rnd(.3, .7), rnd(.5, 1.2) * k, { basic: true, drag: 3 });
    for (let i = 0; i < 8 * k; i++) spawn(i % 2 ? 0xb8b4ac : 0x6a6872, p, V(rnd(-4, 4), rnd(1, 6), rnd(-4, 4)), rnd(1, 2), rnd(1, 2.2) * k, { drag: 1.6, grow: true });
  }
  const level = () => { let l = 0; while (l + 1 < MAX && heat >= HEAT[l + 1]) l++; return l; };
  function join(i) {   // uno más, que llega de frente desde lejos
    const s = ships[i], fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), l = SLOT[i] * 24; s.on = s.g.visible = true; s.i = i; s.aim = 0; n++; size++;
    s.p.set(S.x + fx * 130 - fz * l, Math.min(TOP, S.y + 50), S.z + fz * 130 + fx * l); s.v.set(0, 0, 0); s.g.position.copy(s.p);
  }
  function call() {
    make(); n = size = 0; fireT = 3.2; lost = 0; met = false; for (let i = 0; i <= level(); i++) join(i);
    AU.sfx('alerta', 0); pop(n > 1 ? '¡CERO TE MANDA SUS DRONES!' : '¡CERO TE MANDA UN DRON!', '#ff4257');
  }
  function anger(dt) {   // lo que rompes volando lo enfada; si paras, se le va pasando
    const d = DX.all - had; had = DX.all; const l0 = level(); if (d > 0) { heat = Math.min(HEAT[MAX - 1] * 1.3, heat + d); still = 0; } else if ((still += dt) > 6) heat *= Math.exp(-dt / COOL);
    const l = level(); if (l > l0 && !n) wait = Math.min(wait, 4);
    if (n && size <= l && (more -= dt) <= 0) { const i = ships.findIndex(s => !s.on); if (i >= 0) { more = 1.2; join(i); AU.sfx('alerta', 0); pop('¡CERO MANDA MÁS DRONES!', '#ff4257'); } }   // refuerzos en plena oleada
  }
  function stop(w = GAP[0]) { for (const s of ships) { if (s.on) for (let i = 0; i < 8; i++) spawn(RED, s.p, V(rnd(-5, 5), rnd(-3, 6), rnd(-5, 5)), .4, .3, { basic: true }); s.on = s.g.visible = false; } for (const m of shots) m.on = m.g.visible = false; n = 0; wait = w; }
  function kill(s, how) {
    if (!s.on) return; s.on = s.g.visible = false; n--; boom(s.p, 1.5); S.trauma = Math.min(1, S.trauma + .2); score(how, how === 'MISIL DEVUELTO' ? 500 : 300);
    if (n === 0) { const pts = 300 * size; LIVE.score += pts; pop('¡OLEADA SUPERADA! +' + pts, '#ffe070'); AU.sfx('clean'); for (const m of shots) m.on = m.g.visible = false; heat *= .6; wait = GAP[level()]; hurt(null); }
  }
  function shoot(s) {
    const m = shots.find(o => !o.on); if (!m) return; m.on = m.g.visible = true; m.t = LIFE; m.back = null; m.past = false;
    m.v.set(S.x - s.p.x, S.y + .6 - s.p.y, S.z - s.p.z).normalize(); m.p.copy(s.p).addScaledVector(m.v, 4); m.v.multiplyScalar(SHOT); AU.sfx('misil', s.p.x, s.p.y, s.p.z);
  }
  const clear = s => { q.set(S.x, S.y + .8, S.z).sub(s.p); const d = q.length(), k = Math.ceil(d / 4); for (let i = 1; i < k; i++) if (box(s.p.x + q.x * i / k, s.p.y + q.y * i / k, s.p.z + q.z * i / k)) return false; return true; };
  function fly(s, dt) {
    const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), t = LIVE.simT + s.ph, back = s.i > 2, l = SLOT[s.i] * 13 + Math.sin(t * .9) * 4, d = (back ? 54 : 38) + (s.i % 2) * 7 + Math.sin(t * .6) * 5; let y = S.y + (back ? 11 : 4) + Math.sin(t * 1.4) * 2.5;
    to.set(S.x + fx * d - fz * l, y, S.z + fz * d + fx * l); if (box(to.x, y, to.z, 3)) to.set(S.x + fx * d, y, S.z + fz * d);   // en una calle estrecha se ponen por el medio
    const b = box(s.p.x, s.p.y, s.p.z, 2.5) || box(s.p.x + s.v.x * .4, s.p.y, s.p.z + s.v.z * .4, 2.5) || box(to.x, y, to.z, 2.5); if (b) y = b.h + 6;   // y los edificios los salta por encima
    y = clamp(y, groundH(s.p.x, s.p.z, s.p.y) + 4, TOP - 2);
    to.set((to.x - s.p.x) * 1.5 + S.vx, 0, (to.z - s.p.z) * 1.5 + S.vz); const v = Math.hypot(to.x, to.z); const top = daze > 0 ? SLOW : VMAX; if (v > top) to.multiplyScalar(top / v); to.y = clamp((y - s.p.y) * 2.5, -26, b ? 48 : 26);
    s.v.lerp(to, Math.min(1, dt * 2.6)); s.p.addScaledVector(s.v, dt);
    if (s.aim > 0 && (s.aim -= dt) <= 0) shoot(s);
  }
  function guide(m, x, y, z, rate, sp, dt) {   // gira hacia un punto, pero solo hasta cierto ritmo: por eso se le puede esquivar
    q.set(x, y, z).sub(m.p).normalize(); to.copy(m.v).normalize(); const a = to.angleTo(q); if (a > 1e-3) to.lerp(q, Math.min(1, rate * dt / a)).normalize(); m.v.copy(to).multiplyScalar(sp);
  }
  function step(dt, calm) {   // calm: todavía no es momento (primer vuelo, montándose: lo que se lleve por delante aún es cosa del coche)
    if (calm) had = DX.all; anger(dt); if (!n) { if (!calm && (wait -= dt) <= 0) call(); }
    else {
      daze = S.boost > 0 ? DAZE : daze - dt; let min = 1e9; for (const s of ships) if (s.on) { fly(s, dt); min = Math.min(min, Math.hypot(s.p.x - S.x, s.p.z - S.z)); }
      if (min < 60) met = true; if ((lost = met && min > LOST ? lost + dt : 0) > .6) { heat *= .5; stop(Math.max(20, GAP[level()])); pop('LOS HAS DESPISTADO', '#8ad8f0'); hurt(null); return; }
      if ((fireT -= dt) <= 0) { const L = live().filter(s => s.p.distanceTo(q.set(S.x, S.y, S.z)) < 95 && (s.p.x - S.x) * Math.sin(S.yaw) + (s.p.z - S.z) * Math.cos(S.yaw) > 8 && clear(s)), s = L[Math.random() * L.length | 0]; if (s) { s.aim = AIM; AU.sfx('alerta', 1); fireT = Math.max(1.3, 3.6 - n * .42); } else fireT = .3; }
    }
    let close = 1e9;
    for (const m of shots) {
      if (!m.on) continue; const d = Math.hypot(S.x - m.p.x, S.y + .6 - m.p.y, S.z - m.p.z); m.t -= dt;
      if (m.back) { if (!m.back.on) m.back = live()[0] || null; if (m.back) { guide(m, m.back.p.x, m.back.p.y + .6, m.back.p.z, 7, 92, dt); if (m.p.distanceTo(m.back.p) < 4.5) { m.on = m.g.visible = false; kill(m.back, 'MISIL DEVUELTO'); continue; } } }
      else if (m.past) { /* ya te ha pasado: sigue recto */ }
      else {
        close = Math.min(close, d); guide(m, S.x, S.y + .6, S.z, TURN, SHOT, dt); if ((S.x - m.p.x) * m.v.x + (S.y + .6 - m.p.y) * m.v.y + (S.z - m.p.z) * m.v.z < 0) { m.past = true; m.t = Math.min(m.t, 1); }
        if (d < NEAR && rolling()) {   // el tonel lo devuelve
          m.back = live().sort((a, b) => a.p.distanceTo(m.p) - b.p.distanceTo(m.p))[0] || null; m.past = true; m.t = 4; if (!m.back) m.v.multiplyScalar(-1); AU.sfx('holoZap', m.p.x, m.p.y, m.p.z); S.trauma = Math.min(1, S.trauma + .25);
          for (let i = 0; i < 16; i++) spawn(i % 2 ? 0x8fe8ff : 0xffffff, m.p, V(rnd(-12, 12) + S.vx, rnd(-8, 12), rnd(-12, 12) + S.vz), rnd(.2, .45), rnd(.2, .45), { basic: true });
        } else if (d < HIT) { m.on = m.g.visible = false; boom(m.p); hurt(m.v); if (!n) return; continue; }
      }
      m.p.addScaledVector(m.v, dt); if (m.t <= 0 || box(m.p.x, m.p.y, m.p.z) || m.p.y <= Math.max(0, groundH(m.p.x, m.p.z, m.p.y + .5))) { m.on = m.g.visible = false; boom(m.p, .7); continue; }
      spawn(m.back ? 0x8fe8ff : 0xff3a2a, m.p, V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)), .3, .55, { basic: true }); spawn(0x6a6872, m.p, V(rnd(-.5, .5), rnd(0, .8), rnd(-.5, .5)), rnd(.5, .9), .4, { drag: 1, grow: true });
    }
    if (close < 75) { if ((beep -= dt) <= 0) { beep = clamp(close / 75 * .4, .07, .4); AU.sfx('alerta', 2); } } else beep = 0;
    danger = close;
  }
  let danger = 1e9;   // a cuánto está el misil más cercano
  return {
    step, stop, call, kill, get n() { return n; }, get heat() { return heat; }, get ships() { return live(); }, get shots() { return shots.filter(m => m.on); }, get close() { return n && danger < 75 ? danger : 0; },
    wait(t) { had = DX.all; if (!n) wait = Math.max(wait, t); }, calm() { heat = 0; },   // al montarse: lo roto conduciendo no cuenta · derribado: se le pasa
    target(from, yaw) {   // el que tienes delante, para la mira
      let best = null, a = .93; for (const s of ships) { if (!s.on) continue; q.copy(s.p).sub(from); const d = q.length(), c = (q.x * Math.sin(yaw) + q.z * Math.cos(yaw)) / d; if (d < 170 && c > a && clear(s)) { a = c; best = s; } } return best;
    },
    hit(p, r) { for (const s of ships) if (s.on && s.p.distanceToSquared(p) < r * r) { kill(s, 'DRON DERRIBADO'); return true; } return false; },
    blast(p, r) { for (const s of ships) if (s.on && s.p.distanceTo(p) < r) kill(s, 'DRON DERRIBADO'); },
    hide() { all.visible = false; },
    draw(dt) {
      all.visible = true; const e = Math.min(1, dt * 14);
      for (const s of ships) {
        if (!s.on) continue; const o = s.g; o.position.addScaledVector(s.v, dt).lerp(s.p, e); o.rotation.order = 'YXZ'; o.rotation.y = Math.atan2(S.x - o.position.x, S.z - o.position.z); const c = Math.cos(o.rotation.y), d = Math.sin(o.rotation.y);
        o.rotation.x = clamp((s.v.x * d + s.v.z * c) * .008, -.45, .45); o.rotation.z = clamp((s.v.x * c - s.v.z * d) * -.012, -.5, .5); s.spins.forEach((r, i) => { r.o.rotation.y = (i % 2 ? 1 : -1) * LIVE.simT * 31 % TAU; });
        s.eye.visible = s.aim > 0; if (s.aim > 0) s.eye.scale.setScalar(1 + (1 - s.aim / AIM) * 2.2 + Math.sin(LIVE.simT * 60) * .15);
      }
      for (const m of shots) if (m.on) m.g.lookAt(q.copy(m.p).add(m.v));
    },
  };
}
