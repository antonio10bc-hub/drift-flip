// Drift Flip · estado compartido de la partida. Lo que leen y cambian varios módulos vive aquí y se importa; lo que solo usa uno, en el suyo.

// el coche y lo que está haciendo. Siempre es el mismo objeto: reset() lo deja como nuevo sin cambiarlo por otro
const freshS = ({ x, z, yaw }) => ({ x, z, y: 0, yaw, vx: 0, vz: 0, vy: 0, w: 0, grounded: true, grip: 13, sSm: 0, drifting: false, driftT: 0, driftScore: 0, noDrift: 0,
  boost: 0, trick: null, gvy: 0, trauma: 0, comp: 0, compV: 0, pitch: 0, pitchV: 0, lean: 0, leanV: 0, prevVf: 0, launch: 0, airT: 0,
  surfP: 0, surfR: 0, camRef: 0, camOcc: 0, vflip: null, grind: null, railCd: 0, combo: null, manual: null, manK: 0, wall: null, wallRoll: 0, lip: null, airYaw: 0, spinK: 0, sinceDone: 9, slip: 0, chute: null, chK: 0, chV: 0, apex: null });
export const S = freshS({ x: 0, z: 0, yaw: 0 });
export function resetS(at) { for (const k in S) S[k] = undefined; Object.assign(S, freshS(at)); }

export const K = {}, pressed = {}, pressT = {};   // teclas: pulsadas, recién pulsadas y cuándo
export const N = { cur: null, vis: false, last: null, run: null, guide: null };   // navegación: pieza actual, última, circuito en marcha y guía
export const RACE = { on: false, cls: null, rivCls: null, id: null, def: null, T: null, R: null, riv: null, set: null, city: null, slow: 0, idx: -1, lap: null, lapN: 0, go: null, cd: 0, last: null, cps: 0, back: null, grip: 1, done: null, t: 0, hitCd: 0, rec: {}, won: null };   // circuito del mundo en marcha · won: medalla ganada que el globo aún no ha enseñado ({ id, cls, medal, prev })
export const GR = { lift: 0, yaw: 0, pitch: .12, dist: 10, spin: 0, trick: null, drag: null, on: false, tgt: null };   // taller: coche flotando y cámara
export const AIR = { A: null, J: null, T: null, signs: [], mod: null };   // norte del mapa: el nudo y el aeropuerto (src/city/city-link.js, src/airport/airport.js), con su avión de carga (J) y su tren (T)

// valores sueltos que cambian durante la partida
export const LIVE = {
  running: false, _booted: false,   // jugando (no en pausa ni en un menú) · el juego ya ha arrancado
  simT: 0, demoT: 0,   // reloj de la simulación y, con ella parada en el taller, el de la muestra de huellas
  physAcc: 0,   // tiempo que falta por simular: la física va a pasos fijos
  teleported: false, hitstop: 0,
  blind: false,   // segunda fase de CERO: sin indicador de equilibrio (src/rivals/rivals.js)
  score: 0, bestDirty: false, bestSaveT: 0,   // score: no sale en pantalla; suma para el historial y el récord de la sesión
  selFirst: true, FIRST: false,   // selFirst: aún en el menú de entrada · FIRST: en el menú solo existe la CIUDAD y al entrar toca el yermo (DISENO.md §25)
  MAP_ID: 'ciudad', world: null,   // lugar elegido en el mapa del mundo · grupo donde se monta lo que se está construyendo
  PIECES: null, ZONES: null, ZFIRST: null, PIECE_AT: null,   // piezas, barrios, primera pieza de cada uno y pieza de cada celda (useNav)
  blkB: null, blkO: null,   // caja (o barra / rampa) que ha bloqueado el último blocked()
  TAIL_REST: 0x9a1a28, tailArg: [false],   // piloto trasero en reposo (más vivo de noche) · lo último que se pidió: en pausa (modo foto) se repite al cambiar la luz
  envTick: null,   // lo que cambia solo con el paso del tiempo: se llama al ir a dibujar
  LIGHT_C: null, POP_ON: false, PHL: 0,   // último estilo de luces (para repintar al cambiar los faros en el taller) · faros escamoteables arriba · luces a mano en el modo foto: 0 las de la hora, 1 encendidas, 2 y frenando, 3 apagadas
  BWALL_G: null, HOLO_M: null,   // material de la valla holográfica (también la de los circuitos)
  // piezas del juego que llegan tarde o solo duran un rato
  INI: null, DFILM: null,   // la primera partida mientras dura (src/start/inicio.js) y la presentación de un duelo (src/rivals/duel-film.js)
  REPLAY: null, PHOTO: null, CREATOR: null,   // CREATOR: modo creador (J, src/photo/creator.js), cargado al abrirlo
  MEGA: null,   // se crea cuando ya existen los modos (necesita el lote estático del mapa activo)
  RIV: null, RETO: null,   // rivales con territorio (src/rivals/rivals.js) y reto del día (src/rivals/reto.js): se montan cuando ya existe todo el mapa
  DRONE: null,   // el modo dron (src/drone/drone.js)
  EX: null, CITYFX: null, CDET: null, DRONES: null,   // EX: rampas hidráulicas, carteles y letras de la ciudad
};
