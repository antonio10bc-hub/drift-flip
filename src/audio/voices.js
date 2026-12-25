// Drift Flip · voces: motores, claxon de cada vehículo, marchas y paisaje sonoro de cada sitio.

// timbre de motor según el escape montado en el Taller
export const ENGINES = {
  doble: { vol: 0.75, knock: 0.12, gear: 0.6, cyl: 6, amp: [1, .9, .97, .92, 1, .88], tim: [1, 1, 1, 1, 1, 1], res: [[105, 40, 1], [380, 120, .55], [1350, 500, .22]], comb: 2.4, fb: .4, rough: .25, drive: 2.2, nz: .3, crackle: .5, turbo: 1, red: 7400, idle: 850 },   // 6 en línea turbo
  central: { vol: 0.68, knock: 0.15, gear: 0.8, cyl: 4, amp: [1, .93, .98, .9], tim: [1, 1, 1, 1], res: [[150, 60, 1], [620, 200, .6], [2100, 700, .3]], comb: 1.7, fb: .35, rough: .2, drive: 2.6, nz: .45, crackle: .7, turbo: .8, red: 8200, idle: 950 },   // 4 cilindros rabioso
  cuadruple: { vol: 0.65, knock: 0.1, gear: 0.3, cyl: 8, amp: [1, .62, 1, .75, .92, .58, 1, .7], tim: [1.12, .9, 1.08, .92, 1.1, .9, 1.06, .94], res: [[78, 30, 1], [290, 110, .5], [1050, 450, .2]], comb: 3.2, fb: .45, rough: .45, drive: 2.4, nz: .25, crackle: .4, turbo: 0, red: 6800, idle: 700 },   // V8 cruzado (borboteo)
  lateral: { vol: 0.6, knock: 0.12, gear: 0.5, cyl: 8, amp: [1, .85, 1, .85, 1, .85, 1, .85], tim: [1, 1, 1, 1, 1, 1, 1, 1], res: [[95, 50, 1], [480, 180, .7], [1800, 600, .35]], comb: 1.4, fb: .3, rough: .3, drive: 3.2, nz: .5, crackle: 1, turbo: 0, red: 7800, idle: 800 },   // V8 plano, tubos laterales a pelo
  zoomies: { vol: 0.62, knock: 0.14, gear: 1.2, cyl: 8, amp: [1, .55, 1, .7, .95, .5, 1, .65], tim: [1.15, .87, 1.1, .9, 1.12, .88, 1.08, .92], res: [[70, 35, 1], [260, 120, .6], [950, 500, .3]], comb: 1.1, fb: .25, rough: .55, drive: 3.6, nz: .55, crackle: 1.2, turbo: .5, red: 7000, idle: 750 },   // V8 de drag sin silencioso
  ovalado: { vol: 0.78, knock: 0.16, gear: 0.4, cyl: 4, amp: [1, .7, .95, .66], tim: [1.18, .84, 1.14, .88], res: [[120, 45, 1], [450, 150, .5], [1500, 500, .2]], comb: 2.8, fb: .42, rough: .35, drive: 2.1, nz: .3, crackle: .5, turbo: 1.1, red: 7600, idle: 850 },   // bóxer (retumbo irregular)
  rally: { vol: 0.69, knock: 0.16, gear: 1.6, cyl: 5, amp: [1, .9, .95, .88, .97], tim: [1, 1, 1, 1, 1], res: [[125, 55, 1], [520, 170, .6], [1900, 650, .3]], comb: 2, fb: .38, rough: .3, drive: 2.6, nz: .4, crackle: 1.4, turbo: 1.4, red: 7800, idle: 900 },   // 5 cilindros con antilag
};
// voces propias de cada clase (MOTOR · DE LA CLASE)
Object.assign(ENGINES, {
  v10: { vol: 0.55, knock: 0.1, gear: 0.9, cyl: 10, amp: [1, .92, .97, .9, 1, .94, .96, .9, 1, .93], tim: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], res: [[170, 70, 1], [700, 240, .6], [2600, 800, .35]], comb: 1.5, fb: .3, rough: .15, drive: 2.8, nz: .35, crackle: .8, turbo: 0, red: 9200, idle: 1000 },   // deportivo: aullido agudo
  diesel: { vol: 0.81, knock: 0.5, gear: 0.3, cyl: 8, amp: [1, .8, 1, .85, 1, .8, 1, .85], tim: [1.05, .95, 1.04, .96, 1.05, .95, 1.03, .97], res: [[60, 25, 1], [220, 90, .6], [800, 350, .25]], comb: 3.6, fb: .5, rough: .6, drive: 2, nz: .7, crackle: .2, turbo: 1.6, red: 4800, idle: 650 },   // truck: turbodiésel ronco
  clasico: { vol: 0.72, knock: 0.12, gear: 0.2, cyl: 8, amp: [1, .55, 1, .7, .95, .5, 1, .65], tim: [1.2, .84, 1.15, .88, 1.18, .85, 1.12, .9], res: [[68, 28, 1], [250, 100, .55], [900, 400, .22]], comb: 3.4, fb: .48, rough: .55, drive: 2.2, nz: .3, crackle: .9, turbo: 0, red: 5800, idle: 700 },   // V8 gordo y perezoso
  petardo: { vol: 0.92, knock: 0.3, gear: 0.2, cyl: 2, amp: [1, .6], tim: [1.3, .7], res: [[200, 80, 1], [900, 300, .7], [3200, 1000, .4]], comb: 1.2, fb: .2, rough: .8, drive: 3.5, nz: .6, crackle: 1.6, turbo: 0, red: 9500, idle: 1200 },   // rarezas: bicilíndrico de juguete
});
export const CLASS_VOICE = { deportivo: 'v10', truck: 'diesel', clasico: 'clasico', rarezas: 'petardo' };
export const HONK_CLS = { x: { f: [415, 525], w: 'sawtooth', bp: 480, d: .3 }, deportivo: { f: [560, 700], w: 'square', bp: 640, d: .22 }, truck: { f: [150, 190, 226], w: 'sawtooth', bp: 260, d: .6 }, clasico: { f: [330, 415], w: 'triangle', bp: 380, d: .45 }, rarezas: { f: [780, 1040], w: 'square', bp: 900, d: .14 } };
export const CLASS_HORN = { deportivo: 'doble', truck: 'barco', clasico: 'cucaracha', rarezas: 'pato' };
// rarezas y coches de calle: cada uno (CUERPO) con su motor y su claxon
export const VEH_VOICE = { bus: 'diesel', perrito: 'petardo', limusina: 'clasico', tanque: 'diesel', tren: 'diesel', anfibio: 'rally', nave: 'v10', bomberos: 'diesel', dragon: 'clasico', submarino: 'diesel', helados: 'petardo', tuktuk: 'petardo', dino: 'rally', carrito: 'v10', sofa: 'clasico', banera: 'petardo', berlinetta: 'v10', biturbo: 'rally', gtazul: 'rally', pato: 'petardo', zapatilla: 'petardo', piano: 'v10', pirata: 'diesel', calabaza: 'clasico',
  cinque: 'petardo', micro: 'petardo', escarabajo: 'petardo', kombi: 'petardo', cuatrolatas: 'petardo', utilitario: 'doble', berlina: 'doble', hatch: 'doble', familiar: 'doble', suv: 'diesel', mono: 'diesel', furgon: 'diesel', taxi: 'diesel' };   // y los de calle: los V8 se quedan para los antiguos
export const VEH_HORN = { bus: 'doble', perrito: 'pato', limusina: 'melodia', tanque: 'barco', tren: 'barco', anfibio: 'bocinita', nave: 'triple', bomberos: 'triple', dragon: 'melodia', submarino: 'barco', helados: 'melodia', tuktuk: 'bocinita', dino: 'barco', carrito: 'triple', sofa: 'cucaracha', banera: 'pato', berlinetta: 'doble', biturbo: 'doble', gtazul: 'doble', pato: 'pato', zapatilla: 'bocinita', piano: 'melodia', pirata: 'barco', calabaza: 'melodia',
  cinque: 'bocinita', micro: 'bocinita', cuatrolatas: 'bocinita', utilitario: 'doble', berlina: 'doble', hatch: 'doble', familiar: 'doble', suv: 'doble', mono: 'doble', furgon: 'doble', taxi: 'doble' };
export const vehOf = c => c && (c.clase === 'rarezas' || c.clase === 'clasico') ? c.cuerpo : null;
export const GEARS = [500, 300, 212, 162, 130, 105, 87];   // rpm por m/s en cada marcha
// paisaje sonoro de los circuitos (race:id) y del aeropuerto (air:zona): peso de cada capa de ambiente y sucesos al azar (ev)
export const AMB_MAP = {
  'race:costa': { sea: .55, city: .05, wind: .1, ev: 'puerto' }, 'race:tokio': { city: .25, ev: 'centro' }, 'race:sabana': { wind: .25, leaves: .12, ev: 'parque' },
  'race:rio': { city: .15, sea: .25, leaves: .1, ev: 'parque' }, 'race:capadocia': { wind: .3, ev: 'monte' }, 'race:yucatan': { leaves: .3, ev: 'parque' },
  'race:sidney': { sea: .45, city: .1, ev: 'puerto' }, 'race:alpes': { wind: .5, ev: 'monte' }, 'race:muralla': { wind: .35, leaves: .05, ev: 'monte' },
  'air:runway': { jet: .6, wind: .15, ev: 'aero' }, 'air:pistas': { jet: .45, wind: .1, ev: 'aero' }, 'air:terminal': { jet: .18, city: .12, ev: 'aero' },
  'air:hoteles': { city: .24, wind: .05, ev: 'centro' }, 'air:mercado': { city: .22, leaves: .06, ev: 'centro' },
  'air:nudo': { city: .2, jet: .1, wind: .06, ev: 'centro' }, 'air:llegadas': { jet: .2, city: .15, ev: 'aero' }, 'air:hangares': { jet: .2, ind: .1, ev: 'taller' }, 'air:cintas': { jet: .12, ind: .2, ev: 'muelle' }, 'air:nave': { jet: .15, ind: .14, ev: 'taller' }, 'air:carga': { jet: .2, ind: .14, ev: 'muelle' },
}, AMB_DEF = { city: .08, wind: .1, ev: 'none' };
