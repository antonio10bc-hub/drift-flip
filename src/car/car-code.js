// Drift Flip · piezas probadas de cada clase (contador del taller) y código corto para compartir un coche.
import { MODULES } from './modules.js';
import { ORDER, CLASES, CLS_KEYS, norm, lockOf } from './classes.js';

// ---------- piezas probadas por clase (contador del taller) y código para compartir un coche ----------
const TRY_KEYS = k => !!MODULES[k].v && !MODULES[k].tune && !MODULES[k].color && !['dorsal', 'motor', 'turbo', 'petardeo', 'claxon', 'holo'].includes(k);
const pool = (cl, k) => (CLASES[cl].p[k] || Object.keys(MODULES[k].v));
export const TRY_TOTAL = Object.fromEntries(CLS_KEYS.map(cl => [cl, ORDER.filter(TRY_KEYS).reduce((n, k) => n + pool(cl, k).length, 0)]));
let TRIED = {}; try { TRIED = JSON.parse(localStorage.getItem('driftflip.probadas')) || {}; } catch {}
export function markTried(c) {
  const t = TRIED[c.clase] || (TRIED[c.clase] = {}); let nw = false;
  for (const k of ORDER) if (TRY_KEYS(k) && !t[k + ':' + c[k]]) { t[k + ':' + c[k]] = 1; nw = true; }
  if (nw) try { localStorage.setItem('driftflip.probadas', JSON.stringify(TRIED)); } catch {}
}
export const triedN = cl => Object.keys(TRIED[cl] || {}).filter(s => { const [k, v] = s.split(':'); return MODULES[k] && TRY_KEYS(k) && pool(cl, k).includes(v); }).length;
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const LATE = ['patron', 'patronC', 'serC', 'huella', 'holo'];   // piezas añadidas después: sus letras van al final, así los códigos de antes siguen valiendo
const CODE_KEYS = ['clase', ...ORDER.filter(k => !LATE.includes(k)), ...LATE].filter(k => k === 'clase' || !MODULES[k].text);
const codeVals = k => k === 'clase' ? ['deportivo', 'truck', 'rally', 'clasico', 'rarezas'] : Object.keys(MODULES[k].v);
export function carCode(c) {   // código corto: una letra por pieza (su posición en la lista) + textos al final: DF-…
  let o = ''; for (const k of CODE_KEYS) { const i = Math.max(0, codeVals(k).indexOf(String(c[k]))); o += i < 63 ? B64[i] : '_' + B64[i - 63]; }   // de 63 en adelante: _ + letra
  const t = ORDER.filter(k => MODULES[k].text && c[k]).map(k => k + '=' + encodeURIComponent(c[k])).join('&');
  return 'DF-' + o.replace(/A+$/, '') + (t ? '.' + t : '');
}
export function codeCar(s) {
  try {
    const [a, t = ''] = String(s).trim().replace(/^DF-/i, '').split('.'), o = {};
    if (!/^[\w-]*$/.test(a)) return null;
    let p = 0; for (const k of CODE_KEYS) { let i = B64.indexOf(a[p++] || 'A'); if (i === 63) i = 63 + B64.indexOf(a[p++] || 'A'); const v = codeVals(k)[i]; if (v != null) o[k] = v; }
    for (const kv of t.split('&')) { const [k, v] = kv.split('='); if (MODULES[k]?.text) o[k] = decodeURIComponent(v || ''); }
    if (lockOf('holo', o.holo)) delete o.holo;   // la proyección de un jefe no se regala: hay que vencerle
    return norm(o);
  } catch { return null; }
}
