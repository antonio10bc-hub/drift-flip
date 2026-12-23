// Drift Flip · Los coches hablan (DISENO.md §20.12): bocadillos pequeños para el tráfico, los aparcados, los jefes ya vencidos y los rivales de circuito.
// Hablan por algo (les das, les pitas, les pasas rozando) y, de vez en cuando, porque sí. Pocos a la vez y cortos: el que manda es el del jefe que te reta.
import * as THREE from 'three';
import { label, bubble } from './course-fx.js';

const SAY = {   // [golpe, se aparta, le pasas rozando, porque sí]
  calle: [['¡MI COCHE!', '¡LLAMO AL SEGURO!', '¡AÚN LO ESTOY PAGANDO!'], ['¡QUE VOY!', '¡EH, MI CARRIL!', '¡MIRA POR DÓNDE VAS!'], ['¡GUAU!', '¡ESTÁ LOCO!', '¡POR LOS PELOS!'], ['LLEGO TARDE', '¿QUIÉN DISEÑÓ ESTA CIUDAD?', 'HOY NO DERRAPO']],
  camion: [['¡MI CARGA!', '¡CON LO QUE PESO!'], ['¡QUE NO FRENO!', '¡PASO, QUE PESO!'], ['¡CASI!', '¡HAZLO OTRA VEZ!'], ['SÚBETE, QUE TE LLEVO', 'ÚSAME DE RAMPA', 'VOY SIN PRISA']],
  aparcado: [['¡SI ESTABA PARADO!', '¡YO NO HE HECHO NADA!'], ['¡CUIDADO!'], ['¡MI PINTURA!', '¡UY!'], ['VUELVO EN 5 MINUTOS', 'AQUÍ SE ESTÁ BIEN']],
  piloto: [['¡OYE!'], ['¡PASO!'], ['¡PASO!', '¡TE VEO!', '¿ESO ES TODO?', '¡QUÍTATE!'], []],
  jefe: [['¡OTRA VEZ TÚ!'], [], [], []],
};
const N = 3, SHOW = 2.300, REST = 12, FAR = 46;

// D: { group, S(), cars(): [{ o: Object3D, k: clase, h: alto, ref, fly, honk, v, name, color, line }] }
export function createCarTalk(D) {
  const slots = Array.from({ length: N }, () => { const b = label(D.group, 640, 300, .12); b.s.material.depthTest = true; b.s.renderOrder = 29; return { b, c: null, t: 0, z: .12 }; });
  const mem = new WeakMap(), last = {}; let tick = 0, idle = 2;
  const pick = L => { let i = Math.floor(Math.random() * L.length); if (L.length > 1 && L[i] === last[L[0]]) i = (i + 1) % L.length; return last[L[0]] = L[i]; };
  function talk(c, line, m, force) {
    let s = slots.find(q => q.c?.ref === c.ref) || slots.find(q => !q.c); if (!s && force) s = slots.reduce((a, b) => a.t > b.t ? a : b); if (!s || !line) return false;
    s.c = c; s.t = 0; s.z = c.name ? .2 : .165; s.b.s.material.depthTest = !c.name; m.rest = REST; s.b.draw(line + (c.name || ''), (x, w, h) => { x.save(); bubble(x, w, h, line, c.name, c.color, 1); x.restore(); }); return true;
  }
  function look(dt, fwd) {   // seis veces por segundo: quién tiene algo que decir
    const S = D.S(), sp = Math.hypot(S.vx, S.vz); let best = null, bd = FAR; idle -= dt;
    for (const c of D.cars()) {
      const p = c.o.position, dx = p.x - S.x, dz = p.z - S.z, d = Math.hypot(dx, dz); let m = mem.get(c.ref); if (!m) mem.set(c.ref, m = { rest: 0, fly: false, honk: 0, d }); m.rest -= dt;
      const fly = !!c.fly && !m.fly, honk = (c.honk || 0) > m.honk + 1, near = d < 7 && m.d >= 7; m.fly = !!c.fly; m.honk = c.honk || 0; m.d = d;
      if (d > FAR + (c.name ? 40 : 0) || Math.abs(p.y - S.y) > 12) continue; const L = SAY[c.k];
      if (fly) { talk(c, pick(L[0]), m, true); continue; }
      if (c.fly || m.rest > 0) continue;
      if (honk && L[1].length) talk(c, pick(L[1]), m); else if (near && sp > 14 && L[2].length) talk(c, pick(L[2]), m);
      else if ((c.line || L[3].length) && d > 9 && d < bd + (c.name ? 40 : 0) && (dx * fwd[0] + dz * fwd[1]) / d > .75) { best = c; bd = d; }
    }
    if (best && idle <= 0 && slots.filter(q => q.c).length < 2 && talk(best, best.line || pick(SAY[best.k][3]), mem.get(best.ref))) idle = 3 + Math.random() * 3;
  }
  return {
    slots, cars: D.cars,
    step(dt, on, camera) {
      if (!on) { for (const s of slots) { s.c = null; s.b.s.visible = false; } return; }
      if ((tick += dt) >= 1 / 6) { const e = camera.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; look(tick, [-e[8] / l, -e[10] / l]); tick = 0; }
      const nar = camera.aspect < 1 ? .6 : 1;
      for (const s of slots) {
        if (!s.c) continue; s.t += dt; const p = s.c.o.position, left = SHOW - s.t; if (left <= 0) { s.c = null; s.b.s.visible = false; continue; }
        const e = Math.min(1, s.t / .2), k = (e < 1 ? e * (1.500 - .5 * e) : 1) * Math.min(1, left / .12) * s.z * nar; s.b.s.visible = true; s.b.s.scale.set(k * 640 / 300, k, 1); s.b.s.position.set(p.x, p.y + s.c.h + .5, p.z);
      }
    },
  };
}
