// Drift Flip · BARRIOS SIN PIEZAS (DISENO.md §12.1): sitios enormes de una sola construcción que también son territorio de un jefe. Aquí no se construye
// nada: solo se dice qué casillas ocupan y por dónde va su vuelta, en coordenadas del mundo. Cada paso es una pieza más para el mapa, los récords y los duelos.
import { CELL } from '../city/city-grid.js';

const ZC = 1130, LANE = 11, Q = CELL * 3 + 10;   // eje de la pista, a cuánto va cada carril (entre los dos motores del avión de carga) y centro de cada vuelta
const arc = (cx, cz, r, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, k) => { const a = a0 + (a1 - a0) * k / n; return [cx + Math.sin(a) * r, cz + Math.cos(a) * r]; });
const PI = Math.PI;
// un punto cada 6 m como mucho, como en las piezas: así se mide bien el avance
const dense = L => L.flatMap((p, i) => { const q = L[i + 1]; if (!q) return [p]; const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 6)); return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });

// step: [casilla, centro por el que se pasa, rumbo de entrada, rumbo de salida, por dónde va (puntos hasta el paso siguiente)]
const W = -PI / 2, E = PI / 2;
export const ARENAS = {
  // la pista: ida pegada al aeropuerto y vuelta por el lado del campo
  runway: { r: 10, entry: { x: 192, z: ZC - LANE, yaw: W }, steps: [
    [[2, 14], [160, ZC - LANE], W, W, [[190, ZC - LANE], [120, ZC - LANE], [70, ZC - LANE]]],
    [[0, 14], [0, ZC - LANE], W, W, [[40, ZC - LANE], [-40, ZC - LANE], [-90, ZC - LANE]]],
    [[-2, 14], [-160, ZC - LANE], W, W, [[-120, ZC - LANE], [-200, ZC - LANE], [-225, ZC - LANE]]],
    [[-3, 14], [-Q, ZC], W, E, [[-225, ZC - LANE], ...arc(-Q + LANE, ZC, LANE, PI, 2 * PI), [-215, ZC + LANE], [-190, ZC + LANE]]],
    [[-1, 14], [-80, ZC + LANE], E, E, [[-190, ZC + LANE], [-80, ZC + LANE], [0, ZC + LANE], [30, ZC + LANE]]],
    [[1, 14], [80, ZC + LANE], E, E, [[30, ZC + LANE], [80, ZC + LANE], [160, ZC + LANE], [210, ZC + LANE]]],
    [[3, 14], [Q, ZC], E, W, [[215, ZC + LANE], ...arc(Q - LANE, ZC, LANE, 0, PI), [215, ZC - LANE], [190, ZC - LANE]]],
  ] },
};
export const ARENA_ZONES = Object.keys(ARENAS);
const OWNER = new Map(ARENA_ZONES.flatMap(z => ARENAS[z].steps.map(s => [s[0].join(), z])));
export const arenaOf = (x, z) => OWNER.get(Math.round(x / CELL) + ',' + Math.round(z / CELL));   // de qué barrio de estos es un punto, si es de alguno
export const ARENA_CIRCUITS = Object.fromEntries(ARENA_ZONES.map(z => [z, { cells: ARENAS[z].steps.map(s => s[0]), closed: true }]));
// r: a qué distancia del centro cuenta el paso (18 en una pieza normal) · via: la trazada · bare: no hay pieza que enseñar en holograma
export const arenaPieces = () => ARENA_ZONES.flatMap(zone => { const A = ARENAS[zone], n = A.steps.length; return A.steps.map(([cell, [cx, cz], yin, yout, via], idx) => {
  const back = [cx - Math.sin(yin) * 30, cz - Math.cos(yin) * 30], entry = idx ? { x: back[0], z: back[1], yaw: yin } : { ...A.entry };
  return { zone, idx, n, cell, cx, cz, yin, yout, din: [Math.sin(yin), Math.cos(yin)], dout: [Math.sin(yout), Math.cos(yout)], entry, sea: false, r0: 0, r1: 0, r: A.r, via: dense(via), bare: true };
}); });
