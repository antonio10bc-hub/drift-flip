// Drift Flip · BARRIOS SIN PIEZAS (DISENO.md §12.1): sitios enormes de una sola construcción que también son territorio de un jefe. Aquí no se construye
// nada: solo se dice qué casillas ocupan y por dónde va su vuelta, en coordenadas del mundo. Cada paso es una pieza más para el mapa, los récords y los duelos.
import { CELL } from '../city/city-grid.js';

const ZC = 1130, LANE = 11, Q = CELL * 3 + 10;   // eje de la pista, a cuánto va cada carril (entre los dos motores del avión de carga) y centro de cada vuelta
const arc = (cx, cz, r, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, k) => { const a = a0 + (a1 - a0) * k / n; return [cx + Math.sin(a) * r, cz + Math.cos(a) * r]; });
const PI = Math.PI;
// un punto cada 6 m como mucho, como en las piezas: así se mide bien el avance
const dense = L => L.flatMap((p, i) => { const q = L[i + 1]; if (!q) return [p]; const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 6)); return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });

// step: [casilla, centro por el que se pasa, rumbo de entrada, rumbo de salida, por dónde va (puntos hasta el paso siguiente), altura a la que empieza]
const W = -PI / 2, E = PI / 2, N = 0, S = PI;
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
  // el hangar gigante: por dentro de puerta a puerta, media vuelta fuera, rampa interior a la cubierta y salto por el borde norte
  nave: { r: 14, entry: { x: 187, z: 1056, yaw: S }, steps: [
    [[2, 13], [187, 1030], S, S, [[187, 1056], [187, 1030], [187, 1002]]],
    [[2, 12], [187, 960], S, S, [[187, 1002], [187, 960], [187, 925]]],
    [[2, 11], [196, 858], S, E, [[187, 925], [187, 868], ...arc(197, 868, 10, -PI / 2, 0).map(([x, z]) => [x, 1736 - z]), [210, 859]]],
    [[3, 11], [238, 881], E, N, [[210, 859], [219, 863], [229, 871], [238, 881], [246, 891], [250.3, 901], [250.3, 912]]],
    [[3, 12], [250.3, 965], N, N, [[250.3, 912], [250.3, 965], [250.3, 988]], 6],
    [[3, 13], [218.7, 1073], N, W, [[250.3, 988], [250.3, 1042], ...arc(218.7, 1042, 31.6, PI / 2, -PI / 2, 14), [187, 1036]], 21],
  ] },
  // la clasificadora: recta del patio de contenedores, rampa al piso, tobogán azul y vuelta por detrás de la grúa. Se sale en la recta: delante de la rampa no cabe el jefe
  cintas: { r: 14, entry: { x: -261, z: 1018, yaw: S }, steps: [
    [[-3, 12], [-256, 965], S, S, [[-261, 1018], [-257, 980], [-252, 930], [-250, 905]]],
    [[-3, 11], [-243, 845], S, E, [[-250, 905], ...arc(-225, 862, 25, -PI / 2, -3 * PI / 2, 12), [-200, 868]]],
    [[-2, 11], [-200, 890], N, N, [[-200, 848], [-200, 890], [-200, 914]]],
    [[-2, 12], [-186, 945], N, E, [[-200, 914], ...arc(-183, 928, 17, -PI / 2, 0), [-150, 945], [-140, 945]], 13],
    [[-2, 13], [-141, 1068], N, W, [[-140, 945], ...arc(-142, 959, 14, PI, PI / 2), ...arc(-146, 1055, 18, PI / 2, 0), [-200, 1073], [-225, 1073]]],
    [[-3, 13], [-261, 1068], W, S, [[-225, 1073], ...arc(-248, 1055, 18, 0, -PI / 2), [-265, 1035], [-265, 1028], [-261, 1018]]],
  ] },
};
export const ARENA_ZONES = Object.keys(ARENAS);
const OWNER = new Map(ARENA_ZONES.flatMap(z => ARENAS[z].steps.map(s => [s[0].join(), z])));
export const arenaOf = (x, z) => OWNER.get(Math.round(x / CELL) + ',' + Math.round(z / CELL));   // de qué barrio de estos es un punto, si es de alguno
export const ARENA_CIRCUITS = Object.fromEntries(ARENA_ZONES.map(z => [z, { cells: ARENAS[z].steps.map(s => s[0]), closed: true }]));
// r: a qué distancia del centro cuenta el paso (18 en una pieza normal) · via: la trazada · bare: no hay pieza que enseñar en holograma
export const arenaPieces = () => ARENA_ZONES.flatMap(zone => { const A = ARENAS[zone], n = A.steps.length; return A.steps.map(([cell, [cx, cz], yin, yout, via, y], idx) => {
  const entry = idx ? { x: via[0][0], z: via[0][1], yaw: yin, ...(y && { y }) } : { ...A.entry };
  return { zone, idx, n, cell, cx, cz, yin, yout, din: [Math.sin(yin), Math.cos(yin)], dout: [Math.sin(yout), Math.cos(yout)], entry, sea: false, r0: 0, r1: 0, r: A.r, via: dense(via), bare: true };
}); });

// VUELTA POR LA CALLE: un circuito abierto que se queda corto para un duelo se cierra volviendo por las calles de su propia zona, sin construir nada.
// Pasos sin pieza que solo ven los duelos y el coche que graba los recorridos: [centro por el que se pasa, rumbo de salida, trazada]. En llegadas,
// junto a la rampa de salidas (por fuera de sus pilares) y entre las dos barras de la calle de la terminal.
const BACK = {
  llegadas: [
    [[130, 640], N, [[104, 562], [116, 563], ...arc(118, 575, 12, PI, PI / 2), [130, 620], [130, 640], [130, 668]]],
    [[20, 679.6], W, [[130, 660], ...arc(119, 668.6, 11, PI / 2, 0), [90, 679.6], [20, 679.6], [-20, 679.6]]],
    [[-60, 679.6], W, [[-20, 679.6], [-60, 679.6], [-84, 679.6]]],
  ],
};
export const backPieces = (zone, n0) => (BACK[zone] || []).map(([[cx, cz], yout, via], k) => ({ zone, idx: n0 + k, cell: [Math.round(cx / CELL), Math.round(cz / CELL)], cx, cz, yin: yout, yout, din: [Math.sin(yout), Math.cos(yout)], dout: [Math.sin(yout), Math.cos(yout)], entry: { x: via[0][0], z: via[0][1], yaw: yout }, r0: 0, r1: 0, r: 10, via: dense(via), bare: true }));
