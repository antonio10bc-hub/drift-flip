// Drift Flip · los bordes del mapa: no te deja salir y enciende el muro holográfico si das con ganas. Lo usan rodar (roll.js) y volar (src/drone/drone.js).
import { NORTH_LIMIT } from '../city/city-grid.js';
import { clamp } from '../core/math.js';
import { WORLD } from '../game/constants.js';
import { S, RACE } from '../game/state.js';

export const createEdges = ({ BWALL, LATE }) => () => {   // devuelve con cuánta fuerza has dado
  const md = LATE.MODES.active(); let hit = 0; if (md.open) return 0;   // sitio sin bordes (el yermo de la primera partida)
  if (Math.abs(S.x) > WORLD) { S.x = clamp(S.x, -WORLD, WORLD); if (Math.abs(S.vx) > 3) BWALL.uHit.value = 1; hit = Math.abs(S.vx); S.vx *= -.4; }
  // el borde del muelle es un muro a ras de suelo; por el aire (saltos, barra del barco, cable de la grúa) se puede pasar sobre el agua
  const zMin = md.zMin(S), zMax = RACE.on ? WORLD : NORTH_LIMIT;
  if (S.z > zMax || S.z < zMin) { S.z = clamp(S.z, zMin, zMax); if ((S.z >= zMax || S.z <= -470) && Math.abs(S.vz) > 3) BWALL.uHit.value = 1; hit = Math.max(hit, Math.abs(S.vz)); S.vz *= -.4; }
  return hit;
};
