// Drift Flip · Ranking mundial (DISENO.md §29): los puntos históricos de quien ha querido entrar. Vive en Supabase (proyecto «drift-flip»), tras dos funciones:
// ranking() mira, entra o actualiza y devuelve los 50 primeros y tu puesto; ranking_salir() te borra. La tabla no se puede leer ni escribir de otra forma.
// Sin entrar no se envía nada tuyo. El id es al azar, hace de contraseña y no sale en ninguna respuesta. En localhost no hay red: contesta window.__ranking si existe.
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
export function createRanking({ STATS, track }) {
  let sent = '';
  const mine = id => ({ p_id: id, p_nombre: STATS.name, p_pts: Math.round(STATS.get('pts')), p_seg: Math.round(STATS.get('seg')) });
  const push = async (id, bye) => { const b = mine(id), r = await call('ranking', b, bye); sent = b.p_nombre + b.p_pts; return r; };
  document.addEventListener('visibilitychange', () => { const id = document.hidden && read(); if (id && STATS.name && STATS.name + Math.round(STATS.get('pts')) !== sent) push(id, true).catch(() => {}); });   // al salir, tu puesto queda al día
  return {
    get on() { return !!read(); },
    load() { const id = read(); return id && STATS.name ? push(id) : call('ranking', id ? { p_id: id } : {}); },
    peek: () => call('ranking', read() ? { p_id: read() } : {}),
    async join() { const id = read() || uuid(), r = await push(id); localStorage.setItem(KEY, JSON.stringify({ id })); track('ranking_joined', { puesto: r.yo?.n, total: r.total }); return r; },
    async leave() { await call('ranking_salir', { p_id: read() }); localStorage.removeItem(KEY); return call('ranking', {}); },
  };
}
