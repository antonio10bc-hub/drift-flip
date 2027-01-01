// Drift Flip · el primer vuelo (DISENO.md §30.3): las teclas holográficas de la primera partida, con los mandos del dron. Primero subir y bajar; cuando ya se han usado, el tonel y los misiles, y al final el turbo.
// Sale hasta completarla una vez ('driftflip.vuelo': 'hecho'); si se suelta el dron a medias, empieza otra vez en el vuelo siguiente.
import * as THREE from 'three';
import { createHoloKeys } from '../render/holo-keys.js';
import { S } from '../game/state.js';
import { MOB } from '../input/mobile.js';

const KEY = 'driftflip.vuelo', STEPS = ['un', 'qem', 'w'], SIZE = 1.35;
const KEYS = [
  { id: 'u', txt: 'SUBIR', at: [3.9, 1.35, -1], wide: 2, sc: .85, cone: false },
  { id: 'n', txt: 'BAJAR', at: [-3.9, 1.35, -1], wide: 2, sc: .85, cone: false },
  { id: 'q', txt: 'TONEL', at: [-3.9, 1.3, -1], cone: false },
  { id: 'e', txt: 'TONEL', at: [3.9, 1.3, -1], cone: false },
  { id: 'm', txt: 'MISIL', at: [0, .2, 3], sc: .7, tilt: .6, cone: false },
  { id: 'w', txt: 'TURBO', at: [0, 1.5, -2], wide: 2, sc: .85, cone: false },
];
const GLYPH = {
  key: { u: 'ESPACIO', n: 'MAYÚS', q: 'Q', e: 'E', m: 'R', w: 'W W' },
  touch: { u: 'up', n: 'down', q: MOB ? 'ul' : 'Q', e: MOB ? 'ur' : 'E', m: 'hold', w: '2×' },
};

// D: { scene, camera, pad(): nombres de los botones del mando por id, sfx, spawn(x, y, z, color, n), end(): ya se ha aprendido }
export function createFlyGuide({ scene, camera, pad, sfx, burst, end }) {
  const d = new THREE.Vector3(); let H = null, i = -1, wait = 0;
  const due = () => { try { return localStorage.getItem(KEY) !== 'hecho'; } catch { return false; } };
  return {
    get on() { return i >= 0; }, due,
    start() {
      if (!due()) return;
      if (!H) { H = createHoloKeys({ parent: scene, camera, touch: document.body.classList.contains('touch'), defs: KEYS, glyph: { ...GLYPH, pad: pad() }, sfx, burst }); H.group.scale.setScalar(SIZE); H.group.userData.dyn = H.group.userData.noMini = true; }
      i = 0; wait = .3;
    },
    stop() { i = -1; H?.hide(); },
    use(id, on) { if (i < 0) return; const k = H.keys.find(e => e.id === id); k.dn = on; if (on) H.hit(k); },   // en cada paso de vuelo: qué se está usando
    step(dt) {
      if (i < 0) return; if (wait > 0) { if ((wait -= dt) <= 0) { if (i < STEPS.length) { H.show(STEPS[i]); sfx('holoZap', S.x, S.y, S.z); } else { i = -1; end(); } } return; }
      if (!H.done(STEPS[i])) return;
      H.hide(); wait = 1.1; if (++i === STEPS.length) { try { localStorage.setItem(KEY, 'hecho'); } catch {} }
    },
    draw(dt, p) { if (!H) return; H.group.visible = true; camera.getWorldDirection(d); H.draw(dt, p.x, p.y, p.z, Math.atan2(d.x, d.z)); },
    clean() { if (H) H.group.visible = false; },
  };
}
