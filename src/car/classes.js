// Drift Flip · clases de coche: qué piezas lleva cada una, coches de fábrica, y cómo se completa y valida un coche guardado.
import { BOSS } from './holo-list.js';
import { VEH, VEH_KEYS } from './car-oddballs.js';
import { SPORT } from './car-sport.js';
import { STREET, TRUCKS } from './car-street.js';
import { PAINTS } from './paint.js';
import { clean, WRAP } from './decals.js';
import { MODULES, TUNE_PTS } from './modules.js';

// pestañas del taller: solo dicen qué fila sale dónde; se pueden reordenar sin romper nada
export const TABS = [
  ['CARROCERÍA', ['cuerpo', 'capo', 'techo', 'accesorio', 'ventana', 'retro', 'aleron', 'paraD', 'paraT', 'faldones', 'escape', 'cabina', 'colgante']],
  ['RUEDAS', ['ruedas', 'neumatico', 'llantaC', 'pinzaC', 'discos', 'altura', 'caida', 'via']],
  ['PINTURA', ['pintura', 'acabado', 'patron', 'patronC', 'techoC', 'acento', 'lunas', 'vinilo', 'serLado', 'serCapo', 'serTecho', 'serC', 'dorsal', 'banda', 'placa']],
  ['LUCES', ['faros', 'faroC', 'pilotos', 'extra', 'neon', 'estela', 'neonC', 'neonModo']],
  ['MOTOR Y EFECTOS', ['motor', 'turbo', 'petardeo', 'claxon', 'humo', 'chispas', 'llama', 'huella', 'tDer', 'tGir', 'tTur']],
];
// orden de las piezas en los códigos DF-… (car-code.js): congelado, aparte de las pestañas. Cambiarlo rompe los códigos ya compartidos; lo nuevo va al final
export const ORDER = ['cuerpo', 'capo', 'techo', 'accesorio', 'retro', 'ventana', 'aleron', 'paraD', 'paraT', 'faldones', 'escape',
  'ruedas', 'neumatico', 'llantaC', 'pinzaC', 'discos', 'altura', 'caida', 'via', 'huella', 'pintura', 'acabado', 'patron', 'patronC', 'techoC', 'acento', 'lunas',
  'vinilo', 'serLado', 'serCapo', 'serTecho', 'serC', 'dorsal', 'banda', 'placa', 'faros', 'faroC', 'pilotos', 'extra', 'neon', 'neonC', 'neonModo', 'estela',
  'cabina', 'colgante', 'humo', 'chispas', 'llama', 'motor', 'turbo', 'petardeo', 'claxon', 'tDer', 'tGir', 'tTur', 'holo'];   // holo: fuera de las pestañas, en su propio recuadro (garage.js)
export const DEFAULT = Object.fromEntries(ORDER.map(k => [k, MODULES[k].text ? '' : MODULES[k].tune ? '2' : Object.keys(MODULES[k].v)[0]]));
DEFAULT.placa = 'DRIFT';

// clases: solo estética (mismo tamaño y conducción). Cada una limita las piezas de forma; el primer valor de cada lista es su pieza de serie.
// Pintura, serigrafía, luces de color, neón, efectos y motor son comunes. Los coches de antes (o de la antigua OG) pasan a la clase que obliga a cambiar menos piezas.
const VIN = ['ninguno', 'franjas', 'numero', 'llamas', 'cuadros', 'rayo', 'bicolor', 'patrocinio', ...Object.keys(WRAP)];   // vinilos comunes; cada clase suma los suyos
export const CLASES = {
  deportivo: { label: 'DEPORTIVO', base: { pintura: 'naranja', acento: 'auto', vinilo: 'lineas' }, p: {
    cuerpo: ['serie', 'ancho', 'cuna', 'remaches', 'shooting', 'curvas', 'caja', 'prototipo', 'hiper', 'colalarga'], capo: ['serie', 'rendijas', 'toma', 'carbono', 'rejilla', 'pintado', 'cierres'],
    techo: ['coupe', 'fastback', 'targa', 'descapotable', 'ventilado', 'burbuja'], accesorio: ['ninguno', 'aleta', 'naca', 'airbox', 'antena'], ventana: ['ninguna', 'parasol', 'deflectores', 'lamas'],
    aleron: ['gt', 'activo', 'pato', 'gigante', 'ninguno', 'doble', 'cisne', 'techo', 'neon', 'arco'], paraD: ['serie', 'splitter', 'aero', 'labio', 'canards', 'kaido'], paraT: ['serie', 'difusor', 'f1', 'gancho', 'ancho', 'rejilla', 'anilla'],
    escape: ['doble', 'central', 'trapecio', 'cuadruple', 'ovalado', 'titanio', 'takeyari'], faldones: ['serie', 'aero', 'ninguno', 'neon', 'bicolor', 'aletas'],
    ruedas: ['serie', 'centrolock', 'radios', 'plato', 'neon', 'cinco', 'multi', 'labio', 'mono', 'turbina', 'aero', 'aspas', 'estrella', 'bitono', 'diana', 'huecas'], neumatico: ['serie', 'bajo', 'estirado', 'slick'], altura: ['serie', 'ras'], extra: ['ninguna', 'cejas', 'antiniebla', 'barra'],
    vinilo: [...VIN, 'lineas', 'damero'] } },
  truck: { label: 'TRUCK', base: { pintura: 'rojo', acento: 'auto', vinilo: 'ninguno' }, p: {
    cuerpo: ['pickup', 'jeep', 'camion', 'furgo', 'volquete', 'grua', 'cabeza', 'basura', 'cisterna', 'blindado'], capo: ['abultado', 'toma', 'serie', 'rejilla', 'compresor', 'shaker'], techo: ['baca', 'alto', 'coupe', 'descapotable'],
    accesorio: ['rueda', 'ninguno', 'tienda', 'kayak', 'snorkel', 'antena', 'surf', 'skate'], ventana: ['deflectores', 'ninguna', 'parasol', 'rejillas'], aleron: ['ninguno', 'techo'],
    paraD: ['bullbar', 'cabrestante', 'guarda', 'pala', 'tubo', 'faros'], paraT: ['tubo', 'enganche', 'repuesto', 'gancho', 'serie'], escape: ['chimenea', 'bajo', 'doble', 'lateral'], faldones: ['estribos', 'tubos', 'serie', 'ninguno', 'barro'],
    ruedas: ['tacos', 'beadlock', 'acero', 'cinco', 'mono', 'serie', 'aspas', 'estrella', 'bitono', 'cromo'], neumatico: ['letras', 'serie'], altura: ['serie', 'rally', 'monster'], extra: ['barra', 'balizas', 'focos', 'antiniebla', 'ninguna'],
    vinilo: [...VIN, 'camo', 'barro'] } },
  // coches normales, de ahora y de antes. La clave sigue siendo «clasico» (así se llamaba): récords, copas y coches guardados la usan
  clasico: { label: 'DE CALLE', base: { pintura: 'crema', acento: 'auto', vinilo: 'ninguno', dorsal: 'ninguno', aleron: 'ninguno', cuerpo: 'cinque', capo: 'serie', techo: 'coupe', paraD: 'cromo', paraT: 'cromo', faldones: 'serie', ruedas: 'tapacubos' }, p: {
    cuerpo: ['cinque', 'utilitario', 'berlina', 'familiar', 'suv', 'mono', 'micro', 'hatch', 'furgon', 'taxi', 'escarabajo', 'kombi', 'cuatrolatas', 'muscle', 'aletas', 'woodie', 'serie', 'cuna'],
    capo: ['serie', 'figura', 'shaker', 'v8', 'doble', 'compresor', 'toma', 'pintado', 'rejilla', 'cierres', 'carbono', 'rally'], techo: ['coupe', 'vinilo', 'descapotable', 'targa', 'ventilado', 'baca'],
    accesorio: ['ninguno', 'maletero', 'antena', 'surf', 'skate', 'kayak', 'tienda', 'aleta', 'naca', 'rueda', 'escotilla'], ventana: ['ninguna', 'deflectores', 'parasol', 'lamas', 'red', 'rejillas'], aleron: ['ninguno', 'techo', 'pato', 'gt', 'doble', 'wrc'],
    paraD: ['serie', 'cromo', 'dientes', 'tubo', 'labio', 'splitter', 'canards', 'protector', 'faros'], paraT: ['serie', 'cromo', 'continental', 'tubo', 'ancho', 'enganche', 'gancho', 'difusor', 'faldillas', 'cinta'],
    escape: ['doble', 'gemelo', 'bajo', 'central', 'lateral', 'zoomies', 'ovalado', 'cuadruple', 'turbo', 'rally'], faldones: ['serie', 'cromo', 'tubos', 'bicolor', 'ninguno', 'aero', 'barro', 'aletas'],
    ruedas: ['tapacubos', 'serie', 'acero', 'cinco', 'multi', 'blanca', 'cromo', 'radios', 'malla', 'plato', 'mono', 'grava', 'aspas', 'estrella', 'bitono', 'diana'], neumatico: ['serie', 'letras', 'bajo', 'slick'], altura: ['serie', 'ras', 'rally'], extra: ['ninguna', 'spot', 'antiniebla', 'pod', 'focos', 'barra'],
    vinilo: [...VIN, 'pinstripe', 'llamas50', 'wrc', 'barro'] } },
  rarezas: { label: 'RAREZAS', base: { pintura: 'auto', acento: 'auto', vinilo: 'ninguno' }, p: {   // vehículos enteros (car-oddballs.js): el CUERPO elige cuál; el resto de piezas de forma no se monta
    cuerpo: VEH_KEYS, capo: ['serie'], techo: ['coupe'], accesorio: ['ninguno'], retro: ['ninguno'], ventana: ['ninguna'], aleron: ['ninguno'], paraD: ['serie'], paraT: ['serie'], escape: ['doble'], faldones: ['serie'],
    pintura: ['auto', ...Object.keys(PAINTS)], techoC: ['auto'], vinilo: ['ninguno'], serLado: ['ninguna'], serCapo: ['ninguna'], serTecho: ['ninguna'], serC: ['auto'], dorsal: ['ninguno'],
    faros: ['serie'], pilotos: ['serie'], extra: ['ninguna'], neon: ['ninguno', 'bajos'], cabina: ['serie'], colgante: ['ninguno'],
    ruedas: ['serie', 'acero', 'cromo', 'tacos', 'blanca', 'plato', 'cinco', 'turbina', 'neon', 'radios', 'aspas', 'estrella', 'bitono', 'diana', 'huecas'], altura: ['serie', 'monster', 'ras', 'rally'] } },
};
// chasis de cada clase: deforma las piezas (mismas piezas, otra silueta) con tramos lineales por eje [valor de serie, valor en la clase]
// y: suelo 0 · bajos .35 · cintura .77 · capó .96 · cristal 1.0-1.23 · techo 1.37 | z: trasera -2.2 · cabina -1.35..0.55 · morro 2.2 | x: costado .95
// ws: radio de la rueda · wx: ancho relativo · vk: vía relativa · wm: radio base del MONSTRUO (×1.5) — la colisión y la conducción no cambian
const CHASIS = {
  deportivo: { ws: .88, wx: .8, wm: 1, x: [[0, 0], [.95, 1.0]], y: [[0, 0], [.35, .33], [.77, .72], [1.0, .92], [1.4, 1.24], [2.5, 2.2]], z: [[-2.4, -2.4], [-1.35, -1.45], [.55, .3], [2.4, 2.42]] },   // bajo y ancho, techo algo rebajado y cabina atrasada
  truck: { ws: 1.22, wx: 1, wm: 1.34, x: [[0, 0], [.95, 1.02]], y: [[0, 0], [.27, .52], [.77, 1.08], [1.0, 1.34], [1.4, 1.8], [2.5, 2.9]], z: [[-2.4, -2.4], [-1.35, -1.2], [.55, .78], [2.4, 2.4]] },   // alto, ruedas enormes, cabina adelantada
  clasico: { ws: .86, wx: .8, wm: .97, x: [[0, 0], [.95, 1.02]], y: [[0, 0], [.35, .38], [.77, .84], [1.0, 1.04], [1.4, 1.38], [2.5, 2.45]], z: [[-2.4, -2.45], [-1.35, -1.5], [.55, .05], [2.4, 2.45]] },   // largo, capó largo y techo algo bajo
  rarezas: { ws: 1, wx: 1, x: [[0, 0], [1, 1]], y: [[0, 0], [1, 1]], z: [[0, 0], [1, 1]] },   // sin deformar: cada vehículo se dibuja a su tamaño y lleva sus ruedas (VEH[…].ch)
};
export const BODY = { deportivo: SPORT, clasico: STREET, truck: TRUCKS };   // carrocerías con dibujo, luces y proporciones propias
const pl = K => !K ? (v => v) : v => {   // tramos lineales con extrapolación por los extremos
  let i = 0; while (i < K.length - 2 && v > K[i + 1][0]) i++;
  const [a, A] = K[i], [b, B] = K[i + 1]; return A + (v - a) * (B - A) / (b - a);
};
export function chassis(cl, cuerpo) {
  let C = CHASIS[cl] || CHASIS.deportivo; if (cl === 'rarezas' && VEH[cuerpo]) C = { ...C, ...VEH[cuerpo].ch }; const own = BODY[cl]?.[cuerpo]; if (own) C = { ...C, ...own.ch };
  const mx = pl(C.x), my = pl(C.y), mz = pl(C.z);
  return { ws: C.ws, wx: C.wx || 1, wm: C.wm || C.ws * 1.2, vk: C.vk || 1, fw: C.fw ?? 1, fvk: C.fvk ?? 1, wz: C.wz, hide: C.hide, mx: v => Math.sign(v) * mx(Math.abs(v)), my, mz };
}
export const CLS_KEYS = Object.keys(CLASES);
// estilos de cada clase para el ALEATORIO: combinaciones con sentido (lo que no nombran queda casi siempre de serie)
export const STYLES = {
  deportivo: [
    ['JDM 90', { cuerpo: ['curvas', 'caja'], techo: ['coupe', 'burbuja'], aleron: ['arco', 'gt', 'pato'], paraD: ['labio', 'splitter'], ruedas: ['cinco', 'multi', 'centrolock', 'estrella'], neumatico: ['bajo'], altura: ['ras'], vinilo: ['ninguno', 'franjas', 'retro'], faros: ['serie', 'serie', 'escamoteables', 'enfado'], pilotos: ['serie', 'aros'] }],
    ['CALLEJERO', { cuerpo: ['serie', 'ancho'], capo: ['carbono', 'rendijas', 'toma'], aleron: ['gt', 'pato', 'ninguno'], paraD: ['splitter', 'labio'], ruedas: ['cinco', 'multi', 'labio', 'radios', 'aspas'], neumatico: ['bajo', 'estirado'], altura: ['ras'], vinilo: ['lineas', 'franjas', 'ninguno', 'salpicado', 'leopardo'], faros: ['serie', 'serie', 'colmillos', 'rendija'] }],
    ['CIRCUITO', { cuerpo: ['remaches', 'ancho'], capo: ['rendijas', 'cierres', 'carbono'], aleron: ['gt', 'activo', 'doble', 'cisne', 'gigante'], paraD: ['canards', 'aero', 'splitter'], paraT: ['difusor', 'f1'], ruedas: ['centrolock', 'turbina', 'aero', 'bitono'], neumatico: ['slick'], accesorio: ['airbox', 'naca'], vinilo: ['damero', 'numero', 'patrocinio', 'retro'], cabina: ['jaula', 'piloto'] }],
    ['RESISTENCIA', { cuerpo: ['prototipo', 'colalarga'], capo: ['serie', 'rendijas'], techo: ['coupe'], aleron: ['cisne', 'ninguno', 'doble'], paraD: ['serie', 'canards'], ruedas: ['aero', 'turbina', 'bitono', 'centrolock'], neumatico: ['slick'], accesorio: ['ninguno'], vinilo: ['retro', 'damero', 'zigzag', 'patrocinio'], faros: ['serie'], pilotos: ['serie'] }],
    ['HIPERDEPORTIVO', { cuerpo: ['hiper', 'cuna'], capo: ['carbono', 'serie', 'rendijas'], techo: ['coupe', 'targa'], aleron: ['ninguno', 'activo'], paraD: ['splitter', 'aero'], paraT: ['f1', 'difusor'], ruedas: ['huecas', 'aspas', 'centrolock'], neumatico: ['bajo'], vinilo: ['ninguno', 'placa', 'pixel'], faros: ['serie', 'rendija'] }],
    ['GRAN TURISMO', { cuerpo: ['shooting'], capo: ['rendijas', 'serie'], techo: ['coupe'], aleron: ['techo', 'ninguno'], ruedas: ['multi', 'labio', 'radios'], vinilo: ['ninguno', 'franjas'], patron: ['ninguno', 'bajos'], faros: ['serie'], acabado: ['metal', 'perla', 'caramelo'] }],
    ['BOSOZOKU', { cuerpo: ['cuna', 'ancho'], paraD: ['kaido'], escape: ['takeyari'], aleron: ['gigante'], vinilo: ['rayo', 'llamas', 'marea', 'zigzag'], neon: ['completo', 'bajos'], caida: ['fuerte', 'extrema'] }],
    ['NOCTURNO', { aleron: ['neon', 'techo'], faldones: ['neon'], ruedas: ['neon', 'mono', 'huecas'], neon: ['completo', 'faldones', 'pasos', 'contorno'], lunas: ['oscuras'], vinilo: ['ninguno', 'lineas', 'placa'], faros: ['tira', 'angel', 'rendija', 'ciclope'] }],
  ],
  truck: [
    ['DE OBRA', { cuerpo: ['volquete', 'cisterna', 'basura', 'grua'], techo: ['coupe'], pintura: ['amarillo', 'naranja', 'verde', 'blanco', 'azul'], extra: ['balizas'], vinilo: ['ninguno'] }],
    ['RUTA LARGA', { cuerpo: ['cabeza'], techo: ['coupe'], pintura: ['granate', 'marino', 'negro', 'petroleo', 'uva'], ruedas: ['cromo', 'beadlock'], extra: ['ninguna', 'barra'], vinilo: ['ninguno', 'llamas'] }],
    ['MILITAR', { cuerpo: ['blindado'], techo: ['coupe'], pintura: ['arena', 'camuflaje', 'negro'], vinilo: ['camo', 'ninguno'], extra: ['barra', 'focos'] }],
    ['TODOTERRENO', { cuerpo: ['jeep', 'pickup'], techo: ['baca'], accesorio: ['tienda', 'kayak', 'rueda', 'snorkel'], paraD: ['cabrestante', 'guarda'], paraT: ['repuesto', 'enganche'], ruedas: ['beadlock', 'tacos'], extra: ['focos', 'barra'], vinilo: ['barro', 'camo', 'ninguno'] }],
    ['DE TRABAJO', { cuerpo: ['camion', 'furgo', 'pickup'], techo: ['alto', 'coupe'], paraD: ['bullbar', 'pala', 'tubo'], extra: ['balizas'], ruedas: ['acero', 'cinco'], faldones: ['estribos'], vinilo: ['ninguno', 'bicolor', 'franjas'] }],
    ['MONSTRUO', { cuerpo: ['pickup'], altura: ['monster'], ruedas: ['tacos'], paraD: ['guarda', 'bullbar'], escape: ['chimenea'], vinilo: ['llamas', 'rayo', 'camo'] }],
  ],
  clasico: [   // las carrocerías con piezas propias (set) las traen puestas: aquí solo lo que varía
    ['DE CIUDAD', { cuerpo: ['cinque', 'micro', 'utilitario'], pintura: ['crema', 'menta', 'celeste', 'rojo', 'amarillo', 'coral', 'blanco'], vinilo: ['ninguno', 'ninguno', 'franjas'] }],
    ['DE FAMILIA', { cuerpo: ['familiar', 'mono', 'suv', 'berlina'], pintura: ['plata', 'grafito', 'marino', 'granate', 'blanco', 'bosque'], accesorio: ['ninguno', 'ninguno', 'kayak', 'surf'], vinilo: ['ninguno'], acabado: ['brillo', 'metal'] }],
    ['DE FAENA', { cuerpo: ['furgon', 'taxi', 'cuatrolatas'], vinilo: ['ninguno', 'ninguno', 'bicolor'] }],
    ['VERANO DEL 67', { cuerpo: ['kombi', 'escarabajo'], pintura: ['turquesa', 'naranja', 'celeste', 'coral', 'menta', 'verde'], accesorio: ['ninguno', 'surf'], serLado: ['ninguna', 'ninguna', 'estrellas', 'cerezos'], vinilo: ['ninguno'] }],
    ['TUNEADO', { cuerpo: ['hatch', 'utilitario', 'berlina'], aleron: ['techo', 'gt', 'wrc'], ruedas: ['multi', 'cinco', 'malla', 'bitono'], altura: ['ras'], neumatico: ['bajo'], paraD: ['splitter', 'labio'], vinilo: ['franjas', 'ninguno', 'llamas', 'patrocinio'], neon: ['bajos', 'ninguno'] }],
    ['AÑOS 50', { cuerpo: ['aletas', 'woodie'], paraD: ['dientes', 'cromo'], paraT: ['continental', 'cromo'], ruedas: ['blanca', 'cromo', 'tapacubos'], faldones: ['cromo'], escape: ['gemelo'], vinilo: ['pinstripe', 'ninguno'], capo: ['figura'] }],
    ['MUSCLE', { cuerpo: ['muscle'], capo: ['shaker', 'v8', 'doble', 'compresor'], ruedas: ['cinco', 'radios', 'acero'], aleron: ['pato', 'ninguno'], escape: ['lateral', 'zoomies', 'doble'], vinilo: ['franjas', 'bicolor', 'ninguno'] }],
    ['HOT ROD', { cuerpo: ['muscle', 'aletas'], capo: ['v8', 'compresor'], techo: ['descapotable', 'vinilo'], vinilo: ['llamas50'], ruedas: ['cromo', 'malla'], altura: ['ras'], escape: ['lateral', 'zoomies'] }],
  ],
  rarezas: VEH_KEYS.map(v => [VEH[v].label, { cuerpo: [v], pintura: ['auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'rosa', 'morado', 'cian', 'oro'], ...Object.fromEntries(Object.entries(VEH[v].set).map(([k, x]) => [k, [x]])) }]),   // cada vehículo, casi siempre con su pintura
};
export const CLS_TAG = { deportivo: 'BAJO, DURO Y RÁPIDO', truck: 'GRANDE, ALTO Y RUIDOSO', clasico: 'LOS QUE VES POR LA CALLE', rarezas: 'NI PREGUNTES' };
// coches de fábrica: ejemplos de lo que da de sí cada clase (MIS COCHES · DE FÁBRICA)
export const FACTORY = [
  ['ARCO NARANJA', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'naranja', cuerpo: 'curvas', techo: 'burbuja', capo: 'serie', aleron: 'arco', paraD: 'labio', paraT: 'serie', escape: 'ovalado', ruedas: 'cinco', neumatico: 'bajo', altura: 'ras', vinilo: 'ninguno', acabado: 'metal' }],
  ['BAYSIDE', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'azul', cuerpo: 'caja', techo: 'coupe', capo: 'serie', aleron: 'gt', paraD: 'splitter', paraT: 'difusor', escape: 'titanio', ruedas: 'multi', neumatico: 'bajo', altura: 'ras', vinilo: 'ninguno', acabado: 'perla' }],
  ['SOMBRA', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'negro', cuerpo: 'ancho', techo: 'coupe', capo: 'carbono', aleron: 'pato', paraD: 'aero', paraT: 'difusor', escape: 'doble', ruedas: 'aspas', llantaC: 'grafito', pinzaC: 'rojo', neumatico: 'bajo', altura: 'ras', lunas: 'oscuras', vinilo: 'ninguno', acabado: 'mate' }],
  ['TOUGE', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'blanco', patron: 'bajos', patronC: 'negro', cuerpo: 'serie', capo: 'carbono', paraD: 'splitter', ruedas: 'centrolock', neumatico: 'bajo', altura: 'ras', vinilo: 'ninguno', faros: 'escamoteables', serLado: 'kana', banda: 'TOUGE' }],
  ['NEÓN NOCTURNO', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'uva', cuerpo: 'cuna', techo: 'fastback', capo: 'rendijas', aleron: 'neon', paraD: 'aero', paraT: 'f1', escape: 'trapecio', ruedas: 'huecas', faldones: 'neon', neon: 'contorno', neonC: 'fucsia', neonModo: 'motor', lunas: 'oscuras', faros: 'tira', pilotos: 'tira', vinilo: 'ninguno' }],
  ['GT AMARILLO', { clase: 'deportivo', pintura: 'amarillo', cuerpo: 'remaches', capo: 'cierres', accesorio: 'airbox', aleron: 'gigante', paraD: 'canards', paraT: 'difusor', escape: 'titanio', ruedas: 'turbina', neumatico: 'slick', vinilo: 'damero', dorsal: '23', serTecho: 'dorsal' }],
  ['24 HORAS', { clase: 'deportivo', pintura: 'hielo', acento: 'rojo', cuerpo: 'prototipo', aleron: 'cisne', ruedas: 'aero', neumatico: 'slick', vinilo: 'retro', dorsal: '9', patron: 'cola', patronC: 'electrico', escape: 'central' }],
  ['DIEZ TROMPETAS', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'fluor', cuerpo: 'hiper', capo: 'carbono', aleron: 'ninguno', paraD: 'splitter', paraT: 'f1', escape: 'trapecio', ruedas: 'aspas', llantaC: 'negro', pinzaC: 'fluor', neumatico: 'bajo', vinilo: 'ninguno' }],
  ['RECTA INFINITA', { clase: 'deportivo', pintura: 'celeste', acento: 'mandarina', cuerpo: 'colalarga', aleron: 'ninguno', paraT: 'rejilla', ruedas: 'turbina', vinilo: 'franjas', dorsal: '20', patron: 'morro', patronC: 'mandarina' }],
  ['FIN DE SEMANA', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'bosque', acento: 'crema', cuerpo: 'shooting', capo: 'rendijas', aleron: 'techo', escape: 'cuadruple', ruedas: 'multi', llantaC: 'oro', vinilo: 'ninguno', acabado: 'caramelo' }],
  ['PÓSTER 85', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'rojo', cuerpo: 'cuna', aleron: 'gigante', paraD: 'labio', paraT: 'rejilla', escape: 'cuadruple', ruedas: 'mono', llantaC: 'plata', vinilo: 'ninguno' }],
  ['TODO CROMO', { clase: 'deportivo', dorsal: 'ninguno', acabado: 'platino', cuerpo: 'curvas', aleron: 'pato', ruedas: 'cinco', vinilo: 'ninguno', lunas: 'oscuras', huella: 'rayo' }],
  ['TECLADO', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'negro', acabado: 'led', cuerpo: 'cuna', techo: 'fastback', aleron: 'neon', ruedas: 'neon', vinilo: 'ninguno', lunas: 'oscuras', neon: 'bajos', neonC: 'cian', neonModo: 'arcoiris', huella: 'arcoiris' }],
  ['VOLCÁN', { clase: 'deportivo', dorsal: 'ninguno', pintura: 'negro', acabado: 'lava', cuerpo: 'hiper', aleron: 'ninguno', paraT: 'f1', ruedas: 'aspas', llantaC: 'negro', vinilo: 'ninguno', lunas: 'fuego', neon: 'bajos', neonC: 'naranja', huella: 'fuego' }],
  ['ARLEQUÍN', { clase: 'clasico', dorsal: 'ninguno', pintura: 'amarillo', acento: 'rojo', patron: 'arlequin', patronC: 'electrico', cuerpo: 'hatch', capo: 'serie', aleron: 'techo', techo: 'coupe', accesorio: 'ninguno', ventana: 'ninguna', extra: 'ninguna', paraD: 'serie', paraT: 'serie', faldones: 'serie', ruedas: 'bitono', altura: 'serie', vinilo: 'ninguno' }],
  ['MONSTRUO', { clase: 'truck', pintura: 'lima', cuerpo: 'pickup', altura: 'monster', ruedas: 'tacos', paraD: 'guarda', extra: 'barra', escape: 'chimenea', accesorio: 'ninguno', vinilo: 'llamas' }],
  ['EXPEDICIÓN', { clase: 'truck', pintura: 'arena', cuerpo: 'jeep', techo: 'baca', accesorio: 'tienda', paraD: 'cabrestante', paraT: 'repuesto', escape: 'bajo', faldones: 'estribos', ruedas: 'beadlock', extra: 'focos', vinilo: 'barro', ventana: 'deflectores' }],
  ['REPARTO', { clase: 'truck', pintura: 'azul', cuerpo: 'camion', techo: 'alto', extra: 'balizas', paraD: 'bullbar', faldones: 'estribos', ruedas: 'acero', banda: 'EXPRESS' }],
  ['A POR EL PAN', { clase: 'clasico', cuerpo: 'cinque', pintura: 'crema' }],
  ['SEGUNDA MANO', { clase: 'clasico', cuerpo: 'utilitario' }],
  ['COCHE DE EMPRESA', { clase: 'clasico', cuerpo: 'berlina', acabado: 'metal' }],
  ['PUERTO Y PLAYA', { clase: 'clasico', cuerpo: 'familiar', accesorio: 'kayak' }],
  ['A POR LOS NIÑOS', { clase: 'clasico', cuerpo: 'suv' }],
  ['SIETE PLAZAS', { clase: 'clasico', cuerpo: 'mono' }],
  ['CABE AQUÍ', { clase: 'clasico', cuerpo: 'micro' }],
  ['LLEGO EN 5 MIN', { clase: 'clasico', cuerpo: 'furgon' }],
  ['TARIFA 2', { clase: 'clasico', cuerpo: 'taxi' }],
  ['EL DEL ABUELO', { clase: 'clasico', cuerpo: 'cuatrolatas' }],
  ['FLORES', { clase: 'clasico', cuerpo: 'escarabajo' }],
  ['VERANO ETERNO', { clase: 'clasico', cuerpo: 'kombi', accesorio: 'surf' }],
  ['ESCOMBROS', { clase: 'truck', cuerpo: 'volquete' }],
  ['ASISTENCIA', { clase: 'truck', cuerpo: 'grua' }],
  ['RUTA 66', { clase: 'truck', cuerpo: 'cabeza' }],
  ['TURNO DE NOCHE', { clase: 'truck', cuerpo: 'basura' }],
  ['INFLAMABLE', { clase: 'truck', cuerpo: 'cisterna' }],
  ['PATRULLA', { clase: 'truck', cuerpo: 'blindado' }],
  ['CRUCERO 57', { clase: 'clasico', pintura: 'celeste', cuerpo: 'aletas', paraD: 'dientes', paraT: 'continental', ruedas: 'blanca', faldones: 'cromo', escape: 'gemelo', capo: 'figura', vinilo: 'pinstripe', extra: 'spot' }],
  ['HOT ROD', { clase: 'clasico', pintura: 'negro', cuerpo: 'muscle', capo: 'v8', vinilo: 'llamas50', ruedas: 'cromo', escape: 'lateral', techo: 'descapotable', paraD: 'cromo', altura: 'ras' }],
  ['FAMILIAR', { clase: 'clasico', pintura: 'verde', cuerpo: 'woodie', accesorio: 'maletero', ruedas: 'tapacubos', paraD: 'cromo', paraT: 'cromo', techo: 'vinilo' }],
  ['RUTA ESCOLAR', { clase: 'rarezas', cuerpo: 'bus', ruedas: 'acero' }],
  ['MOSTAZA', { clase: 'rarezas', cuerpo: 'perrito', ruedas: 'serie', neon: 'bajos', neonC: 'ambar' }],
  ['ALFOMBRA ROJA', { clase: 'rarezas', cuerpo: 'limusina', ruedas: 'cromo', faroC: 'xenon', acabado: 'metal' }],
  ['RETIRADA', { clase: 'rarezas', cuerpo: 'tanque', altura: 'serie' }],
  ['ÚLTIMO TREN', { clase: 'rarezas', cuerpo: 'tren', ruedas: 'acero' }],
  ['GUARDACOSTAS', { clase: 'rarezas', cuerpo: 'anfibio', ruedas: 'tacos' }],
  ['ESCUADRÓN 5', { clase: 'rarezas', cuerpo: 'nave', faroC: 'xenon', estela: 'neon', neonC: 'cian' }],
  ['PARQUE 3', { clase: 'rarezas', cuerpo: 'bomberos', ruedas: 'acero' }],
  ['AÑO NUEVO', { clase: 'rarezas', cuerpo: 'dragon', ruedas: 'radios' }],
  ['PERISCOPIO', { clase: 'rarezas', cuerpo: 'submarino', ruedas: 'acero' }],
  ['TRES BOLAS', { clase: 'rarezas', cuerpo: 'helados', ruedas: 'blanca' }],
  ['PAGODA EXPRÉS', { clase: 'rarezas', cuerpo: 'tuktuk', ruedas: 'cromo', estela: 'neon', neonC: 'cian' }],
  ['CRETÁCICO', { clase: 'rarezas', cuerpo: 'dino', ruedas: 'tacos', altura: 'rally' }],
  ['REBAJAS', { clase: 'rarezas', cuerpo: 'carrito', ruedas: 'cromo' }],
  ['SOBREMESA', { clase: 'rarezas', cuerpo: 'sofa', ruedas: 'cromo' }],
  ['ESPUMA', { clase: 'rarezas', cuerpo: 'banera', ruedas: 'radios' }],
  ['HORA DEL BAÑO', { clase: 'rarezas', cuerpo: 'pato', ruedas: 'serie' }],
  ['TALLA 45', { clase: 'rarezas', cuerpo: 'zapatilla', ruedas: 'serie' }],
  ['NOCTURNO EN DO', { clase: 'rarezas', cuerpo: 'piano', ruedas: 'cromo' }],
  ['AL ABORDAJE', { clase: 'rarezas', cuerpo: 'pirata', ruedas: 'radios' }],
  ['MEDIANOCHE', { clase: 'rarezas', cuerpo: 'calabaza', ruedas: 'radios', llantaC: 'oro' }],
  ['ROSSO CORSA', { clase: 'rarezas', cuerpo: 'berlinetta', ruedas: 'cinco', llantaC: 'plata' }],
  ['CUARTO DE MILLA', { clase: 'rarezas', cuerpo: 'biturbo', ruedas: 'cinco', llantaC: 'grafito' }],
  ['PUERTO DE MONTAÑA', { clase: 'rarezas', cuerpo: 'gtazul', ruedas: 'cinco', llantaC: 'oro' }],
].map(([name, cfg]) => ({ name, cfg: norm(cfg.clase === 'deportivo' ? cfg : { ...bodySet(cfg.clase, cfg.cuerpo), ...cfg }) }));
export const okIn = (cl, k, v) => { const l = (CLASES[cl] || CLASES.deportivo).p[k]; return !l || l.includes(v); };
const misfit = (cl, c) => Object.keys(CLASES[cl].p).filter(k => !okIn(cl, k, c[k])).length;
const nearest = c => CLS_KEYS.reduce((b, cl) => misfit(cl, c) < misfit(b, c) ? cl : b, 'deportivo');   // la clase que obliga a cambiar menos piezas
export function inClass(c, cl) { c.clase = cl; for (const k of ORDER) if (c[k] === undefined) c[k] = DEFAULT[k]; for (const [k, l] of Object.entries(CLASES[cl].p)) if (l && !l.includes(c[k])) c[k] = l[0]; return c; }   // y nada vacío: lo que falte, lo de serie   // ajusta lo que no encaje a la pieza de serie de la clase
DEFAULT.clase = 'deportivo';
// piezas que le van a cada carrocería (set); al cambiar de una a otra se ponen solo donde siguen puestas las de la anterior
export function bodySet(cl, cuerpo) { return BODY[cl]?.[cuerpo]?.set || {}; }
export function suit(cl, from, to, c) {
  const o = {}, A = bodySet(cl, from), B = bodySet(cl, to), { p, base } = CLASES[cl], first = k => cl === 'deportivo' ? p[k][0] : base[k] ?? (!p[k] || p[k].includes(DEFAULT[k]) ? DEFAULT[k] : p[k][0]);
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) if (c[k] === (A[k] ?? first(k)) || c[k] === first(k)) o[k] = B[k] ?? first(k);
  return o;
}
// la clase RALLY se quitó (22-dic-2026): sus coches guardados y sus códigos pasan a DE CALLE (compacto) o, con carrocería de deportivo, a DEPORTIVO
function noRally(o) {
  if (o.clase !== 'rally') return o;
  const own = !['serie', 'ancho', 'remaches', 'shooting'].includes(o.cuerpo);
  return { ...o, clase: own ? 'clasico' : 'deportivo', cuerpo: own ? 'hatch' : o.cuerpo };
}
export const nameOf = (k, v) => (MODULES[k].n && MODULES[k].n[v]) || String(v).toUpperCase();
export const partName = nameOf;   // nombre visible de una pieza (modo creador)

// desbloqueos: letras D-R-I-F-T-F-L-I-P recogidas y zonas con récord (lo que ya guarda el juego)
const LOCKS = Object.fromEntries(Object.entries(BOSS).map(([id, [name, zone]]) => ['holo:' + id, { jefe: zone, name }]));   // 15-dic (usuario): ninguna pieza bloqueada, salvo las proyecciones de los jefes (se ganan venciéndoles)
export function progress() {
  let letras = 0, zonas = 0;
  try { letras = (JSON.parse(localStorage.getItem('driftflip.letras')) || []).length; } catch {}
  try { zonas = Object.keys(JSON.parse(localStorage.getItem('driftflip.zonas')) || {}).length; } catch {}
  let jefes = {}; try { jefes = JSON.parse(localStorage.getItem('driftflip.rivales')) || {}; } catch {}
  return { letras, zonas, jefes };
}
export const holoOpen = pr => (pr || progress()).jefes.cero === 1;   // las proyecciones enteras son el regalo de CERO (DISENO.md §17.13): antes ni se ven en el taller
export function lockOf(k, v, pr) { const L = LOCKS[k + ':' + v]; if (k === 'holo' && v && v !== 'ninguna' && !holoOpen(pr = pr || progress())) return 'VENCE A CERO'; if (!L) return null; pr = pr || progress(); if (L.jefe) return pr.jefes[L.jefe] === 1 ? null : 'VENCE A ' + L.name; return (L.letras && pr.letras < L.letras) ? L.letras + ' LETRAS' : (L.zonas && pr.zonas < L.zonas) ? L.zonas + (L.zonas > 1 ? ' ZONAS' : ' ZONA') + ' CON RÉCORD' : null; }

// config guardada → config completa y válida (las piezas nuevas toman su valor por defecto)
export function norm(o) {
  const c = { ...DEFAULT }; if (!o || typeof o !== 'object') return c;
  o = noRally(o);
  for (const k of ORDER) { const M = MODULES[k]; if (M.text) { if (typeof o[k] === 'string') c[k] = clean(o[k], M.text); } else if (o[k] in M.v) c[k] = o[k]; }
  if (o.clase in CLASES) for (const [k, v] of Object.entries(CLASES[o.clase].base)) if (!(o[k] in MODULES[k].v)) c[k] = v;   // lo que no trae: lo de serie de su clase (una rareza sin pintura sale con la de su vehículo, no naranja)
  inClass(c, o.clase in CLASES ? o.clase : nearest(c));   // coche de antes de las clases o de OG: pasa a la clase más cercana
  if (MODULES.tDer.tune && (+c.tDer) + (+c.tGir) + (+c.tTur) > TUNE_PTS) c.tDer = c.tGir = c.tTur = '2';
  return c;
}
