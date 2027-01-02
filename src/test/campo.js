// Drift Flip · CAMPO DE PRUEBAS, solo en el servidor de desarrollo: ?campo deja el coche en el suelo sin fin del yermo, sin ciudad ni nada alrededor.
// Conducir y taller (G), como siempre. 1: cámara normal · 2: pegada a las ruedas de un lado.
import { K, LIVE } from '../game/state.js';
import { loading } from '../start/loading.js';
import { clamp } from '../core/math.js';

const no = () => {};
// lo mismo que pide game.js a la primera partida (src/start/inicio.js), sin teclas, piezas ni final
const createInicio = ({ camera, ground, garage, S, pose }) => {
  let near = false;
  return {
    film: false, lock: false, over: false, phase: 'campo', props: [], keys: [], origin: { x: 0, z: -3000, yaw: 0 }, skip: no, pre: no, view: no, whole: no,
    key(e) {
      if (!garage.hidden) return;
      const c = e.code, mine = /^Digit[12]$/.test(c); if (!mine && c !== 'Tab' && c !== 'Escape') return;   // el menú llevaría a una ciudad que aquí está guardada
      e.stopImmediatePropagation(); e.preventDefault(); if (e.type !== 'keydown' || e.repeat || !mine) return;
      near = c === 'Digit2';
    },
    post() { const s = S(); ground.position.x = Math.round(s.x / 40) * 40; ground.position.z = Math.round(s.z / 40) * 40; },   // el suelo no se acaba nunca
    draw() {
      if (!near) return;
      const p = pose(), y = S().yaw, side = (a, b) => [p.x + Math.cos(y) * a + Math.sin(y) * b, p.z - Math.sin(y) * a + Math.cos(y) * b], [x, z] = side(4.2, 1.6), [lx, lz] = side(0, .1);
      camera.position.set(x, p.y + .9, z); camera.up.set(0, 1, 0); camera.lookAt(lx, p.y + .55, lz); camera.fov = clamp(50 * Math.max(1, 1.5 / camera.aspect), 50, 80); camera.updateProjectionMatrix();
    },
  };
};

export async function createCampo({ startFirst, garage }) {
  if (!/[?&]campo/.test(location.search)) return;
  while (loading) await new Promise(r => setTimeout(r, 60));
  for (const c in K) K[c] = false; LIVE.FIRST = false;
  startFirst({ createInicio: H => createInicio({ ...H, garage }) });
}
