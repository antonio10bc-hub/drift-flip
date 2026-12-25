// Drift Flip · del coche al mundo: puntos relativos al coche (lx a su izquierda, ly arriba, lz hacia el morro) y su huella en el suelo
import { V } from '../core/vec.js';
import { S } from '../game/state.js';

export const toWorld = (lx, ly, lz) => { const c = Math.cos(S.yaw), s = Math.sin(S.yaw); return V(S.x + lx * c + lz * s, S.y + ly, S.z - lx * s + lz * c); };
export const FOOT = [[.9, 2.1], [-.9, 2.1], [.9, -2.1], [-.9, -2.1], [0, 2.25], [0, -2.25], [.9, 0], [-.9, 0]];
