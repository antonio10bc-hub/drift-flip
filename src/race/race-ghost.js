// Drift Flip · Fantasma de tu mejor carrera en cada circuito y copa (DISENO.md §16.2): sale a la vez que tú y hace lo que hiciste. No choca, no puntúa
// y se apaga cerca de tu coche y de la cámara, para no tapar nada. Se guarda solo la carrera más rápida de cada modo, en este navegador.
import { ghostCar } from '../car/ghost-car.js';
import { S, RACE } from '../game/state.js';
import { FIXED_DT } from '../game/constants.js';
import { clamp, angDiff } from '../core/math.js';

const HZ = 5, W = 7, JUMP = 30;   // muestras por segundo · números por muestra · metros entre dos muestras que ya son un rescate, no conducir
const NEAR = 8, FAR = 18, CAM = 5;   // a menos de NEAR m de ti no se ve; entero desde FAR; nunca a menos de CAM m de la cámara

export function createRaceGhost({ scene, part, camera, tilt, cfg, rk, LATE }) {
  const key = () => 'driftflip.fantasma.' + rk().replace(/\W/g, '.');
  let G = null, run = null, best = null, of = '', rec = [], lastX = 0, lastZ = 0;   // best: { t, cfg, g } del modo en que se corre
  function load() {   // las muestras se guardan como cambios respecto a la anterior: ocupan la tercera parte
    try {
      const o = JSON.parse(localStorage.getItem(key())); if (!o || !(o.t > 0) || !Array.isArray(o.g) || o.g.length < W * 3 || o.g.length % W || !o.g.every(Number.isFinite)) return null;
      for (let i = W; i < o.g.length; i++) o.g[i] += o.g[i - W]; return o;
    } catch { return null; }
  }
  function drop() { G?.drop(); G = null; }
  function pose(g, t) {
    const n = g.length / W - 1, u = clamp(t * HZ, 0, n), i = Math.min(n - 1, Math.floor(u)), f = u - i, at = (j, k) => g[clamp(j, 0, n) * W + k];
    const cut = Math.hypot(at(i + 1, 0) - at(i, 0), at(i + 1, 2) - at(i, 2)) > JUMP * 100, near = j => Math.hypot(at(j + 1, 0) - at(j, 0), at(j + 1, 2) - at(j, 2)) <= JUMP * 100;
    const P = k => {   // curva que pasa por las muestras; en un rescate, de golpe
      const b = at(i, k), c = at(i + 1, k); if (cut) return b / 100; const a = near(i - 1) ? at(i - 1, k) : b, d = near(i + 1) ? at(i + 2, k) : c;
      return (b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))) / 100;
    }, A = k => at(i, k) / 1000 + angDiff(at(i + 1, k) / 1000, at(i, k) / 1000) * (cut ? 0 : f);
    return [P(0), P(1), P(2), A(3), A(4), A(5), A(6)];
  }
  return {
    reset() {   // a la parrilla: se prepara el fantasma de este modo
      rec = []; if (LATE.AUTO.on) { best = run = null; drop(); of = ''; return; }
      const k = key(); if (run !== k) { run = k; best = load(); }
      const id = best ? k + best.t : ''; if (id !== of) { drop(); of = id; if (best) G = ghostCar(scene, part, best.cfg); }
      if (G) G.c.car.visible = false;
    },
    step() {   // cada paso de la carrera: se apunta por dónde vas
      if (RACE.go === null || RACE.done || LATE.AUTO.on || RACE.clk - RACE.go < rec.length / W / HZ - 1e-6) return;
      const q = tilt.rotation; rec.push(...[S.x * 100, (S.y + S.manK * .42) * 100, S.z * 100, S.yaw * 1000, q.x * 1000, q.y * 1000, q.z * 1000].map(Math.round));
    },
    finish(t) {   // en la meta: si es tu carrera más rápida, desde ahora corres contra ella
      if (LATE.AUTO.on || best && t >= best.t || rec.length < W * 3) return;
      best = { t, cfg: { ...cfg() }, g: rec }; rec = [];
      try { localStorage.setItem(key(), JSON.stringify({ t, cfg: best.cfg, g: best.g.map((v, i) => i < W ? v : v - best.g[i - W]) })); } catch {}   // sin sitio: dura hasta que cierres
    },
    draw(k) {   // k: 0…1 entre los dos últimos pasos
      if (!G) return; const t = RACE.go === null ? -1 : RACE.clk - RACE.go - (1 - k) * FIXED_DT, on = !RACE.done && t > 0 && t < best.t;
      if (!on) { G.c.car.visible = false; return; }
      const q = pose(best.g, t), c = camera.position, d = Math.hypot(q[0] - S.x, q[1] - S.y, q[2] - S.z), e = Math.hypot(q[0] - c.x, q[1] - c.y, q[2] - c.z), a = Math.min(clamp((d - NEAR) / (FAR - NEAR), 0, 1), clamp((e - CAM) / 6, 0, 1), clamp((best.t - t) * 2, 0, 1));
      G.c.car.visible = a > .02; if (!G.c.car.visible) return; G.fade(a); G.put(q); G.roll(Math.min(3, Math.hypot(q[0] - lastX, q[2] - lastZ))); lastX = q[0]; lastZ = q[2];
    },
    hide() { if (G) G.c.car.visible = false; },
    get info() { return { t: best?.t ?? null, n: best ? best.g.length / W : 0, on: !!G?.c.car.visible, p: G?.c.car.position }; },
  };
}
