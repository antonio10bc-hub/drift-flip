// Drift Flip · Ranking mundial (DISENO.md §29): los puntos históricos de todos. Se entra solo, como «PILOTO n» con un número que reparte el servidor, y se sale cuando se quiera. Vive en Supabase (proyecto «drift-flip»), tras dos funciones:
// ranking() mira, entra o actualiza y devuelve los 50 primeros y tu puesto; ranking_salir() te borra. La tabla no se puede leer ni escribir de otra forma.
// Solo se envían nombre, puntos y tiempo al volante; si has salido, nada. El id es al azar, hace de contraseña y no sale en ninguna respuesta. En localhost no hay red: contesta window.__ranking si existe.
const KEY = 'driftflip.ranking', API = 'https://nvqzbrandgvjbkvtxxtn.supabase.co/rest/v1/rpc/', PUB = 'sb_publishable_jsm5Bl5aC3HCk4AaoEbZuw_EaPTQquW';   // clave pública: solo deja llamar a esas dos funciones
const HOSTS = ['driftflip.fun', 'drift-flip.vercel.app'], local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), test = /[?&](autotest|debug|piezas)\b/.test(location.search);
const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); return /^[0-9a-f-]{36}$/.test(o?.id) ? o.id : ''; } catch { return ''; } };
const uuid = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; const h = [...b].map(v => v.toString(16).padStart(2, '0')).join(''); return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-'); };

async function call(fn, body, bye) {
  if (local && window.__ranking) return window.__ranking(fn, body);
  if (!HOSTS.includes(location.hostname) || test) throw new Error('sin ranking');
  const r = await fetch(API + fn, { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: !!bye, signal: bye ? undefined : AbortSignal.timeout?.(8000) });
  if (!r.ok) { const e = new Error('ranking ' + r.status); e.name = (await r.json().catch(() => ({}))).message === 'nombre' ? 'nombre' : 'red'; throw e; }
  return r.status === 204 ? null : r.json();
}
// Lo guardado: { id, anon } si estás dentro, { fuera: 1 } si has salido. anon: entraste solo y ya tenías un nombre puesto; no se publica hasta que tú lo digas (named)
export function createRanking({ STATS, track }) {
  const box = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, put = o => localStorage.setItem(KEY, JSON.stringify(o));
  let sent = ''; const now = () => STATS.name + Math.round(STATS.get('pts'));
  const mine = id => ({ p_id: id, p_nombre: box().anon ? '' : STATS.name, p_pts: Math.round(STATS.get('pts')), p_seg: Math.round(STATS.get('seg')) });   // sin nombre, el servidor pone «PILOTO n» o deja el que tengas
  const push = async (id, bye) => { const b = mine(id), k = now(), r = await call('ranking', b, bye); sent = k; if (!STATS.name && r.yo?.nombre) { STATS.name = r.yo.nombre; sent = now(); } return r; };
  const enter = async auto => { const id = read() || uuid(); put({ id, ...(auto && STATS.name ? { anon: 1 } : {}) }); const r = await push(id); track('ranking_joined', { puesto: r.yo?.n, total: r.total, solo: !!auto }); return r; };   // el id se guarda antes: si falla la red, se entra en el siguiente envío
  document.addEventListener('visibilitychange', () => { const id = document.hidden && read(); if (id && now() !== sent) push(id, true).catch(() => {}); });   // al salir, tu puesto queda al día
  const able = (HOSTS.includes(location.hostname) && !test) || (local && window.__ranking), fresh = () => able && !read() && !box().fuera;
  // entras solo, tras un rato de conducir de verdad: quien abre y cierra la página no cuenta
  if (fresh()) { const iv = setInterval(() => { if (!fresh()) return clearInterval(iv); if (document.hidden || STATS.get('seg') < 20 || STATS.get('pts') < 1) return; clearInterval(iv); enter(true).catch(() => {}); }, 4000); }
  return {
    get on() { return !!read(); }, get anon() { return !!box().anon; },
    named() { const id = read(); if (id) put({ id }); },   // tu nombre, a la vista de todos
    load() { const id = read(); return id ? push(id) : fresh() && STATS.get('pts') >= 1 ? enter(true) : call('ranking', {}); },
    async peek() { const r = await call('ranking', read() ? { p_id: read() } : {}); if (r.yo?.nombre && !box().anon) STATS.name = r.yo.nombre; return r; },   // tras un nombre rechazado: vuelve el que tenías
    join: () => enter(false),
    async leave() { await call('ranking_salir', { p_id: read() }); put({ fuera: 1 }); return call('ranking', {}); },
  };
}
