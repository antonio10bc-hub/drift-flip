// Drift Flip · la semilla de cada trozo del mundo (pieza, enlace, tramo de calle, bloque de decorado): arranca con la guardada en src/fixed.js,
// así cambiar uno no mueve los demás. Una clave nueva que aún no está en la tabla saca su semilla de su propio nombre.
import { SEEDS } from '../fixed.js';
import { seeded } from './math.js';
export const seedAt = key => { let h = SEEDS[key]; if (h === undefined) { h = 2166136261; for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); } Math.random = seeded(h); };
