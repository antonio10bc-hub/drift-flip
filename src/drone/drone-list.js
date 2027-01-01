// Drift Flip · los diez drones: nombre, color y forma de volar de cada uno, y cuál llevas puesto (se elige en EXTRAS, en el taller). Sus formas, en src/drone/models.js (DISENO.md §30).
// cómo vuela el de serie; los demás solo dicen en qué cambian. m/s a tope y con turbo · s de turbo y hasta el siguiente · s del tonel y m/s que aparta · lo vivo que responde y que gira (1, normal) · m/s al subir · s entre misiles y de carga del enorme
const BASE = { go: 40, fast: 80, tb: 1.2, wait: 4.5, roll: .66, dodge: 30, resp: 1, turn: 1, lift: 20, cd: .28, load: 1.5 };
export const DRON = {
  ruedas: { name: 'RUEDAS VOLADORAS', c: 0xff8a00 },
  caza: { name: 'CAZA', c: 0x9fb4ff, f: { go: 48, cd: .2, turn: .9, load: 1.7 } },
  samurai: { name: 'SAMURÁI', c: 0xff4a5c, f: { roll: .56, dodge: 35, go: 41, tb: 1, fast: 84 } },
  dragon: { name: 'DRAGÓN', c: 0x3ddc84, f: { load: 1, go: 38, resp: .9, cd: .24 } },
  libelula: { name: 'LIBÉLULA', c: 0x36d6ff, f: { roll: .44, dodge: 27, resp: 1.5, turn: 1.25, lift: 26, go: 42, load: 2.2, cd: .34, fast: 76 } },
  reactores: { name: 'REACTORES', c: 0xff6a13, f: { go: 44, fast: 92, tb: 1.9, wait: 5.2, turn: .85 } },
  agujero: { name: 'AGUJERO NEGRO', c: 0xb070ff, f: { wait: 2.8, tb: .9, go: 38, dodge: 33 } },
  canonero: { name: 'CAÑONERO', c: 0xa9c060, f: { go: 33, fast: 70, resp: .75, turn: .85, lift: 17, roll: .8, dodge: 28, cd: .15, load: .8 } },
  neon: { name: 'NEÓN', c: 0xff2bd0, f: { go: 45, turn: 1.1, wait: 3.8, load: 2, cd: .32 } },
  arana: { name: 'ARAÑA', c: 0xb98cff, f: { turn: 1.3, resp: 1.3, go: 37, lift: 24, roll: .58, wait: 4 } },
};
export const DRON_IDS = Object.keys(DRON);
const KEY = 'driftflip.dron'; let now = DRON_IDS[0];
try { const v = localStorage.getItem(KEY); if (DRON[v]) now = v; } catch {}
export const dronNow = () => now;
export function setDron(id) { if (!DRON[id] || id === now) return false; now = id; try { localStorage.setItem(KEY, id); } catch {} return true; }
for (const d of Object.values(DRON)) d.f = { ...BASE, ...d.f };
// el premio por el dron gigante: los colores de CERO, para cualquiera de los diez. null: aún no · true / false: puestos o no
const SKIN = 'driftflip.dronpiel'; let skin = null;
try { const v = localStorage.getItem(SKIN); skin = v ? v === 'on' : JSON.parse(localStorage.getItem('driftflip.caos'))?.gig > 0 ? false : null; } catch {}
export const skinNow = () => skin;
export function setSkin(v) { skin = v; try { localStorage.setItem(SKIN, v ? 'on' : 'off'); } catch {} }
export const dronFly = () => DRON[now].f;
// para el taller: de 1 a 5, sacado de los números de verdad
const five = (v, a, b) => Math.round(1 + 4 * Math.max(0, Math.min(1, (v - a) / (b - a))));
export const dronBars = ({ f } = DRON[now]) => [['VELOCIDAD', five(f.go, 33, 48)], ['AGILIDAD', five(f.turn * f.resp / f.roll, .8, 3)], ['TURBO', five((f.fast - f.go) * f.tb / f.wait, 8, 18)], ['MISILES', five(.28 / f.cd + 1.5 / f.load, 1.4, 3.4)]];
