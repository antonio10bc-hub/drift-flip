// Drift Flip · los drones de CERO: vienen por oleadas mientras vuelas, solo si rompes algo y más cuanto más rompas, hasta el gigante, se ponen delante y disparan misiles que te siguen. Un tonel a tiempo los devuelve; con la R los derribas (DISENO.md §30.9).
import * as THREE from 'three';
import { V } from '../core/vec.js';
import { clamp, rnd, TAU } from '../core/math.js';
import { S, LIVE } from '../game/state.js';
import { buildDrone } from './builder.js';

const HIGH = [4, -3, 7, 11, 13, -6, 2, 9];   // m sobre ti a los que se pone cada uno
const HEAT = [0, 100, 600, 1700, 3200, 5200, 8000], GAP = [20, 20, 18, 15, 12, 10, 10], TOPL = HEAT.length - 1, MANY = [0, 2, 3, 5, 6, 8, 4], MAX = 8, COOL = 40, SLOT = [0, 1, -1, .5, -.5, 1.6, -1.6, 0, 0], HP = 2, DODGE = { small: [34, .7, 1.7], big: [64, .4, 3.5], t: .36, v: 40 }, BOSS = { size: 9.5, hp: 40, r: 15, cy: 6, far: 82, slow: 14 }, VMAX = 62, SLOW = 28, DAZE = 3.5, LOST = 75, AIM = .75, SHOT = 50, TURN = 1.5, LIFE = 6, NEAR = 9, HIT = 2.8, SIZE = 1.5, INK = 0x23232f, RED = 0xff1f3d, FIRE = [0xffffff, 0xffe070, 0xff9a2a, 0xff4a20];
// puntos de destrozos de cada nivel de enfado (6, el gigante), s entre oleadas y cuántos drones pequeños vienen · s que tarda en pasársele si dejas de romper · a qué lado se pone cada uno · impactos que aguanta uno pequeño · esquivar: m a los que ve tu misil, con qué frecuencia y s hasta el siguiente; s que dura y m/s · el gigante: tamaño, vida, m a los que le das, altura de su centro, a cuánto se pone y m/s cuando metes el turbo · m/s, como mucho; m/s y s cuando metes el turbo, que los descoloca: en línea recta te escapas · m a los que los has despistado · s que avisa antes de disparar · su misil: m/s, rad/s que gira y s que dura · m a los que lo devuelve un tonel y a los que te da

function cero({ THREE: T, TAU: A, PI, box, two, four, hub, spin, jet, beam, plate, duct, blades, ring, glow, cyl, lite }) {   // negro y rojo, con un ojo delante
  const P = [[0, 2.3], [1.05, .7], [.85, -1.7], [0, -1.1], [-.85, -1.7], [-1.05, .7]];
  plate(P, .5, INK, .5); plate(P.map(([x, z]) => [x * .62, z * .62 - .1]), .34, 0x3d3d50, .9); box(.24, .16, 1.5, RED, 0, 1.12, -.2); two(q => { lite(.1, .14, 1.1, RED, q * 1.02, .5, -.5); cyl(.13, .13, 1, 0xe8e8f0, q * .6, .18, 1, PI / 2); });
  cyl(.56, .56, .3, 0xf4f4ec, 0, .55, 1.72, PI / 2, 0, 20); glow(new T.SphereGeometry(.44, 14, 10).translate(0, .55, 1.84), RED);
  four((x, z) => { beam([x * .7, .5, z * .8], [x * 1.95, .66, z * 1.6], .34, .22, INK); hub(x * 2.1, .7, z * 1.75, 0, 0, 0, () => { duct(.95, .8, .34, RED); spin(() => { blades(3, .76, .2, 0xf4f4fa, RED, 0, .2, .1); cyl(.16, .16, .3, INK); }); jet(() => ring(.8, .1, 0xff5a3a, .35, -.16)); }); });
}

export function createFoes({ scene, camera, grad, HULL, SOLID, GB, groundH, TOP, spawn, dustRing, AU, pop, score, rolling, hurt, DX }) {
  const red = new THREE.MeshToonMaterial({ color: RED, gradientMap: grad }), dark = new THREE.MeshToonMaterial({ color: INK, gradientMap: grad });
  const all = new THREE.Group(); all.visible = false; all.userData.noMini = true; scene.add(all);
  const ships = [], shots = Array.from({ length: 12 }, () => {
    const g = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(.5, .5, 1.5), dark), b = new THREE.Mesh(new THREE.ConeGeometry(.38, .7, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2), red), c = new THREE.Mesh(new THREE.BoxGeometry(1.3, .1, .4), red), h = new THREE.Mesh(new THREE.BoxGeometry(.64, .64, 1.66), HULL);
    b.position.z = 1.1; c.position.z = -.6; g.add(a, b, c, h); g.visible = false; all.add(g); return { g, p: g.position, v: V(), on: false, t: 0, back: null, past: false };
  });
  // ondas: un aro que se abre mirando a la cámara, en golpes, llegadas y derribos
  const ringG = new THREE.RingGeometry(.86, 1, 40), rings = Array.from({ length: 10 }, () => { const o = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); o.visible = false; all.add(o); return { o, t: 0, d: 1, r: 1 }; });
  function ring(p, c, r, d = .45) { const k = rings.find(k => k.t <= 0); if (!k) return; k.t = k.d = d; k.r = r; k.o.position.copy(p); k.o.material.color.setHex(c); k.o.visible = true; }
  const mid = s => V(s.p.x, s.p.y + s.cy, s.p.z);
  const near = [], q = V(), to = V();
  let n = 0, size = 0, heat = 0, had = DX.all, still = 0, more = 0, due = false, wait = 4, fireT = 2, beep = 0, lost = 0, daze = 0, met = false;
  const box = (x, y, z, m = 0) => { for (const b of GB.near(x, z, near)) if (y < b.h + m && y > (b.y0 || 0) - m && Math.abs(x - b.x) <= b.hw + m && Math.abs(z - b.z) <= b.hd + m) return b; return null; };
  const live = () => ships.filter(s => s.on);
  function make() {
    while (ships.length <= MAX) {   // el último, el gigante
      const big = ships.length === MAX, M = buildDrone(cero, { X: 1.386, hl: 2.395, h: 1.3 }, SOLID, HULL), g = new THREE.Group(), eye = new THREE.Mesh(new THREE.SphereGeometry(.5, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85, depthWrite: false, fog: false }));
      for (const a of M.arms) a.position.copy(a.userData.at); eye.position.set(0, .55, 1.9); eye.visible = false; g.add(M.frame, ...M.arms, eye); g.scale.setScalar(big ? BOSS.size : SIZE); g.visible = false; all.add(g);
      ships.push({ g, eye, spins: M.arms.flatMap(a => a.userData.spins), p: V(), v: V(), on: false, aim: 0, ph: ships.length * 1.9, i: ships.length, boss: big, hp: 0, flash: 0, vol: 0, vt: 0, back: 0, back0: 0, dg: 0, dc: 0, dd: 1, fall: 0, spin: 0, cy: big ? BOSS.cy : .8 });
    }
  }
  function boom(p, k = 1) {
    AU.sfx('explo', p.x, p.y, p.z); for (let i = 0; i < 26 * k; i++) spawn(FIRE[i % 4], p, V(rnd(-1, 1), rnd(-.5, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(6, 20) * k), rnd(.3, .7), rnd(.5, 1.2) * k, { basic: true, drag: 3 });
    for (let i = 0; i < 8 * k; i++) spawn(i % 2 ? 0xb8b4ac : 0x6a6872, p, V(rnd(-4, 4), rnd(1, 6), rnd(-4, 4)), rnd(1, 2), rnd(1, 2.2) * k, { drag: 1.6, grow: true });
  }
  const level = () => { let l = 0; while (l < TOPL && heat >= HEAT[l + 1]) l++; return l; };
  // por dónde entran: cada uno por un sitio distinto, y solo si no hay un edificio en medio; si no, por el siguiente. Por arriba siempre se puede
  const DOORS = ['side', 'low', 'back', 'top', 'side', 'back', 'low']; let door = Math.random() * 7 | 0, hand = 1;
  function enter(s) {
    const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), g = groundH(S.x, S.z, S.y), m = s.boss ? 12 : 3, k = s.boss ? 1.5 : 1, far = s.boss ? BOSS.far : 42;
    const at = (f, l, y) => V(S.x + fx * f - fz * l, y, S.z + fz * f + fx * l), alone = a => ships.every(o => o === s || !o.on || o.p.distanceTo(a) > 9); hand = Math.random() < .5 ? -1 : 1; s.back = 0;
    for (let j = 0; j < DOORS.length; j++) {
      const d = DOORS[door++ % DOORS.length]; if (d === 'top') break; if ((d === 'back' && s.boss) || (d === 'low' && S.y - g < 22 * k)) continue;
      for (let h = 0; h < 4; h++) {   // por un lado o por el otro
        hand = -hand; const w = rnd(8, 34), a = d === 'side' ? at(far + rnd(-8, 14), hand * 95 * k, S.y + rnd(-8, 8)) : d === 'back' ? at(rnd(-62, -46), hand * 16, S.y + 3) : at(far + rnd(8, 30), hand * w, 0), b = d === 'side' ? at(far, hand * 14, S.y) : d === 'back' ? at(20, hand * 16, S.y + 3) : a;
        a.y = Math.max(d === 'low' ? 0 : a.y, groundH(a.x, a.z, S.y) + 4 * k); let ok = alone(a); for (let u = 0; u < 1.01 && ok; u += .125) ok = !box(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u, m); if (!ok) continue;
        s.p.copy(a); if (d === 'back') s.back = hand; if (d === 'low') s.v.y = 26; return d;
      }
    }
    s.p.copy(at(130, SLOT[s.i] * 24, Math.min(TOP, S.y + 50))); return 'top';
  }
  function join(i) {   // uno más
    const s = ships[i]; s.on = s.g.visible = true; s.aim = s.vol = s.flash = 0; s.dg = s.dc = s.fall = s.spin = 0; s.hp = s.boss ? BOSS.hp : HP; n++; if (!s.boss) size++;
    s.v.set(0, 0, 0); s.door = enter(s); s.g.position.copy(s.p); s.g.rotation.set(0, 0, 0);
    ring(s.p, RED, s.boss ? 46 : 12, s.boss ? 1 : .6); for (let k = 0; k < (s.boss ? 50 : 12); k++) spawn(k % 3 ? RED : 0xffffff, s.p, V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(s.boss ? 40 : 14), rnd(.3, .8), rnd(.3, s.boss ? 1.6 : .6), { basic: true, drag: 2 });
  }
  const giant = () => { join(MAX); AU.sfx('alerta', 0); AU.sfx('roar', ships[MAX].p.x, ships[MAX].p.y, ships[MAX].p.z); S.trauma = Math.min(1, S.trauma + .5); pop('¡EL DRON GIGANTE DE CERO!', '#ff4257'); };
  function call() {
    make(); const l = level(); n = size = 0; fireT = 3.2; lost = 0; met = due = false; for (let i = 0; i < (MANY[l] || 1); i++) join(i); if (l === TOPL) { giant(); return; }
    AU.sfx('alerta', 0); pop(n > 1 ? '¡CERO TE MANDA SUS DRONES!' : '¡CERO TE MANDA UN DRON!', '#ff4257');
  }
  function anger(dt) {   // lo que rompes volando lo enfada; si paras, se le va pasando. Con el gigante delante no cambia
    const d = DX.all - had; had = DX.all; if (n && ships[MAX].on) return;
    const l0 = level(); if (d > 0) { heat = Math.min(HEAT[TOPL] * 1.1, heat + d); still = 0; due = true; } else if ((still += dt) > 6) heat *= Math.exp(-dt / COOL);
    const l = level(); if (l > l0 && !n) wait = Math.min(wait, 4);
    if (n && l === TOPL) giant();
    else if (n && size < MANY[l] && (more -= dt) <= 0) { const i = ships.findIndex(s => !s.on && !s.boss && s.fall <= 0); if (i >= 0) { more = .8; join(i); AU.sfx('alerta', 0); pop('¡CERO MANDA MÁS DRONES!', '#ff4257'); } }   // refuerzos en plena oleada
  }
  function stop(w = GAP[0]) { for (const k of rings) { k.t = 0; k.o.visible = false; } for (const s of ships) { if (s.on) for (let i = 0; i < 8; i++) spawn(RED, s.p, V(rnd(-5, 5), rnd(-3, 6), rnd(-5, 5)), .4, .3, { basic: true }); s.on = s.g.visible = false; s.fall = 0; } for (const m of shots) m.on = m.g.visible = false; n = 0; wait = w; due = false; }
  function kill(s, how, dmg = 1) {
    if (!s.on) return;
    if ((s.hp -= dmg) > 0) {   // tocado: destello, onda y chispas
      const p = mid(s); s.flash = .14; boom(p, s.boss ? .8 : .5); ring(p, 0xffe070, s.boss ? 20 : 7, .3); for (let i = 0; i < 14; i++) spawn(i % 2 ? 0xffffff : 0xffe070, p, V(rnd(-24, 24), rnd(-10, 26), rnd(-24, 24)), rnd(.25, .5), rnd(.15, .35), { basic: true, g: 30 }); return;
    }
    s.on = false; n--; s.aim = s.vol = 0; s.spin = rnd(5, 9) * (Math.random() < .5 ? -1 : 1);   // cae dando vueltas y revienta al final (wreck)
    if (s.boss) { heat = 0; s.fall = 1.7; s.spin *= .16; boom(mid(s), 2); ring(mid(s), 0xffffff, 40, .6); AU.sfx('exploG', s.p.x, s.p.y, s.p.z); S.trauma = 1; LIVE.hitstop = Math.max(LIVE.hitstop || 0, .12); score('DRON GIGANTE', 3000); for (const o of ships) if (o.on) kill(o, 'DRON DERRIBADO', 99); return end(); }
    s.fall = how === 'MISIL DEVUELTO' ? .05 : rnd(.7, 1.2); boom(mid(s), 1); ring(mid(s), 0xff9a2a, 11);
  }
  function end() {
    if (n === 0 && size) { const pts = 300 * size * (heat ? 1 : 5); LIVE.score += pts; pop('¡OLEADA SUPERADA! +' + pts, '#ffe070'); AU.sfx('clean'); for (const m of shots) m.on = m.g.visible = false; heat *= .85; wait = GAP[level()]; size = 0; due = false; hurt(null); }
  }
  function wreck(s, dt) {   // derribado: cae en barrena echando humo
    s.fall -= dt; s.v.y -= 26 * dt; s.v.multiplyScalar(Math.exp(-.5 * dt)); s.p.addScaledVector(s.v, dt); const p = mid(s), w = s.boss ? 9 : 1;
    for (let i = 0; i < (s.boss ? 3 : 1); i++) { spawn(FIRE[1 + Math.random() * 3 | 0], V(p.x + rnd(-w, w), p.y + rnd(-w, w) * .4, p.z + rnd(-w, w)), V(0, rnd(2, 6), 0), .35, rnd(.5, 1) * (s.boss ? 2.6 : 1), { basic: true }); spawn(0x4a4852, p, V(rnd(-2, 2), rnd(2, 5), rnd(-2, 2)), rnd(.9, 1.6), rnd(.6, 1.1) * (s.boss ? 3 : 1), { drag: 1, grow: true }); }
    if (s.boss && (s.vt -= dt) <= 0) { s.vt = .17; const o = V(p.x + rnd(-9, 9), p.y + rnd(-4, 5), p.z + rnd(-9, 9)); boom(o, 1.1); ring(o, 0xffe070, 12, .35); S.trauma = Math.min(1, S.trauma + .12); }
    if (s.fall > 0 && p.y > groundH(p.x, p.z, p.y) + 1) return;
    s.fall = 0; s.g.visible = false; boom(p, s.boss ? 3.4 : 1.5); ring(p, 0xff9a2a, s.boss ? 60 : 13, s.boss ? .9 : .45); if (s.boss) { ring(p, 0xffffff, 36, .6); dustRing(p.x, groundH(p.x, p.z, p.y), p.z, 34, 30, 2); AU.sfx('exploG', p.x, p.y, p.z); S.trauma = 1; }
  }
  function dodge(s, v) {   // ha visto tu misil: a veces se aparta de golpe, dando un tonel. Devuelve si lo ha logrado
    const [, luck, cool] = s.boss ? DODGE.big : DODGE.small; if (s.dc > 0 || Math.random() > luck) return false; s.dc = cool; s.dg = DODGE.t * (s.boss ? 1.5 : 1); const h = Math.hypot(v.x, v.z) || 1; s.dx = -v.z / h; s.dz = v.x / h; s.dd = Math.random() < .5 ? -1 : 1;
    const f = s.boss ? 20 : 9, free = d => !box(s.p.x + s.dx * f * d, s.p.y, s.p.z + s.dz * f * d, 2); if (!free(s.dd) && free(-s.dd)) s.dd *= -1; AU.sfx('whoosh', s.p.x, s.p.y, s.p.z); ring(mid(s), 0x8fe8ff, s.boss ? 18 : 6, .3); return true;
  }
  function shoot(s) {
    const m = shots.find(o => !o.on); if (!m) return; m.on = m.g.visible = true; m.t = LIFE; m.back = null; m.past = false;
    m.v.set(S.x - s.p.x, S.y + .6 - s.p.y - (s.boss ? s.cy : 0), S.z - s.p.z).normalize(); m.p.copy(s.p).addScaledVector(m.v, s.boss ? 19 : 4); if (s.boss) { m.p.y += s.cy; m.p.x += Math.cos(S.yaw) * (s.vol - 1) * 4; m.p.z -= Math.sin(S.yaw) * (s.vol - 1) * 4; } m.v.multiplyScalar(SHOT); AU.sfx('misil', s.p.x, s.p.y, s.p.z); ring(m.p, 0xff5a3a, s.boss ? 9 : 4, .25);
    for (let i = 0; i < 9; i++) spawn(FIRE[i % 4], m.p, V(m.v.x * .2 + rnd(-6, 6), rnd(-5, 5), m.v.z * .2 + rnd(-6, 6)), .25, rnd(.3, .7), { basic: true });
  }
  const clear = s => { q.set(S.x, S.y + .8, S.z).sub(s.p); const d = q.length(), k = Math.ceil(d / 4); for (let i = 1; i < k; i++) if (box(s.p.x + q.x * i / k, s.p.y + q.y * i / k, s.p.z + q.z * i / k)) return false; return true; };
  function fly(s, dt) {
    const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), t = LIVE.simT + s.ph, back = s.i > 2, M = s.boss ? 12 : 2.5; let l = SLOT[s.i] * 17 + Math.sin(t * .9) * (s.boss ? 14 : 4); const d = (s.boss ? BOSS.far : back ? 54 : 38) + (s.i % 2) * 7 + Math.sin(t * .6) * 5; let y = S.y + (s.boss ? -14 : HIGH[s.i]) + Math.sin(t * 1.4) * 2.5;
    if (s.back) { const f = (s.p.x - S.x) * fx + (s.p.z - S.z) * fz; l = s.back * 16; y = S.y + 3; if (f > 0 && s.back0 < 0) AU.sfx('whoosh', s.p.x, s.p.y, s.p.z); s.back0 = f; if (f > 18) s.back = 0; }   // viene de atrás: te adelanta por un lado
    to.set(S.x + fx * d - fz * l, y, S.z + fz * d + fx * l); if (!s.boss && !s.back && box(to.x, y, to.z, 3)) to.set(S.x + fx * d, y, S.z + fz * d);   // en una calle estrecha se ponen por el medio
    const b = box(s.p.x, s.p.y, s.p.z, M) || box(s.p.x + s.v.x * .4, s.p.y, s.p.z + s.v.z * .4, M) || box(to.x, y, to.z, M); if (b) y = b.h + M + 3.5;   // y los edificios los salta por encima
    y = clamp(y, groundH(s.p.x, s.p.z, s.p.y) + (s.boss ? 10 : 4), TOP - 2);
    to.set((to.x - s.p.x) * 1.5 + S.vx, 0, (to.z - s.p.z) * 1.5 + S.vz); const v = Math.hypot(to.x, to.z); const top = daze > 0 ? s.boss ? BOSS.slow : SLOW : VMAX; if (v > top) to.multiplyScalar(top / v); to.y = clamp((y - s.p.y) * 2.5, -26, b ? 48 : 26);
    s.v.lerp(to, Math.min(1, dt * 2.6)); s.p.addScaledVector(s.v, dt); s.dc -= dt;
    if (s.dg > 0) { s.dg -= dt; const m = DODGE.v * s.dd * dt; s.p.x += s.dx * m; s.p.z += s.dz * m; spawn(0x8fe8ff, V(s.p.x + rnd(-2, 2), s.p.y + s.cy, s.p.z + rnd(-2, 2)), V(0, 0, 0), .3, s.boss ? 1.4 : .5, { basic: true }); }
    if (Math.random() < .35) spawn(RED, V(s.p.x + rnd(-1, 1), s.p.y + s.cy, s.p.z + rnd(-1, 1)), V(s.v.x * .2, -2, s.v.z * .2), .4, s.boss ? 1.3 : .35, { basic: true });   // estela
    if (s.aim > 0) { const a = rnd(0, TAU), w = s.boss ? 9 : 2.6, o = mid(s), x = Math.cos(a) * w, y2 = Math.sin(a) * w; spawn(0xffb0a0, V(o.x + fz * x - fx * w * .8, o.y + y2, o.z - fx * x - fz * w * .8), V(s.v.x - fz * x * 4, -y2 * 4, s.v.z + fx * x * 4), .24, s.boss ? .8 : .25, { basic: true }); }   // carga: chispas hacia el ojo
    if (!s.boss && s.hp < HP && Math.random() < .4) spawn(0x6a6872, mid(s), V(rnd(-1, 1), rnd(2, 5), rnd(-1, 1)), rnd(.7, 1.2), .7, { drag: 1, grow: true });
    if (s.aim > 0 && (s.aim -= dt) <= 0) { s.vol = s.boss ? 3 : 1; s.vt = 0; }
    if (s.vol > 0 && (s.vt -= dt) <= 0) { s.vol--; s.vt = .2; shoot(s); }   // el gigante dispara de tres en tres
    if (s.flash > 0) s.flash -= dt; if (s.boss && s.hp < BOSS.hp / 2 && Math.random() < .5) spawn(Math.random() < .3 ? 0xff9a2a : 0x6a6872, V(s.p.x + rnd(-5, 5), s.p.y + s.cy + rnd(0, 3), s.p.z + rnd(-5, 5)), V(rnd(-2, 2), rnd(3, 8), rnd(-2, 2)), rnd(.8, 1.6), rnd(1, 2.2), { drag: 1, grow: true });
  }
  function guide(m, x, y, z, rate, sp, dt) {   // gira hacia un punto, pero solo hasta cierto ritmo: por eso se le puede esquivar
    q.set(x, y, z).sub(m.p).normalize(); to.copy(m.v).normalize(); const a = to.angleTo(q); if (a > 1e-3) to.lerp(q, Math.min(1, rate * dt / a)).normalize(); m.v.copy(to).multiplyScalar(sp);
  }
  function step(dt, calm) {   // calm: todavía no es momento (primer vuelo, montándose: lo que se lleve por delante aún es cosa del coche)
    if (calm) had = DX.all; anger(dt); if (!n) { if (!calm && (wait -= dt) <= 0 && due && level()) call(); }
    else {
      daze = S.boost > 0 ? DAZE : daze - dt; let min = 1e9; for (const s of ships) if (s.on) { fly(s, dt); min = Math.min(min, s.boss && (s.p.x - S.x) * Math.sin(S.yaw) + (s.p.z - S.z) * Math.cos(S.yaw) > 0 ? 50 : Math.hypot(s.p.x - S.x, s.p.z - S.z)); }   // el gigante se pone lejos: solo cuenta si lo has dejado detrás
      if (min < 60) met = true; if ((lost = met && min > LOST ? lost + dt : 0) > .6) { heat *= .5; stop(Math.max(20, GAP[level()])); pop('LOS HAS DESPISTADO', '#8ad8f0'); hurt(null); return; }
      if ((fireT -= dt) <= 0) { const L = live().filter(s => s.p.distanceTo(q.set(S.x, S.y, S.z)) < 95 && (s.p.x - S.x) * Math.sin(S.yaw) + (s.p.z - S.z) * Math.cos(S.yaw) > 8 && clear(s)), s = L[Math.random() * L.length | 0]; if (s) { s.aim = AIM; AU.sfx('alerta', 1); fireT = Math.max(1.15, 3.4 - n * .34); } else fireT = .3; }
    }
    for (const s of ships) if (s.fall > 0) wreck(s, dt);
    for (const k of rings) if (k.t > 0 && (k.t -= dt) <= 0) k.o.visible = false;
    let close = 1e9;
    for (const m of shots) {
      if (!m.on) continue; const d = Math.hypot(S.x - m.p.x, S.y + .6 - m.p.y, S.z - m.p.z); m.t -= dt;
      if (m.back) { if (!m.back.on) m.back = live()[0] || null; if (m.back) { guide(m, m.back.p.x, m.back.p.y + m.back.cy, m.back.p.z, 7, 92, dt); if (m.p.distanceTo(m.back.p) < (m.back.boss ? BOSS.r : 4.5)) { m.on = m.g.visible = false; kill(m.back, 'MISIL DEVUELTO', 3); continue; } } }
      else if (m.past) { /* ya te ha pasado: sigue recto */ }
      else {
        close = Math.min(close, d); guide(m, S.x, S.y + .6, S.z, TURN, SHOT, dt); if ((S.x - m.p.x) * m.v.x + (S.y + .6 - m.p.y) * m.v.y + (S.z - m.p.z) * m.v.z < 0) { m.past = true; m.t = Math.min(m.t, 1); }
        if (d < NEAR && rolling()) {   // el tonel lo devuelve
          m.back = live().sort((a, b) => b.boss - a.boss || a.p.distanceTo(m.p) - b.p.distanceTo(m.p))[0] || null; m.past = true; m.t = 4; if (!m.back) m.v.multiplyScalar(-1); AU.sfx('holoZap', m.p.x, m.p.y, m.p.z); S.trauma = Math.min(1, S.trauma + .25);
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
    step, stop, call, kill, see(s, v, d) { const [far] = s.boss ? DODGE.big : DODGE.small; return d < far && s.on ? dodge(s, v) ? 1 : -1 : 0; },   // tu misil se acerca: 0, aún lejos · 1, esquivado · -1, le va a dar
    get level() { return level(); }, get boss() { const b = ships[MAX]; return b?.on ? Math.max(0, b.hp / BOSS.hp) : 0; }, get n() { return n; }, get heat() { return heat; }, set heat(v) { heat = v; due = true; }, get ships() { return live(); }, get shots() { return shots.filter(m => m.on); }, get close() { return n && danger < 75 ? danger : 0; },
    wait(t) { had = DX.all; if (!n) wait = t; }, calm() { heat = 0; },   // al montarse: lo roto conduciendo no cuenta · derribado: se le pasa
    target(from, yaw) {   // el que tienes delante, para la mira
      let best = null, a = .93; for (const s of ships) { if (!s.on) continue; q.copy(s.p).sub(from); const d = q.length(), c = (q.x * Math.sin(yaw) + q.z * Math.cos(yaw)) / d; if (d < 170 && c > a && clear(s)) { a = c; best = s; } } return best;
    },
    hit(p, r, look) { for (const s of ships) { if (!s.on) continue; q.set(s.p.x, s.p.y + s.cy, s.p.z); if (q.distanceTo(p) < (s.boss ? BOSS.r - 2 : r)) { if (!look) kill(s, 'DRON DERRIBADO'); return true; } } return false; },   // look: solo mirar
    blast(p, r) { for (const s of ships) if (s.on && s.p.distanceTo(p) < r + (s.boss ? 8 : 0)) kill(s, 'DRON DERRIBADO', 6); },
    hide() { all.visible = false; },
    draw(dt) {
      all.visible = true; const e = Math.min(1, dt * 14);
      for (const s of ships) {
        if (!s.on && s.fall <= 0) continue; const o = s.g;
        if (!s.on) { o.position.addScaledVector(s.v, dt).lerp(s.p, e); o.rotation.y += s.spin * dt; o.rotation.z += s.spin * .6 * dt; s.eye.visible = false; continue; }
        o.position.addScaledVector(s.v, dt).lerp(s.p, e); o.rotation.order = 'YXZ'; o.rotation.y = Math.atan2(S.x - o.position.x, S.z - o.position.z); const c = Math.cos(o.rotation.y), d = Math.sin(o.rotation.y);
        o.rotation.x = clamp((s.v.x * d + s.v.z * c) * .008, -.45, .45); o.rotation.z = clamp((s.v.x * c - s.v.z * d) * -.012, -.5, .5); if (s.dg > 0) o.rotation.z -= s.dd * (s.boss ? .6 * Math.sin(Math.PI * s.dg / DODGE.t / 1.5) : TAU * (1 - s.dg / DODGE.t)); s.spins.forEach((r, i) => { r.o.rotation.y = (i % 2 ? 1 : -1) * LIVE.simT * (s.boss ? 17 : 31) % TAU; });
        s.eye.visible = s.aim > 0 || s.flash > 0; if (s.flash > 0) s.eye.scale.setScalar(1.5); o.scale.setScalar((s.boss ? BOSS.size : SIZE) * (1 + Math.max(0, s.flash) * .6)); if (s.aim > 0) s.eye.scale.setScalar(1 + (1 - s.aim / AIM) * 2.2 + Math.sin(LIVE.simT * 60) * .15);
      }
      for (const k of rings) if (k.t > 0) { const u = 1 - k.t / k.d; k.o.quaternion.copy(camera.quaternion); k.o.scale.setScalar(k.r * (1 - (1 - u) ** 3)); k.o.material.opacity = (1 - u) ** 1.4; }
      for (const m of shots) if (m.on) m.g.lookAt(q.copy(m.p).add(m.v));
    },
  };
}
