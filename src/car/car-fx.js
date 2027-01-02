// Drift Flip · efectos del coche: neón de bajos, discos al rojo, faros escamoteables y humo, confeti o pompas de cada clase.
import * as THREE from 'three';
import { accentOf } from './car-colors.js';
import { clamp, rnd } from '../core/math.js';
import { V } from '../core/vec.js';
import { VMAX } from '../game/constants.js';
import { S, K, RACE, GR, LIVE } from '../game/state.js';

export function createCarFx({ scene, groundH, CAR, car, exL, exR, applyLights, zoneMsg, LATE }) {
  // ---- neón de bajos (charco de luz bajo el coche), color del neón según su modo, discos al rojo y faros escamoteables ----
  const ugTex = (() => { const N = 32, d = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = Math.hypot(x + .5 - N / 2, y + .5 - N / 2) / (N / 2), i = (y * N + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = r < .45 ? 230 : r < .72 ? 130 : r < .95 ? 50 : 0; }
    const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
  const ugM = new THREE.MeshBasicMaterial({ map: ugTex, color: 0x40e0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const UG = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 6).rotateX(-Math.PI / 2), ugM); UG.visible = false; UG.renderOrder = 2; scene.add(UG);
  const FXC = { heat: 0, pop: 0, brk: false }, _nc = new THREE.Color(), _nc2 = new THREE.Color(), _hot = new THREE.Color(0xff5a10), _cold = new THREE.Color(0x3a3a44);
  function carFx(dt) {
    const c = CAR.cfg, t = performance.now() / 1000, gar = !LATE.garageEl.hidden || GR.on;
    _nc.setHex(CAR.neonHex); let k = 1;
    if (c.neonModo === 'respira') k = .4 + .6 * (.5 + .5 * Math.sin(t * 2.6));
    else if (c.neonModo === 'motor') k = .35 + .65 * clamp(gar ? GR.spin / 60 : Math.hypot(S.vx, S.vz) / VMAX * .7 + (K.KeyW ? .3 : 0), 0, 1);
    else if (c.neonModo === 'arcoiris') _nc.setHSL((t * .15) % 1, 1, .6);
    else if (c.neonModo === 'combo') { const m = S.combo ? S.combo.mult : 0; if (m) _nc.setHSL((.55 + m * .08) % 1, 1, .6); else k = .55; }   // cada multiplicador, otro color
    else if (c.neonModo === 'trucos') { if ((S.trick && !S.trick.done) || GR.trick || S.grind) _nc.setHex(0xffffff); else k = .7; }
    else if (c.neonModo === 'derrape') k = S.drifting ? 1 + .25 * Math.sin(t * 9) : .3;
    else if (c.neonModo === 'freno') { if (FXC.brk) _nc.setHex(0xff2030); else k = .8; }
    else if (c.neonModo === 'dos') _nc.lerp(_nc2.setHex(accentOf(c)), .5 + .5 * Math.sin(t * 1.8));   // va y viene del color de neón al de acento
    if (LIVE.PHL === 3) k = 0; else if (LIVE.PHL) k = Math.max(k, .9);
    CAR.neonM.color.copy(_nc).multiplyScalar(k);
    const on = LIVE.PHL !== 3 && c.neon !== 'ninguno' && LIVE.running && !LATE.SEL.on && car.visible; UG.visible = on;
    if (on) {   // el charco se apaga con la altura: en el taller (flotando) luce poco y al aterrizar se enciende
      const gh = groundH(car.position.x, car.position.z, car.position.y + 1), h = car.position.y - gh;
      UG.position.set(car.position.x, gh + .06, car.position.z); UG.rotation.y = car.rotation.y; ugM.color.copy(CAR.neonM.color); ugM.opacity = .9 * clamp(1 - h / 6, 0, 1);
    }
    const brake = gar ? (K.KeyS || K.Space) && Math.abs(GR.spin) > 4 : (K.KeyS || K.Space) && S.grounded && Math.hypot(S.vx, S.vz) > 6; FXC.brk = brake;
    FXC.heat = clamp(FXC.heat + (brake ? dt * 1.6 : -dt * .5), 0, 1); CAR.discM.color.copy(_cold).lerp(_hot, FXC.heat);
    FXC.pop += ((LIVE.POP_ON ? 1 : 0) - FXC.pop) * Math.min(1, dt * 5); CAR.setPop(FXC.pop);
    CAR.tick(t, dt, gar ? .3 + clamp(GR.spin / 60, 0, .7) : clamp(Math.hypot(S.vx, S.vz) / VMAX * .75 + (S.drifting ? .3 : 0) + (S.boost > 0 ? .4 : 0), 0, 1));
  }
  // efectos propios de cada clase: humo de diésel, petardazos, confeti y pompas
  const CFX = { thr: false, t: 0 };
  function classFx(dt, spd, thr, slide) {
    const cl = CAR.cfg.clase, ex = () => (Math.random() < .5 ? exL : exR).getWorldPosition(V()), fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
    if (cl === 'truck' && thr && S.grounded && Math.random() < (spd < 12 ? .7 : .25)) { const g = .18 + Math.random() * .14; LATE.spawn(new THREE.Color(g, g, g * 1.1).getHex(), ex(), V(rnd(-.6, .6) - fx * 2, rnd(2, 3.5), rnd(-.6, .6) - fz * 2), rnd(.7, 1.1), rnd(.3, .55), { drag: 1.5, grow: true }); }
    if (cl === 'deportivo' && CFX.thr && !thr && spd > 15) CFX.al = .25;   // antidesfase al soltar gas: llamaradas azules durante un cuarto de segundo
    if (CFX.al > 0) { CFX.al -= dt; if (cl === 'deportivo') for (let i = 0; i < 3; i++) LATE.spawn([0xffffff, 0x8ad8f0, 0x3a8af0][i % 3], ex(), V(-fx * rnd(3, 6), rnd(0, 1), -fz * rnd(3, 6)), .25, .22, { basic: true }); }
    if (cl === 'clasico' && thr && S.grounded && spd < 10 && Math.random() < .15) LATE.spawn(0x9a9aa4, ex(), V(rnd(-.4, .4) - fx, rnd(.6, 1.2), rnd(-.4, .4) - fz), 1.2, .35, { drag: 1, grow: true });   // humito de carburador
    CFX.thr = thr;
  }
  function confetti(n = 30) { if (CAR.cfg.clase !== 'rarezas') return; const p = car.position; for (let i = 0; i < n; i++) LATE.spawn(new THREE.Color().setHSL(Math.random(), .95, .6).getHex(), V(p.x, p.y + 1.4, p.z), V(rnd(-5, 5), rnd(4, 9), rnd(-5, 5)), rnd(.9, 1.5), .12, { g: 9, drag: .8, basic: true }); }
  function carChanged() {
    if (GR.on && GR.hu !== CAR.cfg.huella) { GR.hu = CAR.cfg.huella; GR.demo = LATE.trailOn() ? 0 : null; LATE.TRL.clear(); }
    LATE.AU.setCar(CAR.cfg); if (LIVE.LIGHT_C) applyLights(LIVE.LIGHT_C); LATE.rememberCar(); LIVE.CREATOR?.mine();   // modo creador: este pasa a ser «tu coche» (al salir vuelve este)
    if (RACE.on && RACE.cls && CAR.cfg.clase !== RACE.cls) { RACE.cls = null; LATE.keepCar(); zoneMsg('CARRERA LIBRE'); }   // cambiar de clase en plena copa la convierte en libre, y el que has elegido pasa a ser el tuyo
  }   // voz del motor y color de faros del coche recién montado

  return { FXC, _nc2, carFx, classFx, confetti, carChanged };
}
