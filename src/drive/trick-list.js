// Drift Flip · trucos del coche: cuáles hay, cuál toca según las teclas y con qué sonido va cada uno
import { K, pressT } from '../game/state.js';

// giros en vueltas completas sobre cada eje del coche: roll (eje largo), pitch (morro abajo +) y yaw (plano)
export const TR = {
  barrelL: { name: 'BARREL ROLL ←', roll: -1, dur: .66, pts: 300, lat: -1 },
  barrelR: { name: 'BARREL ROLL →', roll: 1, dur: .66, pts: 300, lat: 1 },
  front: { name: 'FRONT FLIP', pitch: 1, dur: .72, pts: 400 },
  back: { name: 'BACK FLIP', pitch: -1, dur: .72, pts: 400 },
  heliL: { name: 'HELICÓPTERO ←', yaw: 1, dur: .62, pts: 350 },
  heliR: { name: 'HELICÓPTERO →', yaw: -1, dur: .62, pts: 350 },
  corkL: { name: 'SACACORCHOS ←', roll: -1, yaw: -1, dur: .82, pts: 550 },
  corkR: { name: 'SACACORCHOS →', roll: 1, yaw: 1, dur: .82, pts: 550 },
};
export function pickTrick(q) {   // A/D se leen mantenidas; W solo si se tocó junto a la tecla (W suele ir pulsada para acelerar)
  const now = performance.now(), left = K.KeyA || K.ArrowLeft, right = K.KeyD || K.ArrowRight;
  const w = now - (pressT.KeyW || -1e9) < 350 || now - (pressT.ArrowUp || -1e9) < 350;
  if (q) return left ? 'heliL' : right ? 'corkL' : w ? 'front' : 'barrelL';
  return right ? 'heliR' : left ? 'corkR' : w ? 'back' : 'barrelR';
}
// firma sonora: eje del giro del truco y material de la barra
export const trickAxis = T => T.roll && T.yaw ? 'cork' : T.roll ? 'roll' : T.pitch ? 'pitch' : 'yaw';
export const railMat = r => r.sky ? 2 : r.np && !r.boss && !r.metal ? 1 : r.moving && !r.boss ? 3 : 0;   // 0 metal · 1 cable · 2 barra infinita · 3 camión
