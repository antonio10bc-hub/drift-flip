// Drift Flip · los diez drones: nombre y color de cada uno, y cuál llevas puesto (se elige en EXTRAS, en el taller). Sus formas, en src/drone/models.js (DISENO.md §30).
export const DRON = {
  ruedas: { name: 'RUEDAS VOLADORAS', c: 0xff8a00 }, caza: { name: 'CAZA', c: 0x9fb4ff }, samurai: { name: 'SAMURÁI', c: 0xff4a5c }, dragon: { name: 'DRAGÓN', c: 0x3ddc84 }, libelula: { name: 'LIBÉLULA', c: 0x36d6ff },
  reactores: { name: 'REACTORES', c: 0xff6a13 }, agujero: { name: 'AGUJERO NEGRO', c: 0xb070ff }, canonero: { name: 'CAÑONERO', c: 0xa9c060 }, neon: { name: 'NEÓN', c: 0xff2bd0 }, arana: { name: 'ARAÑA', c: 0xb98cff },
};
export const DRON_IDS = Object.keys(DRON);
const KEY = 'driftflip.dron'; let now = DRON_IDS[0];
try { const v = localStorage.getItem(KEY); if (DRON[v]) now = v; } catch {}
export const dronNow = () => now;
export function setDron(id) { if (!DRON[id] || id === now) return false; now = id; try { localStorage.setItem(KEY, id); } catch {} return true; }
