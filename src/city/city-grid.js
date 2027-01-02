// Drift Flip · la cuadrícula del mapa: celdas de 80 m, barrios, circuitos de zona, límites y calles.

// ---------- cuadrícula: celdas de 80 m; cada celda tiene UNA pieza dentro de un interior de ±26 m ----------
// El margen de 14 m junto al borde de cada celda está SIEMPRE vacío (solo suelo): entre dos piezas hay 28 m de calle.
// Cada pieza se completa sola, pero está orientada (entrada → salida) para que encadenadas formen el circuito de su zona.
// Marco local de una pieza: se entra por z = -32 avanzando hacia +z; las rectas salen por z = +32 y los giros por x = +32
// (las piezas se dibujan a escala K para caber en el interior, con un pequeño desplazamiento al azar para que no sean calcadas).
export const CELL = 80, IN = 26;
export const K0 = .75, JIT = 2;
const ci = (v, lo = -3) => Math.max(lo, Math.min(3, v));
export const zoneOf = (i, j) => j <= -3 ? (Math.abs(i) <= 2 ? 'puerto' : 'centro') : i >= 2 && j >= 2 ? 'poligono' : Math.abs(i) <= 1 && Math.abs(j) <= 1 ? 'parque' : 'centro';
export const districtOf = (x, z) => zoneOf(ci(Math.round(x / CELL)), ci(Math.round(z / CELL), -4));
export const DISTRICT_NAME = { puerto: 'PUERTO', centro: 'CIUDAD', poligono: 'POLÍGONO', parque: 'PARQUE' };
// norte: la ciudad acaba en z = 268, sigue EL NUDO (autopista y barrio, src/city/city-link.js) y, desde z = 374, el aeropuerto girado 180° (src/airport/airport.js)
export const AIR_DZ = 160;   // lo que subió el aeropuerto al ampliar el barrio del nudo a tres filas: sus módulos escriben las z de antes y suman esto
export const TERM_H = 19.4;   // alto de la cubierta de la terminal: por encima de cualquier salto desde dentro (a 15,4 m se subía sin querer por el atrio) y por debajo de la del hangar (20 m), desde la que se salta a ella
export const NORTH_LIMIT = 1040 + AIR_DZ, LINK_Z0 = 268, LINK_Z1 = 374 + AIR_DZ;
// autopista del nudo: tablero llano a 18 m que sube en los extremos hasta empalmar con el viaducto del horizonte (src/city/city-vistas.js)
export const DECK = { z: 284, w: 16, y: 18, flat: 212, x1: 272, top: 29 };
export const deckY = x => { const a = Math.abs(x); return a <= DECK.flat ? DECK.y : a >= DECK.x1 ? DECK.top : DECK.y + (DECK.top - DECK.y) * (a - DECK.flat) / (DECK.x1 - DECK.flat); };
export const SOUTH_LIMIT = 282;   // borde del muelle: más al sur es mar (los barcos están en la fila de celdas del mar)
// circuitos: orden de las celdas de cada zona (la salida de cada pieza apunta a la siguiente)
export const CIRCUITS = {
  // parque: la primera carrera del juego, corta y sencilla (DISENO.md §3.6). loose: sus celdas sueltas [celda, de dónde se entra, a dónde se sale, punto al que se alinea su paso];
  // clear: pasos con la calle libre, sin rampas ni barras; extra: pasos que no son de su recorrido
  parque: { cells: [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1]], loose: [[[0, 0], [1, 0], [-1, 0]], [[-1, 0], [0, 0], [-1, 1], [-79.81, 80]], [[-1, -1], null, [0, -1]]],
    clear: [[[-1, -1], [0, -1]], [[1, -1], [1, 0]], [[1, 0], [1, 1]], [[1, 1], [0, 1]], [[0, 1], [-1, 1]], [[1, 1], [1, 2]]], extra: [[[1, 0], [0, 0]], [[1, 1], [1, 2]]] },
  centro: { cells: [[1, 2], [1, 3], [0, 3], [0, 2], [-1, 2], [-1, 3], [-2, 3], [-3, 3], [-3, 2], [-2, 2], [-2, 1], [-3, 1], [-3, 0], [-2, 0], [-2, -1], [-3, -1], [-3, -2], [-2, -2], [-1, -2], [0, -2], [1, -2], [2, -2], [3, -2], [3, -1], [2, -1], [2, 0], [3, 0], [3, 1], [2, 1]], prev: [1, 1] },
  poligono: { cells: [[2, 3], [2, 2], [3, 2], [3, 3]], closed: true },   // empieza en la fábrica de jarrones y acaba en la grúa imán
  // puerto: 5 celdas en tierra (oeste → este) y 5 barcos en el mar (este → oeste). Los barcos del medio solo se alcanzan desde el primero o el último.
  puerto: { cells: [[-2, -3], [-1, -3], [0, -3], [1, -3], [2, -3], [2, -4], [1, -4], [0, -4], [-1, -4], [-2, -4]], closed: true },
  // celdas sueltas (fuera de un circuito): su pieza apunta hacia la celda vecina del circuito
  spurs: { cells: [[-3, -3], [3, -3]], to: [[-3, -2], [3, -2]] },
};

// carriles del tráfico: anillo exterior (2 sentidos) e interior (1 sentido); van por las calles (margen entre celdas)
export const LANES = [{ h: 199, dir: 1, n: 8 }, { h: 207, dir: -1, n: 8 }, { h: 113, dir: 1, n: 5 }];
export const onRoad = (x, z) => LANES.some(({ h }) => (Math.abs(Math.abs(x) - h) < 2 && Math.abs(z) <= h + 2) || (Math.abs(Math.abs(z) - h) < 2 && Math.abs(x) <= h + 2));
