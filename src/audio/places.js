// Drift Flip · quién suena en cada sitio (DISENO.md §28). Los instrumentos son los de kit.js.
// mel: toca trucos, cobros, puestos y medallas en el tono del tema que suena · hit: el golpe grave de cada premio · acc: el remate seco
// bed: fondo que da la vuelta, con su peso · ev: lo que se oye a lo lejos [sonido, cuánto sale, volumen, grave..agudo]
export const PLACES = {
  ciudad: { mel: 'cencerro', hit: 'b808', acc: 'palmada' },   // phonk de derrape: cencerro, bajo y disco rayado
  yermo: { mel: 'piano', hit: 'b808', acc: 'palos' },
  air: { mel: 'piano', hit: 'sordo', acc: 'palmada' },
  'race:costa': { mel: 'acordeon', hit: 'surdo', acc: 'palmada', bed: ['chicharras', .03], ev: [['gaviota', 5, .5, .85, 1.15], ['yate', 2, .7, .9, 1.1]] },
  'race:tokio': { mel: 'koto', hit: 'taiko', acc: 'palos', ev: [['andenes', 3, .3, .98, 1.02], ['chirridos', 3, .16, 1, 1]] },
  'race:sabana': { mel: 'kalimba', hit: 'djembe', acc: 'palos', bed: ['chicharras', .05], ev: [['leon', 3, .9, .85, 1.05], ['elefante', 1, .35, .8, .95], ['corneja', 2, .3, .9, 1.1]] },
  'race:rio': { mel: 'agogo', hit: 'surdo', acc: 'silbato', ev: [['batucada', 5, .55, .97, 1.03], ['cuica', 2, .3, .9, 1.15], ['gaviota', 1, .3, .9, 1.1]] },
  'race:capadocia': { mel: 'laud', hit: 'darbuka', acc: 'palmada', ev: [['globo', 4, .8, .85, 1.1], ['aguila', 2, .25, .85, 1]] },
  'race:yucatan': { mel: 'marimba', hit: 'djembe', acc: 'palos', bed: ['selva', .06], ev: [['tucan', 4, .35, .9, 1.15], ['mono', 2, .6, .85, 1.05]] },
  'race:sidney': { mel: 'surf', hit: 'surdo', acc: 'palos', ev: [['cucaburra', 3, .4, .92, 1.08], ['gaviota', 3, .45, .85, 1.1], ['didge', 1, .5, .95, 1.05]] },
  'race:alpes': { mel: 'esquila', hit: 'taiko', acc: 'palmada', ev: [['vacas', 4, .4, .9, 1.1], ['aguila', 2, .25, .85, 1], ['corneja', 1, .3, .95, 1.15]] },
  'race:muralla': { mel: 'guzheng', hit: 'taiko', acc: 'palos', ev: [['gong', 2, .7, .9, 1.1], ['aguila', 2, .22, .85, 1], ['flauta', 1, .2, .74, 1.12]] },
};
export const placeOf = id => PLACES[id] || (id && id.startsWith('air:') ? PLACES.air : PLACES.ciudad);

// el motivo de cada jefe: suena cuando te reta, cuando va a por ti y al acabar el duelo. i: instrumento · n: [semitonos sobre la tónica, golpe en semicorcheas] · h: su golpe
export const JEFES = {
  chispa: { i: 'agogo', n: [[0, 0], [7, 1], [12, 2], [7, 3], [15, 4]], h: 'palmada' },
  neon: { i: 'consola', n: [[0, 0], [3, 2], [7, 3], [10, 5], [12, 6]], h: 'b808' },
  brasa: { i: 'guitarra', n: [[0, 0], [0, 2], [3, 3], [5, 5], [0, 7]], h: 'b808' },
  marea: { i: 'surf', n: [[12, 0], [10, 1], [7, 2], [5, 3], [3, 4], [0, 5]], h: 'surdo' },
  rayo: { i: 'metal', n: [[0, 0], [12, 1], [11, 2], [12, 3]], h: 'taiko' },
  pixel: { i: 'consola', n: [[0, 0], [4, 1], [7, 2], [12, 3], [16, 4], [24, 5]], h: 'palmada' },
  cobra: { i: 'flauta', n: [[0, 0], [1, 2], [4, 3], [1, 5], [0, 6]], h: 'darbuka' },
  oxido: { i: 'yunque', n: [[0, 0], [0, 3], [-5, 4], [0, 6]], h: 'sordo' },
  ciclon: { i: 'flauta', n: [[0, 0], [3, 1], [6, 2], [9, 3], [12, 4], [15, 5]], h: 'taiko' },
  titan: { i: 'metal', n: [[-12, 0], [-12, 3], [-11, 6]], h: 'sordo' },
  menta: { i: 'koto', n: [[12, 0], [7, 2], [9, 3], [4, 5], [0, 7]], h: 'palos' },
  farol: { i: 'guzheng', n: [[0, 0], [2, 1], [4, 2], [7, 3], [9, 4], [12, 6]], h: 'gong' },
  turbina: { i: 'metal', n: [[0, 0], [2, 1], [5, 2], [7, 3], [12, 4]], h: 'b808' },
  helice: { i: 'piano', n: [[0, 0], [7, 1], [14, 2], [7, 3], [16, 4]], h: 'sordo' },
  iman: { i: 'yunque', n: [[7, 0], [5, 2], [3, 4], [0, 5], [0, 6]], h: 'b808' },
  cero: { i: 'metal', n: [[0, 0], [-1, 4], [-12, 7]], h: 'gong' },
};
