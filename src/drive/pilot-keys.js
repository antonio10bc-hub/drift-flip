// Drift Flip · tras la meta conduce el piloto automático con las mismas teclas que el jugador, sin perder las que tenga pulsadas
import { JOY } from '../input/mobile.js';
import { FIXED_DT } from '../game/constants.js';
import { K, pressed } from '../game/state.js';

export function createPilotKeys({ AUTO }) {
  // tras la meta el jugador ya no conduce: durante el paso de física las teclas son las del piloto automático y luego vuelven las suyas
  // (así, lo que tenga pulsado al repetir la carrera sigue valiendo). Solo pasa P (repetir)
  function takeOver() {
    const u = { K: { ...K }, joy: JOY.on };
    for (const k in K) K[k] = false; for (const k in pressed) if (k !== 'KeyP') pressed[k] = false; JOY.on = false; JOY.trick = null;
    AUTO.cruise(FIXED_DT); return u;
  }
  function giveBack(u) { for (const k in K) K[k] = u.K[k] || false; JOY.on = u.joy; }

  return { takeOver, giveBack };
}
