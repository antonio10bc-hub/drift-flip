// Drift Flip · Tu proyección holográfica (DISENO.md §17.13): la de un jefe vencido o una de las libres, con el mismo motor que las firmas de los jefes.
// En el taller, en las fotos y parado luce entera; conduciendo se atenúa y se aparta de la cámara, para no taparte la calle. En cada truco, su momento cumbre.
import * as THREE from 'three';
import { S, GR, LIVE } from '../game/state.js';
import { clamp } from '../core/math.js';
import { createAura } from '../rivals/rival-fx.js';
import { HOLO } from './holo-signs.js';
import { makeCar } from './car.js';

const DRIVE = .42, NEAR = 7;   // cuánto se ve conduciendo · a menos de estos metros de la cámara se desvanece

export function createHolo({ scene, groundH, CAR, car, part, sfx, LATE }) {
  const group = new THREE.Group(), made = {}; group.userData.dyn = group.userData.noMini = group.userData.noRig = group.userData.holo = true; group.visible = false; scene.add(group);
  let cur = null, id = 'ninguna', t = 0, k = 1, trick = null, gone = 0;
  function step(dt) {
    const want = (LIVE.RIV?.ceroDone && CAR.cfg.holo) || 'ninguna', gar = !LATE.garageEl.hidden || GR.on, ph = !!LIVE.PHOTO?.ph;
    if (want !== id) { cur?.show(false); id = want; cur = id === 'ninguna' ? null : made[id] ||= createAura(group, id, { makeCar, part, def: HOLO[id] }); cur?.boom(); if (cur && gar) sfx('holoOn', id); }
    const on = !!cur && LIVE.running && !LATE.SEL.on && car.visible && !LIVE.DFILM?.on && !LIVE.RIV?.ring; group.visible = on; if (!cur) return; cur.show(on); if (!on) return;
    if (!ph) t += dt;   // en una foto, congelada
    const p = car.position, rp = LATE.isRP?.(), sp = Math.hypot(S.vx, S.vz), full = gar || ph || rp;
    gone = full || sp > 4 ? 0 : gone + dt; const to = full || gone > 1.5 ? 1 : DRIVE; k += (to - k) * Math.min(1, dt * 3);
    const tr = gar ? GR.trick : S.trick; if (tr && tr !== trick) cur.boom(); trick = tr;
    cur.see(clamp(k, 0, 1), full ? 0 : NEAR, !gar); cur.move(p.x, p.y, p.z, car.rotation.y, groundH(p.x, p.z, p.y + 1), t, full || gone > 1.5);
  }
  return { step };
}
